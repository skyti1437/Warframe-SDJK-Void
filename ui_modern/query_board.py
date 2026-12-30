"""WebChat read-only query cards. Only the original server-side query can be refreshed."""

from __future__ import annotations
import asyncio
import json
import time
from collections import OrderedDict
from copy import deepcopy
from dataclasses import dataclass, field, replace
from uuid import uuid4

from . import query_document

if "." in __package__:
    from ..core.profile import PROFILE
    from ..core.logging_compat import logger
    from ..core import card_text, display_time, i18n
    from ..core.commands import directory
    from ..core.rotation_refresh import ROUTES as ROTATION_ROUTES
    from ..core.inline_session import is_webchat, session_binding
    from ..core.parser import PLATFORMS, Parsed
    from ..core.store import group_scope
else:
    from core.profile import PROFILE
    from core.logging_compat import logger
    from core import card_text, display_time, i18n
    from core.commands import directory
    from core.rotation_refresh import ROUTES as ROTATION_ROUTES
    from core.inline_session import is_webchat, session_binding
    from core.parser import PLATFORMS, Parsed
    from core.store import group_scope

NAME = "query-board"
REFRESH = PROFILE.action_id("query_refresh")
PAGE = PROFILE.action_id("query_page")
VIEW_SPEC = {
    "name": NAME,
    "title": "查询卡",
    "target": "chat_message",
    "version": 1,
    "actions": [REFRESH, PAGE],
}
REFRESH_MS = 45_000
PAGE_MS = 1_500
TTL_MS = 30 * 60_000
MAX_CARDS = 128
MAX_BYTES = 512 * 1024


def _now() -> int:
    return time.time_ns() // 1_000_000


def _bounded(data) -> bool:
    return len(json.dumps(data, ensure_ascii=False, allow_nan=False).encode()) <= MAX_BYTES


@dataclass
class _Query:
    """Bound, ephemeral continuation. Only the projected public listing fields can include seller names."""

    parsed: Parsed
    platform: str
    binding: str
    data: dict = field(repr=False)
    view_id: str = ""
    last_request: tuple | None = None
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    expiry: asyncio.TimerHandle | None = None


class QueryBoard:
    def __init__(self, plugin):
        self.plugin = plugin
        self._cards: OrderedDict[str, _Query] = OrderedDict()
        self._closed = False

    def close(self):
        self._closed = True
        for token in list(self._cards):
            self._forget(token)

    def _forget(self, token):
        card = self._cards.pop(token, None)
        if card and card.expiry:
            card.expiry.cancel()

    def _prune(self, now):
        for key, card in list(self._cards.items()):
            if card.data["expires_at"] <= now:
                self._forget(key)
        if len(self._cards) >= MAX_CARDS:
            key = next((k for k, card in self._cards.items() if not card.lock.locked()), None)
            if key is not None:
                self._forget(key)

    def open(self, event, reply, parsed):
        if self._closed or not is_webchat(event) or parsed.command not in query_document.ROUTES:
            return None
        try:
            if parsed.command in directory.disabled_for(self.plugin, event):
                return None
            data = query_document.project(self.plugin, event, reply, parsed)
            if data is None:
                return None
            now = _now()
            data.update(revision=1, fetched_at=now, can_refresh=False, failed=False)
            if parsed.command in ROTATION_ROUTES:
                data["rotation_status"] = getattr(reply, "rotation_status", "")
            query = None
            if (
                parsed.command in query_document.RELOAD
                and not reply.extra_text
                and parsed.command in self.plugin._routes
            ):
                groups = self.plugin.groups
                platform = (
                    getattr(reply, "platform", "")
                    or parsed.replay_platform
                    or parsed.platform
                    or groups.platform(group_scope(event, groups))
                )
                if platform not in PLATFORMS:
                    return None
                self._prune(now)
                if len(self._cards) < MAX_CARDS:
                    token = uuid4().hex
                    binding = session_binding(event, groups, token)
                    data.update(
                        token=token,
                        can_refresh=True,
                        refresh_at=now + REFRESH_MS,
                        page_at=now,
                        expires_at=now + TTL_MS,
                    )
                    query = _Query(
                        deepcopy(replace(parsed, raw="", command_raw=None)),
                        platform,
                        binding,
                        data,
                    )
            if not _bounded(data):
                return None
            # For clocks keep the localized static time in the accessible host fallback.
            # Other views derive text from the same display cells, without copy-only whispers.
            text = (
                card_text.text_card(
                    reply.title, reply.lines, reply.footer, semantic=reply.card_page()
                )
                if data["kind"] == "clock"
                else query_document.fallback(data)
            )
            result = event.view_result(name=NAME, title=data["title"], data=data, text=text)
            if query is not None:
                # Expire on the host loop even if no more queries arrive. Synchronous
                # previews without a loop still use the absolute deadline in _authorize.
                try:
                    loop = asyncio.get_running_loop()
                except RuntimeError:
                    pass
                else:
                    query.expiry = loop.call_later(TTL_MS / 1000, self._forget, token)
                self._cards[token] = query
            return result
        except (ValueError, TypeError, AttributeError, KeyError, OverflowError, IndexError) as exc:
            logger.warning("查询卡回退到普通回复 (%s)", type(exc).__name__)
            return None

    def _authorize(self, event, token, query):
        if (
            self._closed
            or self._cards.get(token) is not query
            or query.data["expires_at"] <= _now()
            or query.parsed.command not in query_document.RELOAD
            or query.parsed.command not in self.plugin._routes
            or query.parsed.command in directory.disabled_for(self.plugin, event)
            or query.binding != session_binding(event, self.plugin.groups, token)
        ):
            raise ValueError("查询已失效或权限已更改，请回到原会话重新查询。")

    async def handle(self, event):
        action = event.get_ui_interaction() if is_webchat(event) else None
        if (
            not action
            or action.source != "view"
            or action.action_id not in VIEW_SPEC["actions"]
            or not action.interaction_id
        ):
            raise ValueError("不支持的查询动作。")
        view, args = action.view, action.data
        paging = action.action_id == PAGE
        required = {"revision", "direction"} if paging else {"revision"}
        if (
            not view
            or view.name != NAME
            or view.version != 1
            or not view.id
            or type(view.revision) is not int
            or view.revision <= 0
            or type(view.data) is not dict
            or view.data.get("revision") != view.revision
            or type(view.data.get("token")) is not str
            or type(args) is not dict
            or args.keys() != required
            or type(args["revision"]) is not int
            or args["revision"] != view.revision
            or (paging and (type(args["direction"]) is not int or abs(args["direction"]) != 1))
        ):
            raise ValueError("查询参数或版本无效。")
        token = view.data["token"]
        query = self._cards.get(token)
        if query is None:
            raise ValueError("此卡已归档，可在本地筛选。请重新发送指令获取最新数据。")
        direction = args.get("direction", 0)
        request = (view.revision, action.interaction_id, direction)
        async with query.lock:
            self._authorize(event, token, query)
            data = query.data
            if query.view_id and query.view_id != view.id:
                raise ValueError("视图实例不匹配。")
            if request == query.last_request:
                return event.view_result(data=data)
            if data["revision"] != view.revision or (
                query.last_request and query.last_request[1] == action.interaction_id
            ):
                raise ValueError("列表已更新，请查看最新结果。")
            page, total = data["page"]
            if not 1 <= page + direction <= total:
                raise ValueError("已到达列表边界。")
            if _now() < data["page_at"] or (not paging and _now() < data["refresh_at"]):
                raise ValueError("请稍后再试。")
            provider = getattr(self.plugin, "locales", None)
            locales = await provider.request() if provider else i18n.registry()
            self._authorize(event, token, query)
            if locales.normalize(data["lang"]) != data["lang"]:
                raise ValueError("语言包已变更，请重新查询。")
            with (
                i18n.use_registry(locales),
                i18n.use_lang(data["lang"]),
                display_time.use_zone(self.plugin.cfg.get("display_timezone")),
            ):
                updated = await self._read(query, event, page + direction)
            self._authorize(event, token, query)
            result = event.view_result(data=updated)
            query.view_id, query.last_request, query.data = view.id, request, updated
            self._cards.move_to_end(token)
            return result

    async def _read(self, query, event, page):
        data = query.data
        next_doc = None
        rotation = query.parsed.command in ROTATION_ROUTES
        parsed = deepcopy(replace(query.parsed, page=page, recheck_rotation=rotation))
        outcome = ""
        try:
            handler = self.plugin._routes[parsed.command]
            reply = await handler(parsed, event, query.platform)
            if rotation:
                outcome = getattr(reply, "rotation_status", "") or "failed"
            if reply and not reply.extra_text and not getattr(reply, "source_unavailable", False):
                doc = query_document.project(self.plugin, event, reply, parsed, refreshing=True)
                if doc and doc["kind"] == data["kind"] and _bounded(doc):
                    # A total source outage must never erase a usable clock snapshot.
                    if doc["kind"] != "clock" or any(
                        r.get("clock", {}).get("at") for r in doc["rows"]
                    ):
                        next_doc = doc
        except Exception as exc:  # noqa: BLE001 - preserve the last valid snapshot
            logger.warning("查询卡刷新失败，已保留原快照 (%s)", type(exc).__name__)
        now = _now()
        timings = dict(
            revision=data["revision"] + 1,
            page_at=now + PAGE_MS,
            refresh_at=now + REFRESH_MS,
        )
        if rotation and (not next_doc or outcome not in {"fresh", "updated"}):
            # 保留原快照、翻页位置和时间。换周的卡片要明确指出数据可能已过期。
            return dict(
                data,
                **timings,
                failed=True,
                rotation_status=outcome
                if outcome in {"stale", "pending", "cooldown"}
                else "failed",
            )
        if next_doc:
            if rotation:
                # 后台在两次操作之间可能已写入新货单，即使本次核对没有新值，界面也要更新。
                if outcome == "fresh" and any(
                    data.get(k) != next_doc.get(k) for k in ("title", "rows")
                ):
                    outcome = "updated"
                next_doc["rotation_status"] = outcome
            # Replace presentation fields wholesale. A rank or source might disappear.
            updated = dict(
                next_doc,
                **timings,
                fetched_at=data["fetched_at"] if outcome == "fresh" else now,
                failed=False,
                token=data["token"],
                expires_at=data["expires_at"],
                can_refresh=True,
            )
            if _bounded(updated):
                return updated
        return dict(data, **timings, failed=True)
