#!/usr/bin/env python3
"""Порядок в папке audio/: собираем манифест честно, а лишнее убираем в подпапки.

  audio/*.mp3            -> audio/_orphan/     (файлы не в папке голоса: сайт их не видел)
  audio/<голос>/<старое> -> audio/_stale/<голос>/  (ключ больше не нужен: например, файлы,
                                                     где цифра не была озвучена)

Ничего не удаляется — всё можно вернуть. В конце перезаписывается audio/manifest.js.

Запуск из kira/:  python tools/audio_housekeeping.py            (только перенос + манифест)
                  python tools/audio_housekeeping.py --dry-run  (посмотреть, что переедет)
"""
import argparse
import json
import shutil
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import generate_audio as G

AUDIO = ROOT / "audio"
ORPHAN = AUDIO / "_orphan"
STALE = AUDIO / "_stale"


def expected_keys(name: str) -> set:
    return {G.audio_key(p) for p in G.extract_phrases(name)}


def move_to(src: Path, dst_dir: Path, dry: bool) -> int:
    dst_dir.mkdir(parents=True, exist_ok=True)
    dst = dst_dir / src.name
    if dst.exists():
        dst = dst_dir / (src.stem + "__dup" + src.suffix)
    if not dry:
        shutil.move(str(src), str(dst))
    return 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--name", default="Кира")
    args = ap.parse_args()
    dry = args.dry_run

    keys = expected_keys(args.name)
    print(f"нужных ключей в словаре: {len(keys)}")

    moved_orphan = 0
    for p in sorted(AUDIO.iterdir()):
        if p.is_file() and p.suffix.lower() in (".mp3", ".wav"):
            moved_orphan += move_to(p, ORPHAN, dry)
    print(f"файлов не в папке голоса → {ORPHAN.name}/: {moved_orphan}")

    seen_sp = []
    for sp in (G.ALL_SPEAKERS + ["xenia", "kseniya"]):
        if sp in seen_sp:
            continue
        seen_sp.append(sp)
        sp_dir = AUDIO / sp
        if not sp_dir.is_dir():
            continue
        moved = 0
        for p in sorted(sp_dir.iterdir()):
            if not (p.is_file() and p.suffix.lower() in (".mp3", ".wav")):
                continue
            if p.stem not in keys:
                moved += move_to(p, STALE / sp, dry)
        left = sum(1 for p in sp_dir.iterdir()
                   if p.is_file() and p.suffix.lower() in (".mp3", ".wav"))
        print(f"[{sp}] убрано как устаревшее → {STALE.name}/{sp}/: {moved}; осталось нужных: {left}")

    if dry:
        print("(dry-run: файлы не перемещены)")
        return 0

    manifest = G.build_manifest(G.extract_phrases(args.name))
    G.MANIFEST_JS.write_text(
        "// Автоматически сгенерировано tools/generate_audio.py (Silero TTS)\n"
        "window.AUDIO_MANIFEST = " + json.dumps(manifest, ensure_ascii=False) + ";\n",
        encoding="utf-8",
    )
    summary = ", ".join(f"{s}: {len(f)}" for s, f in manifest["speakers"].items()) or "пока пусто"
    print(f"манифест перезаписан: {G.MANIFEST_JS} ({summary})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
