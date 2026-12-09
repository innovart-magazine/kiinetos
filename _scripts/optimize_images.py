#!/usr/bin/env python3
"""
optimize_images.py
==================
Convierte las imágenes locales (.png, .jpg, .jpeg) referenciadas en los <img>
del proyecto Kinetos a formato WebP optimizado (máx. 1400px de ancho,
calidad 82, respetando orientación EXIF) y actualiza automáticamente los HTML.

Mantiene intactos los favicons y meta og:image para máxima compatibilidad.

Uso:
    python _scripts/optimize_images.py
"""

from __future__ import annotations

import re
from pathlib import Path
from urllib.parse import unquote

from PIL import Image, ImageOps

MAX_WIDTH = 1400
WEBP_QUALITY = 82
SKIP_FILES = {"favicon-innovart.jpg"}

IMG_SRC_PATTERN = re.compile(
    r"""(<img\b[^>]*?\bsrc=["'])([^"']+\.(?:png|jpe?g))(["'])""",
    re.IGNORECASE,
)


def collect_html_files(project_root: Path) -> list[Path]:
    files = []
    for name in ("index.html", "ediciones.html"):
        p = project_root / name
        if p.is_file():
            files.append(p)
    ed1 = project_root / "edicion1"
    if ed1.is_dir():
        files.extend(sorted(ed1.rglob("*.html")))
    return files


def convert_to_webp(src_path: Path) -> tuple[Path | None, int, int]:
    """Convierte src_path a .webp si resulta más liviano. Retorna (webp_path, old_bytes, new_bytes)."""
    old_size = src_path.stat().st_size
    webp_path = src_path.with_suffix(".webp")

    with Image.open(src_path) as im:
        im = ImageOps.exif_transpose(im)
        if im.width > MAX_WIDTH:
            ratio = MAX_WIDTH / im.width
            new_height = max(1, int(round(im.height * ratio)))
            im = im.resize((MAX_WIDTH, new_height), Image.Resampling.LANCZOS)

        # Preservar canal alfa si existe; si no, convertir a RGB
        if im.mode not in ("RGB", "RGBA"):
            im = im.convert("RGBA" if "transparency" in im.info else "RGB")

        im.save(webp_path, "WEBP", quality=WEBP_QUALITY, method=6)

    new_size = webp_path.stat().st_size
    if new_size >= old_size:
        webp_path.unlink(missing_ok=True)
        return None, old_size, old_size

    return webp_path, old_size, new_size


def main() -> None:
    project_root = Path(__file__).resolve().parent.parent
    html_files = collect_html_files(project_root)

    # 1. Descubrir todas las imágenes locales usadas en <img>
    referenced_images: set[Path] = set()
    for html in html_files:
        text = html.read_text(encoding="utf-8")
        for m in IMG_SRC_PATTERN.finditer(text):
            raw_url = m.group(2).strip()
            if raw_url.startswith(("http://", "https://", "//", "data:")):
                continue
            clean = unquote(raw_url.split("?")[0].split("#")[0])
            img_path = (html.parent / clean).resolve()
            if img_path.is_file() and img_path.name not in SKIP_FILES:
                referenced_images.add(img_path)

    # 2. Convertir a WebP
    converted: dict[Path, Path] = {}
    total_old = 0
    total_new = 0

    print(f"Optimizando {len(referenced_images)} imágenes referenciadas...\n")
    for img_path in sorted(referenced_images):
        webp_path, old_b, new_b = convert_to_webp(img_path)
        total_old += old_b
        total_new += new_b
        rel = img_path.relative_to(project_root)
        if webp_path:
            converted[img_path] = webp_path
            saving = (1 - new_b / old_b) * 100
            print(
                f"✔ {rel}: {old_b/1024:.0f} KB -> {new_b/1024:.0f} KB (-{saving:.1f}%)"
            )
        else:
            print(f"• {rel}: mantenido ({old_b/1024:.0f} KB)")

    # 3. Actualizar referencias en los HTML
    html_updated = 0
    refs_updated = 0
    for html in html_files:
        original = html.read_text(encoding="utf-8")
        file_changes = 0

        def _replace(match: re.Match[str]) -> str:
            nonlocal file_changes
            prefix, raw_url, suffix = match.group(1), match.group(2), match.group(3)
            if raw_url.startswith(("http://", "https://", "//", "data:")):
                return match.group(0)
            clean = unquote(raw_url.split("?")[0].split("#")[0])
            img_path = (html.parent / clean).resolve()
            if img_path in converted:
                new_url = re.sub(r"\.(?:png|jpe?g)$", ".webp", raw_url, flags=re.IGNORECASE)
                file_changes += 1
                return f"{prefix}{new_url}{suffix}"
            return match.group(0)

        updated = IMG_SRC_PATTERN.sub(_replace, original)
        if file_changes:
            html.write_text(updated, encoding="utf-8")
            html_updated += 1
            refs_updated += file_changes

    total_saving = (1 - total_new / total_old) * 100 if total_old else 0
    print("\n" + "=" * 64)
    print(
        f"Imágenes convertidas: {len(converted)}/{len(referenced_images)} | "
        f"HTML actualizados: {html_updated} ({refs_updated} referencias)"
    )
    print(
        f"Peso total: {total_old/1024/1024:.2f} MB -> {total_new/1024/1024:.2f} MB "
        f"(ahorro total: -{total_saving:.1f}%)"
    )


if __name__ == "__main__":
    main()
