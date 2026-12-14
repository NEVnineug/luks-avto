#!/usr/bin/env python3
"""Мінімальний статичний збирач сайту «Люкс Авто».

src/pages/*.html  -> корінь репозиторію (*.html)
src/partials/*    -> спільні частини (head, header, footer, modals, icons)

Синтаксис у сторінках:
  <!--meta ... -->              — блок метаданих (key: value) на початку файлу
  {{> name}}                    — вставити src/partials/name.html
  {{key}}                       — підставити значення з meta
  <img-r src="team" alt="…" sizes="…" class="…" eager>
                                — адаптивне зображення з assets/img/<src>-<w>.webp

Запуск:  python3 build.py
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
IMG = ROOT / "assets" / "img"
SITE = "https://luks-avto.com.ua"
WIDTHS = (480, 960, 1600)

try:
    from PIL import Image
except ImportError:  # розміри зображень необов'язкові
    Image = None


def read(p: Path) -> str:
    return p.read_text(encoding="utf-8")


def parse_meta(text: str):
    m = re.match(r"\s*<!--meta\n(.*?)\n-->\n", text, re.S)
    meta = {}
    if m:
        for line in m.group(1).splitlines():
            if ":" in line:
                k, v = line.split(":", 1)
                meta[k.strip()] = v.strip()
        text = text[m.end():]
    return meta, text


_size_cache = {}


def img_size(name: str, w: int):
    key = (name, w)
    if key not in _size_cache:
        f = IMG / f"{name}-{w}.webp"
        if Image and f.exists():
            with Image.open(f) as im:
                _size_cache[key] = im.size
        else:
            _size_cache[key] = None
    return _size_cache[key]


def render_img(match: re.Match) -> str:
    attrs_src = match.group(1)
    attrs = dict(re.findall(r'([\w-]+)="([^"]*)"', attrs_src))
    eager = re.search(r"\beager\b", attrs_src) is not None
    name = attrs.pop("src")
    alt = attrs.pop("alt", "")
    sizes = attrs.pop("sizes", "100vw")
    available = [w for w in WIDTHS if (IMG / f"{name}-{w}.webp").exists()]
    if not available:
        sys.exit(f"[build] немає зображення: {name}")
    srcset = ", ".join(f"assets/img/{name}-{w}.webp {w}w" for w in available)
    default = 960 if 960 in available else available[-1]
    size = img_size(name, default)
    extra = "".join(f' {k}="{v}"' for k, v in attrs.items())
    dims = f' width="{size[0]}" height="{size[1]}"' if size else ""
    loading = ' fetchpriority="high"' if eager else ' loading="lazy" decoding="async"'
    return (f'<img src="assets/img/{name}-{default}.webp" srcset="{srcset}" '
            f'sizes="{sizes}" alt="{alt}"{dims}{loading}{extra}>')


def render(text: str, meta: dict, partials: dict) -> str:
    for _ in range(3):  # partials можуть містити partials
        text = re.sub(r"\{\{>\s*([\w-]+)\s*\}\}", lambda m: partials[m.group(1)], text)
    text = re.sub(r"<img-r\s+([^>]*?)\s*/?>", render_img, text)

    def var(m):
        key = m.group(1)
        if key.startswith("nav_"):
            return ' aria-current="page"' if meta.get("nav") == key[4:] else ""
        return meta.get(key, "")

    return re.sub(r"\{\{\s*([\w]+)\s*\}\}", var, text)


def main():
    partials = {p.stem: read(p) for p in (SRC / "partials").glob("*.html")}
    pages = sorted((SRC / "pages").glob("*.html"))
    urls = []
    for page in pages:
        meta, body = parse_meta(read(page))
        slug = page.name
        path = "" if slug == "index.html" else slug
        meta.setdefault("canonical", f"{SITE}/{path}")
        meta.setdefault("og_image", f"{SITE}/assets/img/og-cover.jpg")
        meta["body"] = ""
        layout = partials["layout"].replace("{{content}}", body)
        html = render(layout, meta, partials)
        leftovers = re.findall(r"\{\{[^}]*\}\}", html)
        if leftovers:
            sys.exit(f"[build] {slug}: не підставлено {leftovers}")
        (ROOT / slug).write_text(html, encoding="utf-8")
        if slug != "404.html":
            urls.append(f"{SITE}/{path}")
        print(f"[build] {slug}")
    sitemap = ['<?xml version="1.0" encoding="UTF-8"?>',
               '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sitemap += [f"  <url><loc>{u}</loc></url>" for u in urls]
    sitemap.append("</urlset>\n")
    (ROOT / "sitemap.xml").write_text("\n".join(sitemap), encoding="utf-8")
    print("[build] sitemap.xml")


if __name__ == "__main__":
    main()
