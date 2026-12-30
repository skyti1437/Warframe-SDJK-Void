"""Interactive chat version of the loadout comparison. Simulations always run on the server."""

from __future__ import annotations
import asyncio

if "." in __package__:
    from ..core.profile import PROFILE
    from ..core import damage_engine as de
    from ..core import (
        engine_scope,
        i18n,
        studio_arcanes,
        studio_builds,
        studio_catalog,
        studio_rivens,
    )
    from ..host import loadout_compare as comparison
    from ..core.inline_session import is_webchat, session_binding
    from ..core.logging_compat import logger
    from ..core.studio_compare import authorize, compare  # noqa: F401
    from ..core.card_text import text_card
else:
    from core.profile import PROFILE
    from core import damage_engine as de
    from core import (
        engine_scope,
        i18n,
        studio_arcanes,
        studio_builds,
        studio_catalog,
        studio_rivens,
    )
    from host import loadout_compare as comparison
    from core.inline_session import is_webchat, session_binding
    from core.logging_compat import logger
    from core.studio_compare import authorize, compare  # noqa: F401
    from core.card_text import text_card

VIEW_SPEC = {
    "name": "loadout-studio",
    "title": "配装试算",
    "target": "chat_message",
    "version": 1,
    "actions": [
        PROFILE.action_id("studio_compare"),
        PROFILE.action_id("studio_explain"),
        PROFILE.action_id("studio_cancel"),
    ],
}


def safe_error(exc):
    if isinstance(exc, studio_builds.BuildError):
        return str(exc)
    if isinstance(exc, comparison.QueueUnavailable):
        return "引擎繁忙，请稍后再试。"
    return "引擎未能确认当前配装和场景，请检查选项后重试。"


async def open_studio(host, event, reply):
    if not isinstance(reply, comparison.LoadoutCompareReply) or not is_webchat(event):
        return None

    data = reply.loadout_compare
    if not data or data["scope"] != comparison._scope(event, data["token"]):
        return None
    stage = "catalog"
    try:
        port = de.portable_endpoint(host.cfg, host.damage_engine)
        cat = await studio_catalog.get_catalog(host, port, data["engine"])
        stage = "draft"
        draft = studio_builds.initial(cat, data["request"], engine=data["engine"])
        # Older or partially supported scan data must remain playable in the original view.
        studio_builds.requests(cat, data["request"], draft, engine=data["engine"])
        lang = i18n.current_lang()
        stage = "picker"
        book = await cat.picker(lang, data["engine"])
        stage = "snapshot"
        snapshot = {
            **{k: v for k, v in data.items() if k not in ("catalog", "b")},
            "lang": lang,
            "unverifiedEngine": bool(data["engine"])
            and not engine_scope.verified_model(data["engine"]),
            "binding": session_binding(event, host.groups, data["token"]),
            "signature": cat.signature,
            "book": book,
            "arcaneControls": studio_arcanes.controls(cat, lang, data["engine"]),
            "evolutionEffects": cat.effects,
            "bonusElements": cat.elements,
            "original": data["request"],
            "draft": draft,
            "reset": draft,
        }
        if data["request"].get("riven") or snapshot["book"].get("rivenRules"):
            snapshot["rivenLabels"] = studio_rivens.labels()
            snapshot["rivenDurationLabel"] = snapshot["rivenLabels"]["3"]
        for field, group, key in (("weapon", "weapons", "weapon"), ("enemy", "targets", "target")):
            index = draft["settings"][key]
            if (group, index) in cat.reviewed:
                snapshot[field] = cat.caption(group, index, lang)
        stage = "view"
        return event.view_result(
            name=VIEW_SPEC["name"],
            title={"en": "Loadout studio", "tc": "配裝試算"}.get(lang, VIEW_SPEC["title"]),
            data=snapshot,
            text=text_card(reply.title, reply.lines, reply.footer),
        )
    except (
        ValueError,
        TypeError,
        KeyError,
        IndexError,
        AttributeError,
        StopIteration,
        OSError,
        asyncio.TimeoutError,
    ) as exc:
        # Never log the original screenshot, session token, raw payload or paths.
        logger.warning("配装工作台回退至简版 (%s, %s)", stage, type(exc).__name__)
        return None
