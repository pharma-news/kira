#!/usr/bin/env python3
"""Диагностика: почему у нейросети (Silero) «пропадают цифры и слова».

Считает размер готовых mp3 для букв и цифр (64 кбит/с => можно оценить длительность),
показывает, сколько фраз с цифрами вообще озвучено, и находит подозрительно короткие файлы.

Запуск:  python tools/diag_audio_numbers.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))

import generate_audio as G  # reuse prep_speech_text / audio_key / extract_phrases

AUDIO = ROOT / "audio"
MANIFEST = AUDIO / "manifest.js"


def load_manifest() -> dict:
    txt = MANIFEST.read_text(encoding="utf-8")
    txt = txt[txt.index("{"): txt.rindex("}") + 1]
    return json.loads(txt)


def size_for(speaker: str, key: str) -> int:
    for ext in (".mp3", ".wav"):
        p = AUDIO / speaker / (key + ext)
        if p.exists():
            return p.stat().st_size
    return -1


def ms_from_bytes(n: int) -> float:
    # 64 кбит/с CBR
    return n * 8 / 64000 * 1000 if n > 0 else 0.0


def main():
    man = load_manifest()
    speakers = list(man.get("speakers", {}).keys())
    print("Голоса в манифесте:", speakers)

    sp = "xenia" if "xenia" in speakers else speakers[0]
    keys_of_sp = man["speakers"][sp]

    print("\n=== 1. Одиночные буквы и цифры: длительность готового звука ===")
    letters = list("абвгдеёжзийклмнопрстуфхцчшщъыьэюя")
    digits = [str(i) for i in range(0, 21)]
    lsz, dsz = [], []
    for ch in letters:
        k = G.audio_key(ch)
        s = size_for(sp, k)
        if s > 0:
            lsz.append(s)
    for d in digits:
        k = G.audio_key(d)
        s = size_for(sp, k)
        dsz.append((d, k, s))
    print(f"букв озвучено: {len(lsz)} из {len(letters)}, средний размер {sum(lsz)//max(1,len(lsz))} байт "
          f"(~{ms_from_bytes(sum(lsz)//max(1,len(lsz))):.0f} мс)")
    print("цифры:")
    for d, k, s in dsz:
        print(f"   {d:>2} -> {k:<18} {'НЕТ ФАЙЛА' if s < 0 else f'{s} байт (~{ms_from_bytes(s):.0f} мс)'}")

    print("\n=== 2. Фразы с цифрами внутри: озвучены ли они вообще ===")
    phrases = G.extract_phrases("Кира")
    with_digits = [p for p in phrases if re.search(r"\d", p)]
    have = [p for p in with_digits if G.audio_key(p) in keys_of_sp]
    missing = [p for p in with_digits if G.audio_key(p) not in keys_of_sp]
    print(f"всего фраз в словаре: {len(phrases)}, из них с цифрами: {len(with_digits)}")
    print(f"  есть mp3: {len(have)}, нет mp3 (озвучка падает на запасной голос): {len(missing)}")
    for p in missing[:15]:
        print("   НЕТ:", p[:110])

    print("\n=== 3. Подозрительно короткие файлы (Silero что-то «съела») ===")
    rows = []
    for p in phrases:
        k = G.audio_key(p)
        s = size_for(sp, k)
        if s <= 0:
            continue
        words = len(re.findall(r"[А-Яа-яЁё0-9]+", p))
        per_word = s / max(1, words)
        rows.append((per_word, words, len(p), p))
    rows.sort()
    for per_word, words, ln, p in rows[:15]:
        print(f"   {per_word:6.0f} байт/слово | слов {words:>2} | {p[:100]}")

    print("\n=== 4. Как prep_speech_text превращает типичные детские фразы ===")
    samples = [
        "Посчитай, сколько предметов: 7",
        "5 это 2 и сколько?",
        "Сколько будет 3 + 4?",
        "Какое число стоит между 4 и 6?",
        "5 > 3?",
        "Неделя — это 7 дней. Какой день шёл раньше?",
        "Найди цифру 8",
        "У треугольника 3 угла, а у круга 0",
    ]
    for s in samples:
        print(f"   {s!r}\n      -> {G.prep_speech_text(s)!r}")


if __name__ == "__main__":
    main()
