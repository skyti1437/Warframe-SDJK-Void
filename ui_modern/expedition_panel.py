"""Dashboard adapter. No raw requests, messages or server settings in the report."""

from __future__ import annotations
import asyncio

if "." in __package__:
    from ..core import command_catalog, webpanel as panel_health
    from ..core.expedition.catalog import Catalog
    from ..core.expedition.diagnostics import host_checks, report
    from ..core.expedition.feeds import HostedReads
    from ..core.expedition.service import Expedition
else:
    from core import command_catalog, webpanel as panel_health
    from core.expedition.catalog import Catalog
    from core.expedition.diagnostics import host_checks, report
    from core.expedition.feeds import HostedReads
    from core.expedition.service import Expedition


def initial_freshness(rows, run_dir):
    """Only classify blank seed snapshots. A real stale or broken copy stays visible."""
    cold = {
        "freshness.item.tenet": ("rotations.json", "valence_expired"),
        "freshness.item.coda": ("rotations.json", "valence_expired"),
        "freshness.item.natahgasa": ("de/natahgasa_week.json", "natahgasa_expired"),
        "freshness.item.acrithis": ("de/acrichis_week.json", "acrichis_expired"),
    }
    for row in rows:
        source = cold.get(row.get("label_key"))
        if not source or row.get("status") != "stale" or row.get("snapshot"):
            continue
        file, reason = source
        if row.get("reason_code") != reason or row.get("observed_at"):
            continue
        try:
            (run_dir / file).lstat()
        except FileNotFoundError:
            row.update(
                status="info",
                lab_pending=file,
                action_code="review",
                detail="尚未同步动态数据，仅有随包目录",
            )
        except OSError:
            pass
    return rows


def fresh_rows(folder):
    return initial_freshness(panel_health.freshness(run_dir=folder), folder)


def console_snapshot(host, payload):
    service = host.expedition_service
    rows = host_checks(
        payload.get("background"), payload.get("freshness"), scheduled=host.lab_background
    )
    # The copyable summary is built on the server from closed fields. Do not
    # serialize the remaining overview, even on a missing dependency/error.
    return {
        **report(service.catalog, service.feeds, rows),
        "scheduled": host.lab_background,
        "commands": host.lab_commands,
    }


def routes(host):
    from . import expedition_bridge as bridge

    return bridge.routes(host)


async def attach(host):

    async def diagnostics():
        fresh = await asyncio.to_thread(fresh_rows, host.data_dir)
        return host_checks(host._panel.background_rows(), fresh, scheduled=host.lab_background)

    host.lab_commands = await asyncio.to_thread(command_catalog.command_index)
    service = Expedition(
        await asyncio.to_thread(Catalog),
        host.cfg,
        reader=HostedReads(host.client, host.cfg.get("default_platform", "pc")),
        diagnostics=diagnostics,
    )
    return service
