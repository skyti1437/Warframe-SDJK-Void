"""Views are assembled with the same commands and operation services as the classic shell."""

from __future__ import annotations
import asyncio
from collections import deque

from . import expedition_panel as expedition
from . import loadout_studio, player_views, query_board
from .panel_theme import ThemeRoutes

from .render import ImageRenderer

if "." in __package__:
    from ..host import loadout_compare
    from ..core.command_catalog import _COMMAND_GROUPS
    from ..core.player_cards import ToolReply
    from ..core.profile import PROFILE
    from ..host.contracts import BackgroundPolicy
    from ..host.views import BaseViews
    from ..host.skins import SkinPanel
else:
    from host import loadout_compare
    from core.command_catalog import _COMMAND_GROUPS
    from core.player_cards import ToolReply
    from core.profile import PROFILE
    from host.contracts import BackgroundPolicy
    from host.views import BaseViews
    from host.skins import SkinPanel


class AlignmentHistory:
    """Per-plugin, bounded and numeric only. No paths, IDs, images, model text or timestamps."""

    def __init__(self, config):
        self.config = config
        self._records = deque(maxlen=3)

    def record(self, *, rows: int, occupied: int, recognized: int, conflicts: int):
        if self.config.get("lab_scan_diagnostics") is not True:
            return
        record = dict(rows=rows, occupied=occupied, recognized=recognized, conflicts=conflicts)
        if all(type(n) is int and 0 <= n <= 128 for n in record.values()):
            self._records.appendleft(record)

    def snapshot(self) -> list[dict[str, int]]:
        return [dict(row) for row in self._records]

    def clear(self):
        self._records.clear()


async def _sync_snapshots(host):
    """Start only the shared snapshot readers. Their normal periodic checks handle retries."""
    host._note_background("community", "running")
    readers = (host._refresh_from_community, host._refresh_static_community)
    try:
        results = await asyncio.gather(
            *(asyncio.wait_for(reader(), timeout=90) for reader in readers),
            return_exceptions=True,
        )
    except asyncio.CancelledError:
        host._note_background("community", "cancelled")
        raise
    combined = {}
    for label, result in zip(("轮换", "评级与历史"), results):
        if isinstance(result, dict) and result:
            combined.update(result)
        else:
            combined[label] = "failed"
    host._note_background("community", *host._refresh_outcome(combined))
    await host._community_autoloop()


class Console(ThemeRoutes, SkinPanel):
    extra_settings = {
        "数据源": ("lab_background", "lab_extended_updates"),
        "推送": ("lab_push_enabled",),
    }
    reload_keys = SkinPanel.reload_keys | {
        "lab_background",
        "lab_extended_updates",
        "lab_push_enabled",
    }

    async def settings_save(self):
        result = await super().settings_save()
        if (
            isinstance(result, dict)
            and "lab_push_enabled" in result.get("saved", ())
            and self.p.cfg.get("lab_push_enabled") is False
        ):
            await self.p.push.stop()
        return result

    def _test_vision_routes(self):
        result = super()._test_vision_routes()
        result["alignment_history"] = (
            self.p.alignment_history.snapshot()
            if self.p.cfg.get("lab_scan_diagnostics") is True
            else None
        )
        return result

    def routes(self):
        return [
            *super().routes(),
            *expedition.routes(self.p),
            (
                PROFILE.api_path("console_colors_save"),
                self.console_colors_save,
                ["POST"],
                "运维面板颜色",
            ),
        ]

    async def _overview_snapshot(self, reveal):
        result = await super()._overview_snapshot(False)
        if "background" not in result:
            return result
        result["starchart_3d"] = self.p.cfg.get("lab_starchart_3d", True) is True
        result["console_colors"] = await asyncio.to_thread(self._saved_console_colors)
        result["community_base"] = bool(result.get("community_base"))
        if self.p.expedition_service is not None:
            result["lab"] = expedition.console_snapshot(self.p, result)
        result["push"]["paused_by_lab"] = not self.p.lab_push_enabled
        return result

    async def panel_language(self):
        result = await super().panel_language()
        if "language" in result:
            result["command_catalogs"] = self._command_catalogs(await self._locale_registry())
            result["command_groups"] = {name: key for key, name, _ in _COMMAND_GROUPS}
        return result

    def _apply_live(self, clean):
        super()._apply_live(clean)
        if clean.get("lab_push_enabled") is False:
            # 立即撤销主动发送，授权只在重载后生效。
            self.p.lab_push_enabled = False
        if clean.get("lab_scan_diagnostics") is False:
            self.p.alignment_history.clear()
        if "lab_card_layout" in clean and self.p.skin_library.available(clean["lab_card_layout"]):
            self.p.skin_library.choose(clean["lab_card_layout"], persist=False)


class Bundle(BaseViews):
    panel = Console
    renderer = ImageRenderer

    def bindings(self):
        async def studio(host, event):
            return await loadout_compare.handle_compare_action(host, event, editor=loadout_studio)

        async def player(host, event):
            return await host._player_tools().handle(event)

        return (
            *super().bindings(),
            (loadout_studio.VIEW_SPEC, studio),
            (query_board.VIEW_SPEC, lambda host, event: host._query_board.handle(event)),
            (player_views.VIEW_SPEC, player),
            (player_views.COLLECTION_SPEC, player),
        )

    def attach(self, host, actions_supported):
        super().attach(host, actions_supported)
        host.cfg.pop("scan_debug_save", None)
        for key in ("enable_prices", "enable_fissures", "prefer_cards"):
            host.cfg.setdefault(key, PROFILE.defaults[key])
        host.alignment_history = AlignmentHistory(host.cfg)
        # Preserve an existing opt-out. Heavy jobs and delivery always require explicit opt-in.
        host.lab_background = host.cfg.get("lab_background", True) is True
        host.lab_extended_updates = host.cfg.get("lab_extended_updates", False) is True
        # 旧后台开关不再授予发消息的权限。缺失或类型异常一律按未授权处理。
        host.lab_push_enabled = host.cfg.get("lab_push_enabled", False) is True
        host.renderer.lab_card_layout = host.skin_library.active()
        host._query_board = query_board.QueryBoard(host) if actions_supported else None
        host._player_tools_inst = player_views.PlayerController(host)
        host.expedition_service = None
        host.lab_commands = ()
        host._lab_can_push = lambda origin: self.allow_push(host, origin)

    def push_restriction(self, host, umo: str) -> str | None:
        # 先判断实际通道，避免让仅能被动回复的用户去开启无效的开关。
        if host._platform_name_of(umo) not in {
            "aiocqhttp",
            "discord",
            "kook",
            "slack",
            "telegram",
            "webchat",
        }:
            return "push.replies_only"
        if not host.lab_push_enabled:
            if host.cfg.get("lab_push_enabled") is True:
                return "push.reload"
            return "push.disabled"
        return None

    async def start(self, host):
        host.expedition_service = await expedition.attach(host)
        extended = host.lab_background and host.lab_extended_updates
        if host.lab_background and not extended:
            # The standard termination path cancels and joins this task before closing the client.
            current = getattr(host, "_community_task", None)
            if current is None or current.done():
                host._community_task = asyncio.create_task(_sync_snapshots(host))
                host._community_task.add_done_callback(host._log_task_death("snapshot_sync"))
        return BackgroundPolicy(data=extended, push=host.lab_push_enabled)

    async def open(self, host, event, reply, parsed):
        watch = getattr(host, "_fissure_watch", None)
        if watch is None:
            return None
        if isinstance(reply, ToolReply):
            result = host._player_tools().open(event, reply)
            if result is not None:
                return result, False
        result = watch.open(event, reply)
        if result is None:
            result = await loadout_studio.open_studio(host, event, reply)
        if result is None:
            result = loadout_compare.compare_view_result(event, reply)
        if result is not None:
            return result, False
        board = getattr(host, "_query_board", None)
        if board is not None and (result := board.open(event, reply, parsed)) is not None:
            return result, True
        return None

    async def close(self, host):
        if getattr(host, "alignment_history", None):
            host.alignment_history.clear()
        if getattr(host, "_query_board", None):
            host._query_board.close()
        if getattr(host, "expedition_service", None):
            await host.expedition_service.close()
        await super().close(host)
