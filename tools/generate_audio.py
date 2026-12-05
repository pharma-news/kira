#!/usr/bin/env python3
"""
Генератор нейросетевой озвучки для проекта «Кира готовится к школе».
По умолчанию использует локальную русскую нейросеть Silero TTS (работает в России без VPN).

Установка (один раз):
    pip install torch silero-tts lameenc
    (или: pip install torch torchaudio omegaconf lameenc)

Запуск из папки проекта kira/:
    python tools/generate_audio.py
    python tools/generate_audio.py --speaker baya
    python tools/generate_audio.py --dry-run
"""

import argparse
import io
import json
import os
import re
import shutil
import subprocess
import sys
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "audio"
MANIFEST_JS = AUDIO_DIR / "manifest.js"

SOURCE_FILES = ["app-core.js", "app-audio.js", "app-ui.js", "app-journey.js", "app-game.js",
                "app-adults.js", "app-extra.js",
                "gen4.js", "gen5.js", "data.js", "data2.js", "data3.js", "data4.js", "data5.js"]
RU_LETTERS = list("абвгдеёжзийклмнопрстуфхцчшщъыьэюя")


def dative_ru(name: str) -> str:
    n = (name or "Кира").strip()
    if n.lower().endswith("ь"):
        return n
    if n.lower().endswith(("а", "я")):
        return n[:-1] + "е"
    return n


def prep_speech_text(t: str) -> str:
    """Точная копия prepSpeechText() из app.js."""
    s = str(t or "")
    s = re.sub(r"[\U0001F300-\U0001FAFF\u2600-\u27BF\uFE0F]", " ", s)
    s = re.sub(r"(\d)\s*\+\s*(\d)", r"\1 плюс \2", s)
    s = re.sub(r"(\d)\s*[−\-]\s*(\d)", r"\1 минус \2", s)
    s = re.sub(r"(\d)\s*[×*]\s*(\d)", r"\1 умножить на \2", s)
    s = re.sub(r"\s*=\s*\?", ", сколько будет?", s)
    s = re.sub(r"\s*=\s*", " равно ", s)
    s = re.sub(r"\s*>\s*", " больше ", s)
    s = re.sub(r"\s*<\s*", " меньше ", s)
    s = re.sub(r"[«»„“]", "", s)
    s = re.sub(r"\s*[—–]\s*", ", ", s)
    # Silero (и много браузерных голосов) молчит на арабских цифрах: «5» в фразе
    # просто выпадает из звука. Числа всегда пишем словами — той же функцией, что и в app.js.
    s = re.sub(r"\d+", lambda m: num_to_ru(m.group()), s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


NUM_WORDS = {
    0: "ноль", 1: "один", 2: "два", 3: "три", 4: "четыре", 5: "пять", 6: "шесть", 7: "семь",
    8: "восемь", 9: "девять", 10: "десять", 11: "одиннадцать", 12: "двенадцать", 13: "тринадцать",
    14: "четырнадцать", 15: "пятнадцать", 16: "шестнадцать", 17: "семнадцать", 18: "восемнадцать",
    19: "девятнадцать", 20: "двадцать", 30: "тридцать", 40: "сорок", 50: "пятьдесят",
    60: "шестьдесят", 70: "семьдесят", 80: "восемьдесят", 90: "девяносто", 100: "сто",
    200: "двести", 300: "триста", 400: "четыреста", 500: "пятьсот", 600: "шестьсот",
    700: "семьсот", 800: "восемьсот", 900: "девятьсот",
}


def num_to_ru(n) -> str:
    """Точная копия numToRu() из app.js (ключи аудио должны совпадать)."""
    try:
        x = abs(int(round(float(n))))
    except (TypeError, ValueError):
        return str(n)
    if x in NUM_WORDS:
        return NUM_WORDS[x]
    if x < 100:
        t, o = (x // 10) * 10, x % 10
        return f"{NUM_WORDS[t]} {NUM_WORDS[o]}"
    if x < 1000:
        h, r = (x // 100) * 100, x % 100
        return (f"{NUM_WORDS[h]} {num_to_ru(r)}").strip()
    return str(x)   # очень большие числа оставляем цифрами: голос прочтёт их сам


def audio_key(text: str) -> str:
    """Точная копия audioKey() из app.js (FNV-1a 32-bit по UTF-16 code units)."""
    s = prep_speech_text(text).lower()
    if not s:
        return ""
    h = 0x811C9DC5
    for ch in s:
        h ^= ord(ch)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"f_{h:08x}_{len(s)}"


def strip_adult_tables(src: str) -> str:
    """Убирает из data*.js таблицы для взрослых (BOOKS, BOOK_MAP, IGR_MAP, PLAN, SKILLS), которые не озвучиваются."""
    for var in ("PLAN", "BOOKS", "BOOK_MAP", "IGR_MAP", "SKILLS"):
        src = re.sub(
            rf"const\s+{var}\s*=\s*\[[\s\S]*?\];",
            "",
            src,
        )
    return src


def extract_phrases(name: str) -> list[str]:
    dat = dative_ru(name)
    phrases = set()

    for ch in RU_LETTERS:
        phrases.add(ch)
    for n in range(0, 21):
        phrases.add(str(n))

    phrases.update([
        f"{dat}, пятёрка! Умница, {name}! Так держать!",
        f"{name} получила четвёрку! Молодец! Ещё чуть-чуть старания, и будет пятёрка.",
        f"Тройка, но {name} большая молодец, что старалась. Давай повторим, и будет пятёрка!",
        "Хватит играть, глазкам нужен отдых. Завтра будет ещё больше пятёрок!",
        f"Звук включён. Учимся дальше, {name}!",
        f"{dat}, пятёрка! Молодец, {name}! Солнышко светит, а мы учимся дальше.",
        "Проведи по букве, потом нажми готово",
        "Неплохо! Давай ещё раз, старательно.",
        "Почти! Попробуй обвести букву ещё разок.",
        "Почти! Попробуй провести дорожку ещё разок.",
        "Почти! Попробуй провести линию ещё разок.",
    ])

    str_pat = re.compile(r"'([^'\\]*(?:\\.[^'\\]*)*)'")
    key_pat = re.compile(r"(?:speak|hint|prompt)\s*:\s*'([^'\\]*(?:\\.[^'\\]*)*)'")
    call_pat = re.compile(r"(?:speak|say)\(\s*(?:'[^']*'\s*,\s*)?'([^'\\]*(?:\\.[^'\\]*)*)'")

    for fname in SOURCE_FILES:
        fpath = ROOT / fname
        if not fpath.exists():
            continue
        src = fpath.read_text(encoding="utf-8")
        if fname.startswith("data"):
            src = strip_adult_tables(src)

        for m in key_pat.finditer(src):
            val = m.group(1).strip()
            if not val.startswith((",", ".")):
                phrases.add(val)
        for m in call_pat.finditer(src):
            val = m.group(1).strip()
            if not val.startswith((",", ".")) and not val.endswith((":", ",")):
                phrases.add(val)

        if fname in ("data.js", "data2.js", "data3.js", "data4.js", "data5.js"):
            for m in str_pat.finditer(src):
                val = m.group(1).strip()
                if (
                    2 <= len(val) <= 120
                    and re.search(r"[а-яА-ЯёЁ]", val)
                    and "<" not in val
                    and ("{" not in val or "{name}" in val)
                    and not val.startswith((",", ".", "http", "data:"))
                    and len(val.split()) <= 14
                ):
                    phrases.add(val)

    for txt_name in ("task_phrases.txt", "extra_phrases.txt"):
        extra = ROOT / "tools" / txt_name
        if extra.exists():
            for line in extra.read_text(encoding="utf-8").splitlines():
                line = line.strip()
                if line and not line.startswith("#"):
                    phrases.add(line)

    cleaned = {}
    for p in phrases:
        p = p.replace("{name}", name).replace("\\n", " ").strip()
        if not p or len(p) > 220 or ("<" in p and ">" in p):
            continue
        speech = prep_speech_text(p)
        if not speech or not re.search(r"[а-яА-ЯёЁ0-9]", speech):
            continue
        k = audio_key(p)
        if k and k not in cleaned:
            cleaned[k] = speech

    return [cleaned[k] for k in sorted(cleaned.keys())]


def load_silero():
    try:
        import torch
    except ImportError:
        print("Ошибка: не установлен PyTorch. Установите командой:")
        print("    pip install torch omegaconf lameenc")
        sys.exit(1)

    torch.set_num_threads(max(1, min(4, os.cpu_count() or 2)))
    device = torch.device("cpu")

    # Сначала пробуем официальный пакет silero-tts, если установлен
    try:
        from silero import silero_tts
        model, _ = silero_tts(language="ru", speaker="v4_ru")
        model.to(device)
        return model, 48000
    except Exception:
        pass

    # Иначе загружаем напрямую через torch.hub (кэшируется локально на ПК)
    print("Загрузка модели Silero v4_ru (один раз, ~50 МБ)...")
    model, _ = torch.hub.load(
        repo_or_dir="snakers4/silero-models",
        model="silero_tts",
        language="ru",
        speaker="v4_ru",
        trust_repo=True,
    )
    model.to(device)
    return model, 48000


def save_pcm_audio(pcm_int16_bytes: bytes, sample_rate: int, base_path: Path, lame_mod, has_ffmpeg: bool) -> str:
    if lame_mod is not None:
        enc = lame_mod.Encoder()
        enc.set_bit_rate(64)
        enc.set_in_sample_rate(sample_rate)
        enc.set_channels(1)
        enc.set_quality(2)
        mp3_bytes = enc.encode(pcm_int16_bytes) + enc.flush()
        out = base_path.with_suffix(".mp3")
        out.write_bytes(mp3_bytes)
        return out.name

    wav_out = base_path.with_suffix(".wav")
    with wave.open(str(wav_out), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_int16_bytes)

    if has_ffmpeg:
        mp3_out = base_path.with_suffix(".mp3")
        res = subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav_out), "-b:a", "64k", str(mp3_out)],
            check=False,
        )
        if res.returncode == 0 and mp3_out.exists():
            wav_out.unlink(missing_ok=True)
            return mp3_out.name

    return wav_out.name


ALL_SPEAKERS = ["aidar", "baya", "kseniya", "xenia", "eugene"]


def find_orphan_audio() -> list[Path]:
    """mp3/wav, которые лежат прямо в audio/, а не в папке голоса — их манифест не видит."""
    if not AUDIO_DIR.exists():
        return []
    return sorted(p for p in AUDIO_DIR.iterdir() if p.is_file() and p.suffix in (".mp3", ".wav"))


def build_manifest(phrases: list[str]) -> dict:
    """Сканирует все подпапки audio/<speaker>/ и собирает общий манифест."""
    speakers_map = {}
    keys_set = {audio_key(t) for t in phrases}
    orphans = find_orphan_audio()
    if orphans:
        print(f"Внимание: в корне audio/ лежит {len(orphans)} файл(ов) не в папке голоса — "
              f"сайт их не видит. Перенесите их в audio/<голос>/ или удалите.")
    if AUDIO_DIR.exists():
        for sp_dir in sorted(AUDIO_DIR.iterdir()):
            if not sp_dir.is_dir():
                continue
            # служебные папки (_orphan, _stale) голосами не являются
            if sp_dir.name.startswith(("_", ".")):
                continue
            sp = sp_dir.name
            files = {}
            for k in sorted(keys_set):
                mp3 = sp_dir / f"{k}.mp3"
                wav = sp_dir / f"{k}.wav"
                if mp3.exists() and mp3.stat().st_size > 0:
                    files[k] = mp3.name
                elif wav.exists() and wav.stat().st_size > 0:
                    files[k] = wav.name
            if files:
                speakers_map[sp] = files
    return {"speakers": speakers_map}


def generate_silero(phrases: list[str], speakers: list[str], dry_run: bool, quiet: bool):
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    model = None
    sr = 48000
    lameenc = None
    has_ffmpeg = False

    for sp in speakers:
        sp_dir = AUDIO_DIR / sp
        sp_dir.mkdir(parents=True, exist_ok=True)
        to_gen = []
        for text in phrases:
            k = audio_key(text)
            mp3 = sp_dir / f"{k}.mp3"
            wav = sp_dir / f"{k}.wav"
            if not ((mp3.exists() and mp3.stat().st_size > 0) or (wav.exists() and wav.stat().st_size > 0)):
                to_gen.append((k, text))

        print(f"[{sp}] Всего фраз: {len(phrases)}, уже готово: {len(phrases) - len(to_gen)}, нужно озвучить: {len(to_gen)}")
        if dry_run or not to_gen:
            continue

        if model is None:
            try:
                import lameenc as _lame
                lameenc = _lame
            except ImportError:
                lameenc = None
            has_ffmpeg = shutil.which("ffmpeg") is not None
            if lameenc is None and not has_ffmpeg:
                print("Совет: установите 'pip install lameenc' для сжатия в MP3 (иначе сохранится в WAV).")
            model, sr = load_silero()

        print(f"Озвучка голосом Silero ({sp})...")
        for idx, (k, text) in enumerate(to_gen, 1):
            try:
                audio_tensor = model.apply_tts(
                    text=text,
                    speaker=sp,
                    sample_rate=sr,
                    put_accent=True,
                    put_yo=True,
                )
                pcm = (audio_tensor.clamp(-1.0, 1.0) * 32767.0).short().cpu().numpy().tobytes()
                fname = save_pcm_audio(pcm, sr, sp_dir / k, lameenc, has_ffmpeg)
                if not quiet:
                    print(f"  [{sp} {idx}/{len(to_gen)}] «{text}» -> audio/{sp}/{fname}")
            except Exception as e:
                print(f"  [{sp}] Пропуск «{text[:40]}»: {e}")

    if not dry_run:
        manifest = build_manifest(phrases)
        MANIFEST_JS.write_text(
            "// Автоматически сгенерировано tools/generate_audio.py (Silero TTS)\n"
            "window.AUDIO_MANIFEST = " + json.dumps(manifest, ensure_ascii=False) + ";\n",
            encoding="utf-8",
        )
        summary = ", ".join(f"{s}: {len(f)}" for s, f in manifest["speakers"].items()) or "пока пусто"
        print(f"Манифест обновлён: {MANIFEST_JS} ({summary})")


def main():
    parser = argparse.ArgumentParser(description="Генератор нейро-озвучки Silero TTS для проекта kira")
    parser.add_argument("--speaker", default="xenia,kseniya",
                        help="Голос(а) Silero через запятую (например: xenia,kseniya или baya) или all")
    parser.add_argument("--name", default="Кира", help="Имя ребёнка для фраз похвалы")
    parser.add_argument("--dry-run", action="store_true", help="Только посчитать фразы без генерации")
    parser.add_argument("--quiet", action="store_true", help="Не печатать каждую фразу в консоль")
    parser.add_argument("--check", action="store_true", dest="check",
                        help="Только проверить покрытие озвучки (каких фраз не хватает) и выйти")
    args = parser.parse_args()

    if args.speaker.strip().lower() == "all":
        speakers = ALL_SPEAKERS
    else:
        speakers = [s.strip() for s in args.speaker.split(",") if s.strip()]
        for s in speakers:
            if s not in ALL_SPEAKERS:
                parser.error(f"Неизвестный голос '{s}'. Доступны: {', '.join(ALL_SPEAKERS)}")

    phrases = extract_phrases(args.name)

    if args.check:
        print(f"Фраз в словаре: {len(phrases)}")
        for sp in speakers:
            sp_dir = AUDIO_DIR / sp
            missing = [p for p in phrases
                       if not ((sp_dir / (audio_key(p) + ".mp3")).exists()
                               or (sp_dir / (audio_key(p) + ".wav")).exists())]
            digits = [p for p in missing if re.search(r"\d", p)]
            print(f"[{sp}] не озвучено: {len(missing)}, из них с цифрами: {len(digits)}")
            for p in missing[:25]:
                print("   НЕТ:", p[:110])
        orphans = find_orphan_audio()
        print(f"файлов не в папке голоса (в корне audio/): {len(orphans)}")
        return

    generate_silero(phrases, speakers, args.dry_run, args.quiet)


if __name__ == "__main__":
    main()
