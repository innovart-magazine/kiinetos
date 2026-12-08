#!/usr/bin/env python3
"""
fix_edicion1_paths.py
=====================
Recorre todos los archivos .html dentro de `edicion1/` y actualiza de forma
segura e idempotente las rutas relativas hacia los recursos globales de la raíz
(`css/`, `js/`, `img/` e `index.html`), agregando el nivel extra (`../`)
necesario tras encapsular la 1ra Edición dentro de `edicion1/`.

No altera rutas externas (http/https) ni rutas internas de `edicion1/`
(`../img-cap/`, `../section/`, `../entrevista/`, `../capacitaciones/`, `../visitas/`).

Uso:
    python _scripts/fix_edicion1_paths.py           # Aplica los cambios
    python _scripts/fix_edicion1_paths.py --dry-run # Simula sin modificar archivos
"""

from __future__ import annotations

import argparse
import re
from pathlib import Path

# Rutas globales que permanecen en la raíz del proyecto
ROOT_ASSETS_PATTERN = re.compile(
    r"""(?P<prefix>\b(?:href|src)\s*=\s*["'])(?P<dots>(?:\.\./)+)(?P<target>(?:css/|js/|img/|index\.html)[^"']*)(?P<suffix>["'])""",
    re.IGNORECASE,
)

# También cubre posibles url('../img/...') en estilos embebidos dentro de HTML
CSS_URL_PATTERN = re.compile(
    r"""(?P<prefix>url\(\s*["']?)(?P<dots>(?:\.\./)+)(?P<target>(?:css/|js/|img/)[^"')]+)(?P<suffix>["']?\s*\))""",
    re.IGNORECASE,
)


def compute_root_prefix(html_file: Path, project_root: Path) -> str:
    """Calcula el prefijo exacto de `../` desde `html_file` hasta `project_root`."""
    rel_parent = html_file.parent.relative_to(project_root)
    depth = len(rel_parent.parts)
    return "../" * depth


def rewrite_content(content: str, expected_prefix: str) -> tuple[str, list[tuple[str, str]]]:
    """Reescribe rutas relativas globales al prefijo exacto de la raíz."""
    changes: list[tuple[str, str]] = []

    def _replace(match: re.Match[str]) -> str:
        current_dots = match.group("dots")
        target = match.group("target")
        if current_dots == expected_prefix:
            return match.group(0)
        old_path = f"{current_dots}{target}"
        new_path = f"{expected_prefix}{target}"
        changes.append((old_path, new_path))
        return f"{match.group('prefix')}{new_path}{match.group('suffix')}"

    updated = ROOT_ASSETS_PATTERN.sub(_replace, content)
    updated = CSS_URL_PATTERN.sub(_replace, updated)
    return updated, changes


def process_edicion1(project_root: Path, dry_run: bool = False) -> None:
    edicion1_dir = project_root / "edicion1"
    if not edicion1_dir.is_dir():
        raise FileNotFoundError(f"No se encontró la carpeta: {edicion1_dir}")

    html_files = sorted(edicion1_dir.rglob("*.html"))
    total_files_modified = 0
    total_paths_updated = 0

    mode_label = "[DRY-RUN] " if dry_run else ""
    print(f"{mode_label}Analizando {len(html_files)} archivos HTML en {edicion1_dir}...\n")

    for html_file in html_files:
        expected_prefix = compute_root_prefix(html_file, project_root)
        original_content = html_file.read_text(encoding="utf-8")
        updated_content, changes = rewrite_content(original_content, expected_prefix)

        rel_file = html_file.relative_to(project_root)
        if changes:
            total_files_modified += 1
            total_paths_updated += len(changes)
            if not dry_run:
                html_file.write_text(updated_content, encoding="utf-8")
            print(f"✔ {rel_file} ({len(changes)} rutas actualizadas)")
            for old_p, new_p in changes:
                print(f"    {old_p}  ->  {new_p}")
        else:
            print(f"• {rel_file} (sin cambios necesarios)")

    print("\n" + "=" * 60)
    print(
        f"{mode_label}Resumen: {total_files_modified}/{len(html_files)} archivos "
        f"modificados, {total_paths_updated} rutas globales actualizadas."
    )


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Actualiza las rutas globales (css/, js/, img/, index.html) dentro de edicion1/."
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Muestra los cambios que se harían sin sobrescribir archivos.",
    )
    args = parser.parse_args()

    # El script vive en <raíz>/_scripts/fix_edicion1_paths.py
    project_root = Path(__file__).resolve().parent.parent
    process_edicion1(project_root, dry_run=args.dry_run)


if __name__ == "__main__":
    main()
