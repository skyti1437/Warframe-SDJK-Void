"""Narrow WebChat actions for the local drop table and the invoking player's checklist."""

from __future__ import annotations
import asyncio
import json
import secrets
import sqlite3
from collections import OrderedDict
from dataclasses import dataclass, field

if "." in __package__:
    from ..core.profile import PROFILE
    from ..core import card_text, checklist, collection, display_time, drop_results, i18n
    from ..core.commands import directory
    from ..core.inline_session import is_webchat, session_binding
    from ..core.mod_search import MODES as MOD_MODES
    from ..core.player_cards import ToolReply, checklist_doc
    from ..core.player_tools import PlayerTools
    from ..core import activity_plan, plan_cards, plan_sources
else:
    from core.profile import PROFILE
    from core import card_text, checklist, collection, display_time, drop_results, i18n
    from core.commands import directory
    from core.inline_session import is_webchat, session_binding
    from core.mod_search import MODES as MOD_MODES
    from core.player_cards import ToolReply, checklist_doc
    from core.player_tools import PlayerTools
    from core import activity_plan, plan_cards, plan_sources

COLLECTION_NAME = "collection"
EDIT = PROFILE.action_id("collection_edit")
SYNC = PROFILE.action_id("collection_sync")
LOOK = PROFILE.action_id("collection_lookup")
COLLECTION_FIELDS = {
    EDIT: {"revision", "field", "item", "value", "before"},
    SYNC: {"revision"},
    LOOK: {"revision", "part", "source", "squad"},
}
COLLECTION_SPEC = {
    "name": COLLECTION_NAME,
    "target": "chat_message",
    "version": 1,
    "title": "缺件与精通",
    "actions": list(COLLECTION_FIELDS),
}


NAME = "player-tools"
QUERY = PROFILE.action_id("drops_query")
SET = PROFILE.action_id("checklist_set")
SYNC = PROFILE.action_id("checklist_sync")
VISIBILITY = PROFILE.action_id("checklist_visibility")
REFRESH = PROFILE.action_id("today_refresh")
VIEW_SPEC = {
    "name": NAME,
    "target": "chat_message",
    "version": 1,
    "title": "掉落、清单与今日",
    "actions": [QUERY, SET, SYNC, VISIBILITY, REFRESH],
}
_FIELDS = {
    QUERY: {"revision", "mode", "query"},
    SET: {"revision", "task", "done"},
    SYNC: {"revision"},
    VISIBILITY: {"revision", "task", "hidden"},
    REFRESH: {"revision"},
    **COLLECTION_FIELDS,
}
ACTIONS = frozenset(_FIELDS)
_KINDS = {
    QUERY: ("drops",),
    SET: ("checklist", "today"),
    SYNC: ("checklist", "today"),
    VISIBILITY: ("checklist",),
    REFRESH: ("today",),
    **{action: collection.KINDS for action in COLLECTION_FIELDS},
}
MAX_CARDS = 512
MAX_BYTES = 512 * 1024
_UNAVAILABLE = "卡片已失效或权限有变化，请重新发送指令。"


@dataclass
class _Card:
    # No raw query, public lookup results, player ID or list of checkmarks retained.
    binding: str
    kind: str
    lang: str
    scope: str
    until: dict
    platform: str = "pc"
    world: dict | None = None
    itinerary: activity_plan.Request | None = None
    revision: int = 1
    view_id: str = ""
    last_action: str = ""
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)


def _periods(doc):
    if doc["kind"] in ("checklist", "today"):
        return {r["task"]: r["until"] for r in doc["rows"]}
    return {}


def _bounded(doc):
    return len(json.dumps(doc, ensure_ascii=False, allow_nan=False).encode()) <= MAX_BYTES


class PlayerController(PlayerTools):
    def __init__(self, plugin):
        super().__init__(plugin)
        self._cards = OrderedDict()

    async def collect(self, parsed, event, platform):
        return await self.collection.reply(
            parsed, event, platform, i18n.current_lang(), interactive=is_webchat(event)
        )

    def open(self, event, reply: ToolReply):
        if not is_webchat(event) or not reply.payload:
            return None
        token = secrets.token_hex(16)
        data = dict(reply.payload, token=token, revision=1)
        if data["kind"] in directory.disabled_for(self.plugin, event) or not _bounded(data):
            return None
        try:
            binding = session_binding(event, self.plugin.groups, token)
            text = card_text.text_card(
                reply.title, reply.lines, reply.footer, semantic=reply.card_page()
            )
            name = COLLECTION_NAME if data["kind"] in collection.KINDS else NAME
            result = event.view_result(name=name, title=reply.title, data=data, text=text)
        except (TypeError, ValueError, AttributeError, KeyError):
            return None
        self._cards[token] = _Card(
            binding,
            data["kind"],
            data["lang"],
            data.get("scope", ""),
            _periods(data),
            data.get("platform", "pc"),
            data.get("world"),
            activity_plan.Request(
                data["plan"]["minutes"], data["plan"]["focus"], data["plan"]["personal"]
            )
            if data.get("plan")
            else None,
        )
        while len(self._cards) > MAX_CARDS:
            self._cards.popitem(last=False)
        return result

    def _authorize(self, event, token, card):
        if (
            self._cards.get(token) is not card
            or getattr(self.plugin, "_terminating", False)
            or card.kind in directory.disabled_for(self.plugin, event)
            or card.binding != session_binding(event, self.plugin.groups, token)
        ):
            raise ValueError(_UNAVAILABLE)

    async def handle(self, event):
        action = event.get_ui_interaction() if is_webchat(event) else None
        if (
            not action
            or action.source != "view"
            or action.action_id not in _FIELDS
            or not action.interaction_id
        ):
            raise ValueError("不支持的操作。")
        view, args, act = action.view, action.data, action.action_id
        if (
            not view
            or not view.id
            or view.name != (COLLECTION_NAME if act in COLLECTION_FIELDS else NAME)
            or type(view.version) is not int
            or view.version != 1
            or type(view.revision) is not int
            or view.revision < 1
            or type(view.data) is not dict
            or type(view.data.get("revision")) is not int
            or view.data["revision"] != view.revision
            or type(view.data.get("token")) is not str
            or type(args) is not dict
            or (
                args.keys() != _FIELDS[act]
                and not (act == REFRESH and args.keys() == {"revision", "minutes", "focus"})
            )
            or type(args["revision"]) is not int
            or args["revision"] != view.revision
        ):
            raise ValueError("请使用最新版本的卡片。")
        token = view.data["token"]
        card = self._cards.get(token)
        if card is None or card.kind not in _KINDS[act] or view.data.get("kind") != card.kind:
            raise ValueError(_UNAVAILABLE)
        async with card.lock:
            self._authorize(event, token, card)
            if (
                (card.view_id and view.id != card.view_id)
                or view.revision != card.revision
                or action.interaction_id == card.last_action
            ):
                raise ValueError("请使用最新版本的卡片。")
            provider = getattr(self.plugin, "locales", None)
            registry = await provider.request() if provider else i18n.registry()
            if registry.normalize(card.lang) != card.lang:
                raise ValueError(_UNAVAILABLE)
            self._authorize(event, token, card)
            with (
                i18n.use_registry(registry),
                i18n.use_lang(card.lang),
                display_time.use_zone(self.plugin.cfg.get("display_timezone")),
            ):
                if act == QUERY:
                    if (
                        type(args["query"]) is not str
                        or not 0 < len(args["query"].strip())
                        or len(args["query"]) > drop_results.MAX_QUERY
                        or type(args["mode"]) is not str
                        or args["mode"] not in ("auto", "item", "source", *MOD_MODES)
                    ):
                        raise ValueError("请检查搜索条件。")
                    doc = await asyncio.to_thread(
                        drop_results.project, args["query"], args["mode"], card.lang
                    )
                elif act in COLLECTION_FIELDS:
                    doc = await self.collection.action(event, card, act.split(":", 1)[1], args)
                else:
                    doc = await self._tasks_action(event, card, act, args)
            self._authorize(event, token, card)
            doc.update(token=token, revision=card.revision + 1)
            if not _bounded(doc):
                raise ValueError("结果太多，请缩小查询范围。")
            result = event.view_result(data=doc)
            card.until = _periods(doc)
            card.world = doc.get("world")
            if card.itinerary:
                card.itinerary = activity_plan.Request(
                    doc["plan"]["minutes"], doc["plan"]["focus"], card.itinerary.personal
                )
            card.revision += 1
            card.view_id = view.id
            card.last_action = action.interaction_id
            self._cards.move_to_end(token)
            return result

    async def _tasks_action(self, event, card, act, args):
        if card.itinerary:
            if act != REFRESH:
                raise ValueError(_UNAVAILABLE)
            req = activity_plan.Request(
                args.get("minutes", card.itinerary.minutes),
                args.get("focus", card.itinerary.focus),
                card.itinerary.personal,
            )
            plan = await plan_sources.create(self, event, card.platform, card.lang, req)
            return plan_cards.payload(plan, card.platform, card.lang)
        if act == REFRESH and set(args) != {"revision"}:
            raise ValueError(_UNAVAILABLE)
        change = until = None
        if act in (SET, VISIBILITY) and "checklist" in directory.disabled_for(self.plugin, event):
            raise ValueError(_UNAVAILABLE)
        if act == SET:
            key = args["task"]
            if type(key) is not str or key not in card.until or type(args["done"]) is not bool:
                raise ValueError("请检查勾选项。")
            change = (key, args["done"])
            # The authoritative deadline is kept on the server. A stale click
            # refreshes the old card without marking the new day's task.
            until = card.until[key]
        elif act == VISIBILITY:
            key = args["task"]
            if type(key) is not str or key not in card.until or type(args["hidden"]) is not bool:
                raise ValueError("请检查显示项目。")
            change = checklist.Visibility(key, args["hidden"])
        if card.kind == "today":
            return await self._summary_data(
                event,
                card.platform,
                card.lang,
                None if act == REFRESH else card.world,
                change,
                until,
            )
        try:
            progress = await self.book.access(
                checklist.identity(event), change, expected_until=until
            )
        except (OSError, sqlite3.Error):
            raise ValueError("清单暂时无法读写，请稍后重试。") from None
        return checklist_doc(self.plugin, event, progress, card.scope, card.lang)
