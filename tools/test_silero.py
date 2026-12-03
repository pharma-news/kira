#!/usr/bin/env python3
"""Быстрая проверка: грузится ли Silero и сколько времени занимает одна фраза.
Запуск: python tools/test_silero.py"""
import sys, time
from pathlib import Path
try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import generate_audio as G

t0 = time.time()
model, sr = G.load_silero()
print(f"модель загружена за {time.time()-t0:.1f} с, sample_rate={sr}")

for text in ["Неделя, это семь дней. Какой день шёл раньше?", "Сколько будет три плюс четыре?", "пять"]:
    t1 = time.time()
    a = model.apply_tts(text=text, speaker="xenia", sample_rate=sr, put_accent=True, put_yo=True)
    dur = float(a.shape[-1]) / sr
    print(f"  {dur:5.2f} с звука за {time.time()-t1:5.2f} с работы | {text[:60]}")
