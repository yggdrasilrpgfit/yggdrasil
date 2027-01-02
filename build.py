#!/usr/bin/env python3
"""Junta os arquivos de src/ em um jogo único. Uso: python3 build.py"""
import pathlib
root = pathlib.Path(__file__).parent
read = lambda f: (root / "src" / f).read_text(encoding="utf-8")
sprites = sorted(p.stem for p in (root / "sprites").glob("*.webp"))
js = f"const SPRITE_FILES = {sprites};\n" + "\n".join(read(f) for f in ["rules.js", "data.js", "combat.js", "i18n.js", "art.js", 'map.js', 'quests.js', 'party.js', 'bosses.js', 'sprites.js', 'raid.js', 'audio.js', 'survival.js', 'v09.js', 'bag.js', "app.js"])
page = (f'<title>Yggdrasil RPG</title>\n<style>\n{read("style.css")}</style>\n'
        f'<main id="app"></main>\n<script>\n(() => {{\n"use strict";\n{js}\n}})();\n</script>\n')
(root / "docs").mkdir(exist_ok=True)
(root / "docs" / "index.html").write_text(
    '<!doctype html>\n<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n'
    '<link rel="manifest" href="./manifest.webmanifest"><link rel="icon" type="image/png" href="./yggdrasil_icon_192.png"><link rel="apple-touch-icon" href="./yggdrasil_icon_192.png">\n'
    + page + "</body></html>\n", encoding="utf-8")
print("OK: docs/index.html")

import shutil
for d in ("audio", "guide", "sprites"):  # apaga cópias antigas antes de copiar
    shutil.rmtree(root / "docs" / d, ignore_errors=True)
shutil.copytree(root / "audio", root / "docs" / "audio", dirs_exist_ok=True)
shutil.copytree(root / "guide", root / "docs" / "guide", dirs_exist_ok=True)
shutil.copytree(root / "sprites", root / "docs" / "sprites", dirs_exist_ok=True)
