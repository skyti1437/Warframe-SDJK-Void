"""Project display rows into filterable WebChat items. Never ship a handler or an API response."""

from __future__ import annotations
import re
import unicodedata

if "." in __package__:
    from ..core import card_text, i18n
    from ..presentation import card_topics
    from ..core.card_document import _is_kv_line, _kv_partition
    from ..core.commands import directory
    from ..core.rotation_refresh import ROUTES as ROTATION_ROUTES
    from ..core.ui_messages import ui
else:
    from core import card_text, i18n
    from presentation import card_topics
    from core.card_document import _is_kv_line, _kv_partition
    from core.commands import directory
    from core.rotation_refresh import ROUTES as ROTATION_ROUTES
    from core.ui_messages import ui

CLOCKS = {"timers", "cetus"}
LISTINGS = {"wm", "wr", "rm", "xh"}
MARKETS = LISTINGS | {"rank", "trend", "ducats"}
WORLD = {
    "bounty",
    "sortie",
    "archon",
    "voidtrader",
    "dailydeals",
    "natahgasa",
    "calendar",
    "deeparchimedea",
    "temporalarchimedea",
    "steelpath",
    "slivershop",
    "arbitration",
    "arbtable",
    "alerts",
    "invasions",
    "nightwave",
    "news",
    "synthtargets",
    "construction",
    "voidstorms",
    "events",
    "conclave",
    "primevault",
    "clanrewards",
    "flashsales",
    "incarnon",
    "tenet",
    "coda",
    "acrichis",
    "descendia",
    "incursions",
}
RELICS = {"farm", "relic", "parts", "openrelic"}
REFERENCE = {
    "wiki",
    "ranges",
    "analysis",
    "disposition",
    "valence",
    "splice",
    "riventraits",
    "loadoutrecommend",
}
ROUTES = CLOCKS | MARKETS | WORLD | RELICS | REFERENCE | {"help"}
# Explicit read-only allowlist. Commands with model, vision, account or subscription state
# cannot be called from an inline view. Reference cards use local filtering only.
RELOAD = CLOCKS | WORLD | MARKETS | RELICS
# Only known displays affect presentation. Store neither the raw command nor a user's query.
_PRESENTATIONS = RELICS | {
    "synthtargets",
    "slivershop",
    "clanrewards",
    "acrichis",
    "primevault",
    "voidstorms",
    "arbitration",
    "arbtable",
    "nightwave",
    "incursions",
    "steelpath",
    "sortie",
    "archon",
    "construction",
    "conclave",
    "tenet",
    "coda",
    "disposition",
    "analysis",
    "flashsales",
    "voidtrader",
    "splice",
    "dailydeals",
    "natahgasa",
    "alerts",
}
NUMBER = r"\d{1,9}(?:,\d{3}){0,2}"
PRICE = re.compile(rf"^({NUMBER}(?:\.\d{{1,4}})?)\s*(?:p|白金|platinum)$", re.I)
DUCAT = re.compile(rf"^({NUMBER})\s*(?:杜(?:卡德)?|ducats?)$", re.I)
_TC_GROUPS = {
    "核心入口": "核心入口",
    "世界状态与周期": "世界狀態與週期",
    "周常与轮换": "每週活動與輪替",
    "商店与兑换": "商店與兌換",
    "市场与查价": "市場與查價",
    "遗物与刷取": "遺物與刷取",
    "紫卡与伤害配卡": "裂罅與傷害配裝",
    "资料与推送": "資料與推播",
}


def _fold(value):
    return "".join(unicodedata.normalize("NFKC", value).casefold().split())


def _language(zh, en, tc):
    return tc if i18n.uses_tc_pack() else en if i18n.is_en() else zh


def _entry_text(row, local):
    key = row["key"]
    english = i18n.is_en()
    example = row["examples"][english]
    summary = row["description"][english]
    if local:
        summary = local.summary
        if local.examples:
            example = local.examples[0]
    if i18n.uses_tc_pack():
        if key == "trend":
            # Keep the pack's command alias, and use the same example in every language.
            alias = local.aliases[0] if local and local.aliases else "趨勢"
            example = f"{alias} 重錘射擊"
        elif key == "today" and not local:
            example, summary = "今日", "目前輪換、資料時效與個人待辦"
        elif key == "foundry" and not local:
            example, summary = "缺件 Volt Prime", "依配方記錄部件，查遺物來源與賣單"
        elif key == "mastery" and not local:
            example, summary = "精通", "記錄練級狀態與尚未練滿的裝備"
        elif key == "checklist" and not local:
            example, summary = "清單", "手動勾選與撤銷每日及每週任務，依週期重設"
        elif key == "drops" and not local:
            example, summary = "掉落 重錘射擊", "依物品查來源，依節點或輪次查獎勵與機率"
        elif key == "wfplan" and not local:
            example, summary = "遠征 Wisp 4人", "依庫存和虛空光體規劃下一輪"
    if key == "dun":
        # The first published example may create a subscription. Use help only.
        example, summary = passive_help()
    return example, summary


def passive_help():
    return (
        _language("蹲 帮助", "subscribe help", "蹲 幫助"),
        _language(
            "查看订阅类型和取消方法",
            "Review subscription types and cancellation",
            "查看訂閱類型與取消方式",
        ),
    )


def _search(rows, terms, blocked):
    reviewed = i18n.localized_commands()
    hits = []
    for row in rows:
        key = row["key"]
        if key in blocked:
            continue
        local = reviewed.get(key)
        names = [key, *row["name"], *row["aliases"]]
        extras = []
        if local:
            names += [local.label, *local.aliases]
            extras = [local.summary, *local.examples]
        names = [_fold(n) for n in names]
        all_words = [
            *names,
            *map(
                _fold,
                (
                    *row["group"],
                    *row["examples"],
                    *row["description"],
                    *row.get("keywords", ()),
                    *extras,
                ),
            ),
        ]
        if not all(any(word in field for field in all_words) for word in terms):
            continue
        score = sum(
            6 if w in names else 3 if any(n.startswith(w) for n in names) else 1 for w in terms
        )
        hits.append((score, *_entry_text(row, local)))
    return sorted(hits, key=lambda hit: -hit[0])


def _kind(route):
    for group, style in (
        (CLOCKS, "clock"),
        (WORLD, "world"),
        (MARKETS, "market"),
        (RELICS, "relic"),
        (REFERENCE, "reference"),
    ):
        if route in group:
            return style
    return "guide"


def _row(group, cells, labels=(), *, listing=False):
    row = {"group": group, "cells": list(cells)}
    if labels:
        row["labels"] = list(labels)
    for cell in cells[:1] if listing else cells:
        if (price := PRICE.fullmatch(cell)) and "price" not in row:
            row["price"] = float(price[1].replace(",", ""))
        if (ducats := DUCAT.fullmatch(cell)) and "ducats" not in row:
            row["ducats"] = int(ducats[1].replace(",", ""))
    return row


def _guide(host, event, parsed):
    blocked = directory.disabled_for(host, event)
    entries = []
    words = tuple(dict.fromkeys(_fold(t) for t in parsed.content if t.strip()))
    if len(words) > 8:
        return []
    localized = i18n.localized_commands()
    can_push = getattr(host, "_lab_can_push", lambda _: False)(event.unified_msg_origin)
    for entry in getattr(host, "lab_commands", ()):
        if not can_push and not words and entry["key"] == "dun":
            continue
        hits = _search([entry], words, blocked)
        if not hits:
            continue
        score, example, summary = hits[0]
        lang = int(i18n.is_en())
        local = localized.get(entry["key"])
        name = local.label if local else entry["name"][lang]
        aliases = [entry["key"], *entry["aliases"], *entry.get("keywords", ()), *entry["name"]]
        if local:
            aliases += list(local.aliases)
        group = entry["group"][lang]
        if i18n.uses_tc_pack():
            group = _TC_GROUPS.get(entry["group"][0], group)
            name = {
                "wfplan": "遠征",
                "checklist": "清單",
                "today": "今日",
                "mastery": "精通",
                "foundry": "缺件",
            }.get(entry["key"], name)
        row = _row(group, [name, summary])
        row.update(copy=example, terms=" ".join(dict.fromkeys(aliases)))
        entries.append((score, row))
    return [row for _, row in sorted(entries, key=lambda match: -match[0])]


def _tables(page):
    mapped = {}
    for table in page.tables if page else ():
        labels = ()
        for pos, cells, header in table.members:
            if header:
                labels = cells
            mapped[pos] = (table.roles, labels, cells, header, table.split)
    return mapped


def _safe_cell(cell):
    # Cells are indexed before table formatting. Use the same plain-text conversion as -w.
    return card_text._SEG_MARK_RE.sub("", card_text._POL_MARK_RE.sub("", cell)).strip()


def _ranges(out, group, line):
    parsed = card_text.parse_ranges(line)
    if not parsed:
        return
    columns = parsed["cols"]
    options = out.setdefault("combos", [])
    options.extend(x for x in columns if x not in options)
    out.setdefault("selected", columns[parsed["primary"]])
    for name, *values in parsed["rows"]:
        fields = dict(zip(columns, values, strict=True))
        row = _row(group, [_safe_cell(name), _safe_cell(values[parsed["primary"]])])
        row["variants"] = {k: _safe_cell(v) for k, v in fields.items()}
        out["rows"].append(row)


def _chart(out, group, line):
    chart = card_text.parse_chart(line)
    if not chart or len(chart["values"]) > 256:
        return False
    # Search and plain fallbacks need the same high, low and latest points as the chart buttons.
    row = _row(group, [chart["title"]])
    row["chart"] = {k: chart[k] for k in ("unit", "labels", "values", "volumes") if k in chart}
    row["detail"] = [card_text.chart_text_lines(chart)[-1].removeprefix("· ")]
    out["rows"].append(row)
    return True


def _read_page(out, reply, route, number, title, raw, multi):
    page = reply.card_page(number)
    ticks = getattr(reply, "ticks", {})
    tables = _tables(page)
    label, lines, _, indices = card_text._plain_parts(title, raw, "", keep_columns=True)
    consumed = set()
    group = label if multi else ""
    labels = ()
    previous = None
    serial = 0
    for line_pos, (src, text) in enumerate(zip(indices, lines, strict=True)):
        if not text.strip() or src in consumed:
            continue
        if route == "ranges" and raw[src].startswith("§RANGES"):
            _ranges(out, group, raw[src])
            consumed.add(src)
            continue
        if route == "trend" and raw[src].startswith("§CHART") and _chart(out, group, raw[src]):
            consumed.add(src)
            continue
        if route == "bounty" and (text.startswith("　▸ ") or "⟦tents⟧" in raw[src]):
            previous = _row(group, text.strip().removeprefix("▸ ").split("｜"))
            out["rows"].append(previous)
            continue
        if route == "voidtrader" and text.startswith("· [") and text.endswith("]"):
            group = text[3:-1]
            continue
        tick = ticks.get(src)
        if src in tables:
            roles, names, cells, header, split = tables[src]
            if header:
                continue
            cells = [_safe_cell(x) for x in cells]
            names = [_safe_cell(x) for x in names]
            if route == "xh":
                # The text card already prefixes reputation and ephemera with their label.
                out["layout"] = "lich"
                for i, name in enumerate(names[: len(cells)]):
                    if roles[i] != "name" and name and cells[i].startswith(name):
                        cells[i] = cells[i].removeprefix(name).strip() or cells[i]
            listing = page.listings.get(src) if page and route in LISTINGS else None
            if listing:
                # Use the typed row, never infer identity or source by matching text or price.
                if split or "name" not in roles or len(cells) > len(roles):
                    raise ValueError("Unknown listing layout")
                pos = roles.index("name")
                if pos >= len(cells):
                    raise ValueError("Missing participant column")
                if route != "xh" and pos + 1 < len(cells):
                    # The static table prefixes reputation with its own label. The inline
                    # field already labels the number. RM does not provide WM reputation.
                    rep = cells[pos + 1]
                    if rep == "—":
                        cells[pos + 1] = ""
                    elif match := re.search(r"-?[0-9]+", rep):
                        if rep == ui("market.orders.reputation", count=int(match[0])):
                            cells[pos + 1] = match[0]
                if listing.buyer:
                    serial += 1
                    cells[pos] = f"#{serial:02d}"
                    if pos < len(names):
                        names[pos] = {"zh": "编号", "tc": "編號"}.get(i18n.current_lang(), "No.")
                    out["masked"] = True
            width = split or len(cells)
            for start in range(0, len(cells), max(1, width)):
                fields = cells[start : start + width]
                if not any(fields):
                    continue
                previous = _row(group, fields, names[:width], listing=bool(listing))
                if route == "synthtargets" and page and src in page.search_terms:
                    previous["terms"] = _safe_cell(page.search_terms[src])
                if listing:
                    previous["ingame"] = listing.ingame
                    if listing.source:
                        previous["source"] = listing.source
                    if not listing.buyer:
                        previous["sellerIndex"] = pos
                        if listing.message:
                            previous["whisper"] = listing.message
                out["rows"].append(previous)
            continue

        if text.startswith("※"):
            if route not in CLOCKS:
                out["notes"].append(text.removeprefix("※").strip())
            continue
        if text.startswith("◆"):
            labels = ()
            previous = None
            role = page.row_role(src) if page else None
            if role == "section" or (role is None and not _is_kv_line(text)):
                group = text.removeprefix("◆").strip()
                if multi and label and label != group:
                    group = label + " · " + group
                continue
            # The clock hero recomputes the earliest transition from absolute timestamps.
            if route == "cetus" and ticks:
                continue
            head, sep, body = _kv_partition(text.removeprefix("◆").strip())
            row = _row(group, [head, body] if sep else [head])
            row["summary"] = True
            if group:
                out["rows"].append(row)
            else:
                out["summary"].append(row["cells"])
            continue

        if text.startswith("　") and tick is None:
            following = lines[line_pos + 1] if line_pos + 1 < len(lines) else ""
            if previous is None and following.startswith("· ") and "　" in text.lstrip("　"):
                labels = tuple(text.lstrip("　").split("　"))
                continue
            if previous is not None:
                previous.setdefault("detail", []).append(text.strip())
                continue

        cells = text[2:].split("　") if text.startswith("· ") else text.strip().split("　")
        if tick:
            # Drop the static time string. Missing fields have no guessed deadline.
            cells = cells[:-1] or cells
        previous = _row(group, cells, labels)
        if route in {"incarnon", "tenet", "coda"} and page and src in page.search_terms:
            previous["terms"] = _safe_cell(page.search_terms[src])
        if tick:
            previous["clock"] = tick
        out["rows"].append(previous)


def _empty_listings(reply, route):
    if route not in LISTINGS:
        return False
    card = reply.card_page()
    return (
        card is not None
        and card.route == ("wr" if route == "rm" else route)
        and type(card.total) is int
        and card.total == 0
    )


def project(host, event, reply, parsed, *, refreshing=False):
    """Construct an allowlisted snapshot with display text only. Ineligible cards stay intact."""
    route = parsed.command
    if (
        route not in ROUTES
        or parsed.whisper
        or reply.whisper
        or reply.raw_text is not None
        or reply.text_only
        or parsed.force_image
        or parsed.force_text
        or (reply.riven_splice and route != "analysis")
        or reply.title == ui("notice.title")
    ):
        return None
    if route in LISTINGS and not reply.semantic:
        return None
    pages = reply.pages or [(reply.title, reply.lines)]
    output = dict(
        kind=_kind(route),
        title=_safe_cell(reply.title or pages[0][0]),
        lang=i18n.current_lang(),
        summary=[],
        rows=[],
        notes=[],
        masked=False,
        footer=card_text.display_footer(reply.footer or ""),
        page=list(reply.page_position or (1, 1)),
    )
    output["topic"], output["category"] = card_topics.for_route(route, output["lang"])
    if route in _PRESENTATIONS:
        output["layout"] = route
    # Only a complete, typed result may erase old listings. Keep initial empty replies
    # on the normal command path with their original filter tips and component prices.
    if refreshing and _empty_listings(reply, route):
        output["page"] = [1, 1]
        output["summary"] = [
            {
                "zh": ["当前结果", "暂无符合条件的挂单，可稍后刷新。"],
                "tc": ["目前結果", "目前沒有符合條件的掛單，可稍後重新整理。"],
            }.get(output["lang"], ["Listings", "No matching listings. Refresh later."])
        ]
        return output
    if any(line.startswith(ui("notice.reason", reason="")) for line in reply.lines[:1]):
        return None
    if route == "trend" and getattr(reply, "trend_cards", None):
        cards = {}
        for rank, (title, lines) in reply.trend_cards.items():
            doc = dict(title=_safe_cell(title), rows=[], summary=[], notes=[])
            _read_page(doc, reply, route, 0, title, lines, False)
            if doc["rows"] or doc["summary"]:
                cards[rank] = doc
        if reply.trend_rank not in cards:
            return None
        output.update(cards[reply.trend_rank])
        if len(cards) > 1:
            output.update(rank=reply.trend_rank, ranks=cards)
    elif route == "help":
        output["rows"] = _guide(host, event, parsed)
        if not output["rows"]:
            return None
        output["page"] = [1, 1]
    else:
        for number, (title, lines) in enumerate(pages):
            _read_page(output, reply, route, number, title, lines, len(pages) > 1)
        if route in LISTINGS and not any("ingame" in row for row in output["rows"]):
            return None
        if route in CLOCKS and not any("clock" in r for r in output["rows"]):
            return None
        if not output["rows"] and len(output["summary"]) >= 3:
            output["rows"] = [_row("", cells) for cells in output["summary"]]
            output["summary"] = []
        if len(output["rows"]) < 2 and route not in RELOAD and not reply.page_position:
            return None
        if not output["rows"] and not (route in ROTATION_ROUTES and output["summary"]):
            return None
        if len(output["rows"]) > 450:
            return None
    if output.get("selected"):
        # The chosen combination has its own control and can change without a new request.
        selected = re.escape(output["selected"])
        output["title"] = re.sub(rf"\s*[（(]{selected}[）)]$", "", output["title"])
    output["notes"] = list(dict.fromkeys(output["notes"]))
    return output


def fallback(document):
    """Use visible fields for fallback text. Copy-only whispers stay on the interactive card."""
    lines = [f"【{document['title']}】"]
    lines.extend("　".join(row) for row in document["summary"])
    last = None
    for row in document["rows"]:
        if row["group"] and row["group"] != last:
            lines.append("◆ " + row["group"])
        last = row["group"]
        cells = row["cells"]
        labels = row.get("labels", [])
        lines.append(
            "· "
            + "　".join(
                (labels[i] + " " if i < len(labels) and labels[i] else "") + cell
                for i, cell in enumerate(cells)
                if cell
            )
        )
        lines += ["　" + line for line in row.get("detail", ())]
        if row.get("copy"):
            lines.append("　" + row["copy"])
    lines.extend("※ " + note for note in document["notes"])
    if document["footer"]:
        lines.append("—— " + document["footer"])
    return "\n".join(lines)
