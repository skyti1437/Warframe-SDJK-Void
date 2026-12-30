"""Original star-chart layout for an in-memory, single-message PNG."""

import io
import math
import random
from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

if "." in __package__:
    from ..core.expedition.chat import percent
    from ..core.expedition.language import DEFAULT
else:
    from core.expedition.chat import percent
    from core.expedition.language import DEFAULT

TEXT = "#f6f7f3"
JADE = "#72e4d0"
GOLD = "#f3ce89"
MUTED = "#acc0d1"
RULE = "#2d435a"
PANEL = "#112337"
# The integrated package shares the host cards' OFL font files.
_FONT_DIR = Path(__file__).resolve().parents[1] / "core/data/fonts"
FONT = _FONT_DIR / "NotoSansCJKsc-Subset-Regular.otf"
S = 2


def _sky(draw, width, height):
    rng = random.Random(45)
    for y in range(height):
        glow = max(0, (410 - y) / 410)
        draw.line(
            (0, y * S, width * S, y * S),
            width=S,
            fill=(9 + int(7 * glow), 19 + int(17 * glow), 33 + int(24 * glow)),
        )
    for _ in range(290):
        x, y = rng.randint(0, width), rng.randint(0, 420)
        radius = rng.choice((0.5, 0.8, 1.5)) * S
        draw.ellipse(
            (x * S - radius, y * S - radius, x * S + radius, y * S + radius),
            fill=rng.choice(("#284158", "#335570", "#4b6579")),
        )


def constellation(draw, cx, cy, scale=1):
    """Faceted relic, meridian and orbital ticks. No downloaded artwork."""

    def point(x, y):
        return (round((cx + x * scale) * S), round((cy + y * scale) * S))

    for radius, color in ((126, "#365066"), (143, "#294555"), (150, "#2c4253")):
        draw.ellipse((point(-radius, -radius), point(radius, radius)), outline=color, width=S)
    for deg in range(0, 360, 5):
        v = math.radians(deg)
        r = 143 if deg % 30 else 137
        draw.line(
            (point(math.cos(v) * r, math.sin(v) * r), point(math.cos(v) * 150, math.sin(v) * 150)),
            width=S,
            fill=GOLD if deg % 30 == 0 else "#506377",
        )
    for angle in (19, -19):
        a = math.radians(angle)
        ring = []
        for i in range(121):
            t = i * math.pi / 60
            x, y = 176 * math.cos(t), 46 * math.sin(t)
            ring.append(point(x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)))
        draw.line(ring, fill="#536779", width=S)
    vertices = [
        (0, -111),
        (-72, -27),
        (-58, 51),
        (0, 109),
        (58, 51),
        (72, -27),
        (0, -46),
        (-38, 1),
        (0, 64),
        (38, 1),
        (0, 8),
    ]
    facets = [
        ((0, 1, 6), "#f8dd9c"),
        ((0, 6, 5), "#b67c42"),
        ((1, 2, 7), "#aa7842"),
        ((1, 7, 6), "#7b532e"),
        ((6, 9, 5), "#e8c785"),
        ((5, 9, 4), "#714d30"),
        ((2, 7, 8), "#e0ad67"),
        ((8, 9, 4), "#c58c51"),
        ((2, 8, 3), "#885938"),
        ((4, 3, 8), "#f9d18b"),
        ((6, 7, 10), "#c5fff0"),
        ((7, 10, 8), "#368b91"),
        ((10, 9, 8), "#216274"),
        ((6, 9, 10), "#72e4d0"),
    ]
    for ids, color in facets:
        draw.polygon([point(*vertices[i]) for i in ids], fill=color, outline="#142938", width=2 * S)
    for x, y in ((-115, -83), (96, -76), (111, 90), (-93, 84)):
        draw.polygon(
            [
                point(x, y - 9),
                point(x + 3, y - 2),
                point(x + 9, y),
                point(x + 3, y + 2),
                point(x, y + 9),
                point(x - 3, y + 2),
                point(x - 9, y),
                point(x - 3, y - 2),
            ],
            fill=GOLD,
        )


def render(catalog, opts, result, lang=DEFAULT, tc_fonts=None):
    faces = None
    if lang.code == "tc":
        faces = tc_fonts() if tc_fonts else None
        if faces is None:
            raise ValueError("TC font pack unavailable")
    item = catalog.items[opts.target]
    step = result["route"][0]
    sources = catalog.sources.get(step["relic"], [])
    width, height = 960, 1080
    img = Image.new("RGB", (width * S, height * S))
    draw = faces.guard_draw(img) if faces else ImageDraw.Draw(img)
    _sky(draw, width, height)
    constellation(draw, 742, 225, 1.02)

    @lru_cache(maxsize=32)
    def font(size, bold=False):
        if faces:
            return faces.get("bold" if bold else "regular", size)
        path = FONT.with_name("NotoSansCJKsc-Subset-Bold.otf") if bold else FONT
        return ImageFont.truetype(str(path if path.is_file() else FONT), size * S)

    def text(x, y, content, size, color=TEXT, *, limit=840, bold=False, right=False):
        size = int(size)
        while size > 16 and font(size, bold).getlength(content) > limit * S:
            size -= 1
        if font(size, bold).getlength(content) > limit * S:
            raise ValueError("unrepresentable card field")
        draw.text(
            (x * S, y * S),
            content,
            font=font(size, bold),
            anchor="rm" if right else "lm",
            fill=color,
        )

    def box(x, y, w, h, color=PANEL, r=14):
        draw.rounded_rectangle((x * S, y * S, (x + w) * S, (y + h) * S), radius=r * S, fill=color)

    def rule(y):
        draw.line((48 * S, y * S, 912 * S, y * S), fill=RULE, width=S)

    box(48, 45, 8, 26, JADE, 2)
    text(
        72,
        56,
        "SDJK    /    " + lang("遗物远征", "RELIC EXPEDITION", "遺物遠征"),
        23,
        JADE,
        bold=True,
    )
    text(
        910,
        56,
        lang(
            f"{opts.squad} 人同开    /    {opts.rounds} 轮    /    {opts.traces} 光体",
            f"Squad {opts.squad}    /    Rounds {opts.rounds}    /    Traces {opts.traces}",
            f"{opts.squad} 人同開    /    {opts.rounds} 輪    /    {opts.traces} 光體",
        ),
        22,
        MUTED,
        right=True,
    )
    text(46, 137, lang.target(item), 58, limit=510, bold=True)
    text(48, 210, lang("本轮推荐", "Next round", "本輪推薦"), 24, MUTED)
    text(
        46,
        272,
        f"{lang.relic(step['relic'])}  ·  {lang.grade(step['grade'])}",
        50,
        GOLD,
        limit=530,
        bold=True,
    )
    mode = (
        lang("仅用库存", "Stock only", "僅用庫存")
        if opts.stock is not None
        else lang("假设可刷遗物充足", "Farmable relics", "假設可刷遺物充足")
    )
    cost = step["cost"]
    note = lang(f"每人消耗 {cost} 光体", f"{cost} Traces each", f"每人消耗 {cost} 光體")
    text(48, 344, f"{mode}    /    {note}", 25, MUTED, limit=548)
    box(48, 395, 864, 128, "#152c41")
    text(76, 431, lang("选奖优先顺序", "Pick one reward in this order", "選獎優先順序"), 23, JADE)
    priority = lang.priority(item, step, "  >  ")
    text(76, 479, priority, 34, limit=808, bold=True)
    for x, label, value, color in (
        (48, lang("本轮命中", "Hit this round", "本輪命中"), percent(step["hit"]), JADE),
        (
            352,
            lang("预计新增", "New types (avg.)", "預計新增"),
            f"{result['expected']:.2f}" + lang(" 种", "", " 種"),
            TEXT,
        ),
        (648, lang("集齐所选", "All selected", "集齊所選"), percent(result["finish"]), GOLD),
    ):
        text(x, 577, label, 24, MUTED)
        text(x, 628, value, 43, color, bold=True, limit=260)
    rule(689)
    text(
        48,
        731,
        lang(
            "同一遗物  /  本轮命中率", "Same relic  /  Chance this round", "同一遺物  /  本輪命中率"
        ),
        26,
        TEXT,
        bold=True,
    )
    text(912, 731, lang("从完整起算", "From Intact", "從完整起算"), 22, MUTED, right=True)
    for i, row in enumerate(result["comparison"]):
        x = 48 + i * 223
        color = JADE if row["grade"] == step["grade"] else MUTED
        if lang.code == "en":
            text(x, 778, lang.grade(row["grade"]), 21, color, limit=192)
            text(x, 865, percent(row["hit"]), 23, color, limit=100, bold=True)
            text(x + 192, 865, str(row["cost"]) + " VT", 19, MUTED, limit=82, right=True)
        else:
            text(x, 790, lang.grade(row["grade"]), 23, color)
            text(x + 192, 790, percent(row["hit"]), 23, color, right=True)
            text(x, 865, str(row["cost"]) + lang(" 光体", "", " 光體"), 21, MUTED)
        box(x, 821, 192, 10, RULE, 5)
        box(x, 821, max(5, 192 * row["hit"]), 10, color, 5)
    rule(908)
    text(48, 954, lang("遗物来源", "Source", "遺物來源"), 23, GOLD, bold=True)
    place = (
        f"{lang.location(catalog, sources[0][0])}  {sources[0][1]:g}%"
        if sources
        else lang(
            "仅计入已填库存，未列常规来源",
            "Stock only. No regular source listed.",
            "僅計入已填庫存，未列常規來源",
        )
    )
    text(170, 954, place, 24, limit=736)
    text(
        48,
        1024,
        lang(
            "每人每轮选一件，按部件种类计。命中后重新规划。",
            "One of each part. Replan after every round.",
            "每人每輪選一件，按部件種類計。命中後重新規劃。",
        ),
        21,
        MUTED,
        limit=640,
    )
    text(912, 1024, "SDJK    /    " + catalog.snapshot["game"], 20, JADE, right=True)
    with io.BytesIO() as stream:
        img.resize((width, height), Image.Resampling.LANCZOS).save(stream, "PNG", compress_level=4)
        return stream.getvalue()
