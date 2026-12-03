#!/usr/bin/env python3
"""Дописывает в tools/task_phrases.txt фразы, которые сайт собирает на лету
(примеры со числами, счёт пар и т. п.) — их нет в исходниках как целых строк.

Запуск из kira/:  python tools/gen_dynamic_phrases.py
Потом:           python tools/generate_audio.py
"""
import re
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "tools" / "task_phrases.txt"

MAXN = 10   # верх числа по самому сложному уровню («сложный»: до 10)


def phrases():
    out = []
    # «Реши пример»: сложение и вычитание в пределах MAXN
    for a in range(0, MAXN + 1):
        for b in range(0, MAXN + 1):
            if a + b <= MAXN:
                out.append(f"Реши пример: {a} плюс {b}. Сколько получится?")
            if a - b >= 0:
                out.append(f"Реши пример: {a} минус {b}. Сколько получится?")
    # игра «Найди пары»: фраза с числом пар
    for n in range(4, 9):
        out.append(f"Игра на память. Открывай карточки и находили одинаковые. Всего пар — {n}.")
    return out


def main():
    existing = []
    if OUT.exists():
        existing = [ln.strip() for ln in OUT.read_text(encoding="utf-8").splitlines()]
    have = set(existing)
    add = [p for p in phrases() if p not in have]
    if not add:
        print("всё уже в списке, добавлять нечего")
        return 0
    with OUT.open("a", encoding="utf-8") as f:
        f.write("\n".join(add) + "\n")
    print(f"добавлено фраз: {len(add)} → {OUT.name}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
