"""AstrBot 4.30+ public API adapter, for the expedition page."""

import base64

from .expedition_card import render

if "." in __package__:
    from ..core.profile import PROFILE
    from ..core.logging_compat import logger
    from ..core.expedition.catalog import Invalid
    from ..core.expedition.service import Busy
else:
    from core.profile import PROFILE
    from core.logging_compat import logger
    from core.expedition.catalog import Invalid
    from core.expedition.service import Busy


def routes(host):
    def endpoint(action, method):
        async def handle():
            from astrbot.api.web import json_response, request

            # No session identifiers are needed. All incoming JSON is a small
            # list of options, never a server path, URL or arbitrary query.
            try:
                service = host.expedition_service
                if service is None or getattr(host, "_terminating", False):
                    raise Busy
                body = None
                if method == "POST":
                    if len(await request.body()) > 4096:
                        raise Invalid("参数过长，请重设计划。")
                    body = await request.json(default=None)
                result = await service.query(action, body)
                if action == "catalog" and isinstance(result, dict):
                    store = getattr(getattr(host, "skin_library", None), "interfaces", None)
                    if layout := store.view("expedition") if store else None:
                        result = {**result, "sdjk_layout": layout}
                if action == "card":
                    options, plan = result
                    raw = await service._cpu(render, service.catalog, options, plan)
                    result = {"png": base64.b64encode(raw).decode("ascii")}
                payload = {"ok": True, "value": result}
            except Invalid as exc:
                payload = {"ok": False, "message": str(exc)}
            except Busy:
                payload = {"ok": False, "message": "正在处理其他计划，请稍后重试。"}
            except Exception:
                logger.warning("远征视图请求失败，已省略请求及异常内容")
                payload = {"ok": False, "message": "服务暂不可用，请重新加载。"}
            return json_response(payload, headers={"Cache-Control": "no-store"})

        return handle

    for action in ("catalog", "detail", "plan", "world", "market", "health", "card"):
        method = "GET" if action in ("catalog", "health") else "POST"
        yield (
            PROFILE.api_path(f"expedition/{action}"),
            endpoint(action, method),
            [method],
            "SDJK 遗物远征 · " + action,
        )
