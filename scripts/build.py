"""Genera las imágenes del README.

    pip install -r scripts/requirements.txt
    python scripts/build.py assets     # banner y proyectos, en ./assets
    python scripts/build.py barcode    # código de barras y weeks.json, en ./dist

Los textos van como trazos (no como <text>) para que se vean igual en todos lados,
sin depender de las tipografías que tenga instaladas cada uno.
"""
import base64
import json
import math
import os
import re
import sys
import urllib.request
from datetime import date, timedelta
from pathlib import Path

from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
USER = "eleniogarcia"
SKY, INK = "#8ccbf5", "#0d1216"

FONT = TTFont(ROOT / "scripts" / "archivo.woff2")
UPM = FONT["head"].unitsPerEm
CMAP = FONT.getBestCmap()
_sets = {}


def glyphs(weight, width):
    key = (weight, round(width, 1))
    if key not in _sets:
        _sets[key] = FONT.getGlyphSet(location={"wght": weight, "wdth": key[1]})
    return _sets[key]


class FlatPen(BasePen):
    """Escribe siempre los mismos comandos (M, L, Q, C, Z). Así dos anchos de la
    misma letra tienen la misma estructura y SMIL puede pasar de uno al otro."""

    def __init__(self, glyph_set, scale):
        super().__init__(glyph_set)
        self.out, self.k = [], scale

    def _p(self, *points):
        return " ".join(f"{x * self.k:.1f} {-y * self.k:.1f}" for x, y in points)

    def _moveTo(self, p): self.out.append("M" + self._p(p))
    def _lineTo(self, p): self.out.append("L" + self._p(p))
    def _curveToOne(self, a, b, c): self.out.append("C" + self._p(a, b, c))
    def _qCurveToOne(self, a, b): self.out.append("Q" + self._p(a, b))
    def _closePath(self): self.out.append("Z")


def letter(ch, size, weight, width):
    gs = glyphs(weight, width)
    g = gs[CMAP[ord(ch)]]
    pen = FlatPen(gs, size / UPM)
    g.draw(pen)
    return "".join(pen.out), g.width * size / UPM


def advance(ch, size, weight, width):
    return glyphs(weight, width)[CMAP[ord(ch)]].width * size / UPM


def text(s, x, y, size, weight=600, width=100, fill=INK, tracking=0.0):
    out = []
    for ch in s:
        d, w = letter(ch, size, weight, width)
        if d:
            out.append(f'<path transform="translate({x:.1f} {y})" d="{d}"/>')
        x += w + tracking * size
    return f'<g fill="{fill}">{"".join(out)}</g>'


def stretch(word, x, y, size, total, flip=False, dur=11, frames=20):
    """La palabra mide siempre `total`: una letra se ensancha y las demás le hacen lugar."""
    n = len(word)
    poses = []
    for f in range(frames + 1):
        focus = 0.5 + 0.5 * math.sin(2 * math.pi * f / frames)
        if flip:
            focus = 1 - focus
        pull = [95 * math.exp(-(((i + 0.5) / n - focus) ** 2) / 0.045) for i in range(n)]
        lo, hi = -40.0, 125.0
        for _ in range(16):
            mid = (lo + hi) / 2
            widths = [min(125, max(62, mid + p)) for p in pull]
            if sum(advance(c, size, 800, w) for c, w in zip(word, widths)) > total:
                hi = mid
            else:
                lo = mid
        pose, cx = [], x
        for c, p in zip(word, pull):
            d, w = letter(c, size, 800, min(125, max(62, lo + p)))
            pose.append((d, cx))
            cx += w
        poses.append(pose)
    out = []
    for i in range(n):
        ds = ";".join(p[i][0] for p in poses)
        xs = ";".join(f"{p[i][1]:.1f} {y}" for p in poses)
        out.append(
            f'<path d="{poses[0][i][0]}" transform="translate({poses[0][i][1]:.1f} {y})">'
            f'<animate attributeName="d" dur="{dur}s" repeatCount="indefinite" values="{ds}"/>'
            f'<animateTransform attributeName="transform" type="translate" dur="{dur}s" repeatCount="indefinite" values="{xs}"/>'
            "</path>"
        )
    return f'<g fill="{INK}">{"".join(out)}</g>'


def svg(w, h, body, label, bg):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{label}">'
        f'<defs><clipPath id="r"><rect width="{w}" height="{h}" rx="14"/></clipPath></defs>'
        f'<g clip-path="url(#r)"><rect width="{w}" height="{h}" fill="{bg}"/>{body}</g></svg>'
    )


# ---------------------------------------------------------------- banner
def banner():
    size = 366
    body = stretch("Elenio", 34, 306, size, 1132) + stretch("García", 34, 620, size, 1132, flip=True)
    body += text("Backend developer. Node.js, Python and SQL.", 44, 702, 31, 650)
    place = "Villa Mercedes, Argentina"
    w = sum(advance(c, 31, 650, 100) for c in place)
    body += text(place, 1156 - w, 702, 31, 650)
    return svg(1200, 744, body, "Elenio García Bustamante, backend developer", SKY)


# ---------------------------------------------------------------- proyectos
def shot(name, x, y, w, h, full, travel, dur):
    """Captura real del sitio, que se recorre sola de arriba a abajo y vuelve."""
    data = base64.b64encode((ROOT / "scripts" / "shots" / f"{name}.jpg").read_bytes()).decode()
    move = ""
    if travel:
        move = (
            f'<animateTransform attributeName="transform" type="translate" dur="{dur}s" repeatCount="indefinite" '
            f'values="0 0;0 0;0 {-travel};0 {-travel};0 0" keyTimes="0;.12;.55;.67;1" calcMode="spline" '
            'keySplines="0 0 1 1;.45 0 .3 1;0 0 1 1;.45 0 .3 1"/>'
        )
    return (
        f'<clipPath id="s"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="9"/></clipPath>'
        f'<g clip-path="url(#s)"><g>{move}<image x="{x}" y="{y}" width="{w}" height="{full}" href="data:image/jpeg;base64,{data}"/></g></g>'
    )


def simplebuy():
    ink = "#16100c"
    body = text("Simple", 48, 168, 136, 800, 98, ink, -0.03) + text("Buy", 48, 290, 136, 800, 98, ink, -0.03)
    body += text("Online stores for", 54, 446, 33, 600, 100, ink) + text("small businesses", 54, 486, 33, 600, 100, ink)
    body += shot("simplebuy", 560, 52, 700, 560, 1881, 1180, 20)
    return svg(1200, 540, body, "SimpleBuy, online stores for small businesses", "#f95d12")


def half(name, title, line, bg, fg, sub, full, travel):
    body = text(title, 34, 92, 74, 800, 94, fg, -0.03) + text(line, 37, 138, 25, 600, 100, sub)
    body += shot(name, 36, 176, 528, 400, full, travel, 17)
    return svg(600, 500, body, f"{title}, {line}", bg)


# ---------------------------------------------------------------- código de barras
def contributions():
    """{fecha: cantidad} del último año. Con token usa la API; sin token, la página pública."""
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        query = "query($u:String!){user(login:$u){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}"
        req = urllib.request.Request(
            "https://api.github.com/graphql",
            data=json.dumps({"query": query, "variables": {"u": USER}}).encode(),
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        )
        data = json.load(urllib.request.urlopen(req, timeout=30))
        weeks = data["data"]["user"]["contributionsCollection"]["contributionCalendar"]["weeks"]
        return {d["date"]: d["contributionCount"] for w in weeks for d in w["contributionDays"]}
    page = urllib.request.urlopen(f"https://github.com/users/{USER}/contributions", timeout=30).read().decode()
    days = {}
    for tag in re.findall(r"<td[^>]*ContributionCalendar-day[^>]*>", page):
        days[re.search(r'\bid="([^"]+)"', tag)[1]] = re.search(r'data-date="([^"]+)"', tag)[1]
    out = {d: 0 for d in days.values()}
    for target, n in re.findall(r'<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*(\d+) contribution', page):
        out[days[target]] = int(n)
    return out


def by_week(days):
    weeks = {}
    for d, n in days.items():
        day = date.fromisoformat(d)
        sunday = day - timedelta(days=(day.weekday() + 1) % 7)
        weeks[sunday.isoformat()] = weeks.get(sunday.isoformat(), 0) + n
    return [{"d": d, "n": n} for d, n in sorted(weeks.items())]


def barcode(weeks):
    top = max([w["n"] for w in weeks] + [1])
    x0, x1, y, h = 44, 1156, 44, 190
    cell = (x1 - x0) / len(weeks)
    bars = []
    for i, w in enumerate(weeks):
        bw = cell * (0.36 + 0.49 * math.sqrt(w["n"] / top) if w["n"] else 0.18)
        bars.append(f'<rect x="{x0 + i * cell:.1f}" y="{y}" width="{bw:.1f}" height="{h}" style="animation-delay:{i * 16}ms"/>')
    fmt = lambda d: f"{date.fromisoformat(d):%B} {date.fromisoformat(d).year}"
    last = fmt(weeks[-1]["d"])
    lw = sum(advance(c, 27, 650, 100) for c in last)
    style = (
        "<style>.b rect{transform-origin:0 44px;animation:p .7s cubic-bezier(.2,.8,.2,1) backwards}"
        "@keyframes p{from{transform:scaleY(0)}}"
        ".l{animation:l 7s cubic-bezier(.5,0,.5,1) 1.6s infinite;opacity:0}"
        f"@keyframes l{{0%{{transform:translateX(0);opacity:1}}26%{{transform:translateX({x1 - x0}px);opacity:1}}"
        f"52%{{transform:translateX(0);opacity:1}}53%,100%{{transform:translateX(0);opacity:0}}}}"
        "@media(prefers-reduced-motion:reduce){.b rect,.l{animation:none}}</style>"
    )
    body = style + f'<g class="b" fill="{INK}">{"".join(bars)}</g>'
    body += f'<rect class="l" x="{x0}" y="{y - 14}" width="4" height="{h + 28}" fill="#e5202b"/>'
    body += text(fmt(weeks[0]["d"]), x0, 286, 27, 650) + text(last, x1 - lw, 286, 27, 650)
    return svg(1200, 322, body, "My last year on GitHub as a barcode, one bar per week", SKY)


if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "assets"
    if what == "barcode":
        out = ROOT / "dist"
        weeks = by_week(contributions())
        files = {"barcode.svg": barcode(weeks), "weeks.json": json.dumps({"weeks": weeks})}
    else:
        out = ROOT / "assets"
        files = {
            "banner.svg": banner(),
            "simplebuy.svg": simplebuy(),
            "mielissimo.svg": half("mielissimo", "Mielissimo", "Candy store and point of sale", "#f2587d", "#1b0a10", "#1b0a10", 1196, 700),
            "club.svg": half("clubjudicial", "Club Judicial", "Members, rentals and payments", "#1c261b", "#dfb93a", "#f5f1e2", 328, 0),
        }
    out.mkdir(exist_ok=True)
    for name, content in files.items():
        (out / name).write_text(content, encoding="utf-8")
        print(f"{name}: {len(content) / 1024:.0f} KB")
