#!/usr/bin/env python3
"""Готовит общий набор фраз и считает ключи по-питоновски.
Потом node tools/parity_audio_keys.js считает те же ключи по-джс-овски,
а сравнивание показывает, не разъехались ли ключи озвучки.

Запуск:
    python tools/parity_audio_keys.py
    node   tools/parity_audio_keys.js
    python tools/parity_audio_keys.py --compare
"""
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import generate_audio as G

PHR = ROOT / "tools" / "_parity_phrases.txt"
PY = ROOT / "tools" / "_parity_py.txt"
JS = ROOT / "tools" / "_parity_js.txt"

TRICKY = [
    "Посчитай, сколько предметов: 7",
    "5 это 2 и сколько?",
    "Сколько будет 3 + 4?",
    "Какое число стоит между 4 и 6?",
    "5 > 3?",
    "7 = 3 + 4?",
    "Неделя — это 7 дней. Какой день шёл раньше?",
    "Найди цифру 8",
    "У треугольника 3 угла, а у круга 0",
    "🍎 🍎 🍎 Сколько яблок?",
    "Кире, пятёрка! Умница, Кира! Так держать!",
    "Пройди по стрелкам: вверх, вправо, вниз — на какой картинке оказались?",
    "Число 100 — это сколько?",
    "Запоминай порядок: 3, 1, 5, 2. Запомнила? Сейчас я всё спрячу!",
    "0", "1", "12", "20", "А", "Ш",
]


def build() -> list[str]:
    phrases = list(G.extract_phrases("Кира"))
    digits = [p for p in phrases if any(ch.isdigit() for ch in p)]
    others = [p for p in phrases if not any(ch.isdigit() for ch in p)]
    sample = TRICKY + digits + others[:: max(1, len(others) // 700)]
    seen, out = set(), []
    for p in sample:
        if p not in seen:
            seen.add(p)
            out.append(p)
    return out


def main():
    if "--compare" in sys.argv:
        a = PY.read_text(encoding="utf-8").splitlines()
        b = JS.read_text(encoding="utf-8").splitlines()
        if len(a) != len(b):
            print(f"РАЗНОЕ число строк: python {len(a)}, js {len(b)}")
            return 1
        bad = [(i, x, y) for i, (x, y) in enumerate(zip(a, b)) if x != y]
        if not bad:
            print(f"OK: {len(a)} фраз дают одинаковые ключи и текст в Python и в app.js")
            return 0
        print(f"РАСХОЖДЕНИЙ: {len(bad)}")
        for i, x, y in bad[:15]:
            print(f"  #{i}\n    py: {x}\n    js: {y}")
        return 1

    phrases = build()
    PHR.write_text("\n".join(phrases) + "\n", encoding="utf-8")
    rows = []
    for p in phrases:
        rows.append(G.audio_key(p) + "\t" + G.prep_speech_text(p))
    PY.write_text("\n".join(rows) + "\n", encoding="utf-8")
    print(f"фраз подготовлено: {len(phrases)} → {PHR.name}, {PY.name}")


if __name__ == "__main__":
    sys.exit(main())
