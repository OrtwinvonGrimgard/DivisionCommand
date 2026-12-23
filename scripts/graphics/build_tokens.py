#!/usr/bin/env python3
"""t389: Spielfeld-Marken der Niemandsland-/Status-Token aus den Motiven art-v2/dc_tok_*.jpg.
Dreieck = Boden, Kreis = Luft/Status; derselbe Rahmen wie die Bibliotheks-Vorderseite (KartenEditor render_token).
Aufruf von der Repo-Wurzel: python3 scripts/graphics/build_tokens.py"""
import json, subprocess, sys
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parents[2]
CARDS = ROOT / 'Division_Command/web/assets/cards'
HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(ROOT / 'KartenEditor/tools')]
import alpha40, render as R

def main():
    data = json.loads(subprocess.check_output(['node', str(HERE / 'export_catalog.js')], cwd=ROOT))
    for c in data['cards']:
        art = CARDS / 'art-v2' / (c['id'] + '.jpg')
        if c['typ'] != 'Token' or not art.is_file():
            continue
        dest = CARDS / c['image']
        tmp = dest.with_suffix('.tmp.png')
        R.render_token(c, str(tmp), metal=alpha40.metal_of(c), art=art)
        im = Image.open(tmp).convert('RGBA')
        im.thumbnail((512, 512), Image.Resampling.LANCZOS)
        im.save(dest, 'PNG', optimize=True)
        tmp.unlink()
        print(c['id'], dest.name, im.size, dest.stat().st_size)

if __name__ == '__main__':
    main()
