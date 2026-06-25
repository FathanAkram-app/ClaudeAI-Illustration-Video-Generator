# Illustration Video Generator

Turn a plain-English description into a rendered motion-graphics MP4.


an LLM writes [Remotion](https://www.remotion.dev/) (React-based video) code, and
Remotion renders it to a real video file. Here that whole loop is automated — you
describe the video, Claude writes the component, and it renders, in one command.

```
"a 5-second neon countdown from 5 to 1"  ─▶  Claude (Opus 4.8)  ─▶  GeneratedVideo.tsx  ─▶  Remotion  ─▶  out/*.mp4
```

## Two ways to power it

The generator can get its code from either:

- **Your Claude Code subscription (default, no API key).** It shells out to the
  `claude` CLI in headless mode. If you can run `claude` in a terminal, this just
  works — nothing to configure.
- **The Anthropic API** (`--backend api`), which bills a separate API key.

## Setup (one time)

1. **Install dependencies** (needs Node 18+, which you have):

   ```powershell
   npm install
   ```

2. **Pick a backend:**

   - **Subscription (default):** make sure Claude Code is logged in — run `claude`
     once interactively if you haven't. No key needed.
   - **API (optional):** copy `.env.example` to `.env` and paste your key from
     https://console.anthropic.com/ :

     ```powershell
     Copy-Item .env.example .env
     notepad .env
     ```

     then add `--backend api` when generating.

## Generate a video

```powershell
npm run generate "a 5-second neon countdown from 5 to 1 with a glow effect"
```

This will:
1. Ask Claude to write a self-contained Remotion component.
2. Save it to `src/GeneratedVideo.tsx` (and a timestamped copy in `generated/`).
3. Render it to `out/<name>.mp4`.

You can also use the batch wrapper:

```powershell
.\generate.bat "a clean logo reveal for a coffee brand called ROAST"
```

### Options

| Flag            | Effect                                                            |
| --------------- | ---------------------------------------------------------------- |
| `--name foo`    | Name the output `out/foo.mp4` and the history file.             |
| `--voiceover`   | Add an AI voiceover (alias `--vo`). See below.                  |
| `--tts kokoro`  | Neural voice via [Kokoro TTS](https://github.com/nazdridoy/kokoro-tts) (default). Needs one-time setup. |
| `--tts sapi`    | Built-in Windows voice (robotic, no setup).                     |
| `--no-render`   | Only write the component (skip rendering). Preview with Studio.  |
| `--backend cli` | Use your Claude Code subscription (default).                     |
| `--backend api` | Use the Anthropic API instead (needs `ANTHROPIC_API_KEY`).      |

You can also set `VIDEOGEN_BACKEND=api` or `VIDEOGEN_MODEL=...` as env vars.

## Voiceover (text-to-speech)

Add `--voiceover` (or `--vo`) and the video gets a narrated voice track:

```powershell
npm run generate --vo "a 6-second intro for a podcast called Night Shift"
```

What happens:
1. Claude also writes a **narration script** and wires an `<Audio>` tag into the
   component.
2. The script is spoken to `public/voiceover.wav`.
3. The video is automatically stretched so it lasts at least as long as the
   narration, and Remotion muxes the audio into the final MP4 (one self-contained
   file — video + voice).

> TTS is **not** part of Claude — neither the API nor your Claude Code
> subscription generates audio — so a voiceover always uses a separate TTS engine.

### Two voice engines

| Engine | Flag | Quality | Setup | Speed |
| ------ | ---- | ------- | ----- | ----- |
| **Kokoro TTS** (default) | `--tts kokoro` | Natural, neural | One-time install (below) | Fast, CPU-friendly |
| **Windows SAPI** | `--tts sapi` | Robotic | None | Instant |

Pick the engine with `--tts`, or set `VIDEOGEN_TTS=sapi` / `VIDEOGEN_TTS=kokoro`.

### Kokoro TTS (neural voice) — one-time setup

[Kokoro TTS](https://github.com/nazdridoy/kokoro-tts) gives natural narration
from a small ONNX model that runs **fully offline on CPU** (no GPU or API key
needed). It lives in an isolated Python virtual environment (`.venv-tts`).

> **Python 3.11 or 3.12 required** — kokoro-tts does not support Python 3.13+.

**1. Create the venv and install the CLI:**

```powershell
py -3.12 -m venv .venv-tts
.\.venv-tts\Scripts\python -m pip install kokoro-tts
```

**2. Download the model files into `tts-models/`** (the CLI loads them from its
working directory; the generator runs it from there):

```powershell
New-Item -ItemType Directory -Force tts-models | Out-Null
curl.exe -L -o tts-models/kokoro-v1.0.onnx https://github.com/nazdridoy/kokoro-tts/releases/download/v1.0.0/kokoro-v1.0.onnx
curl.exe -L -o tts-models/voices-v1.0.bin  https://github.com/nazdridoy/kokoro-tts/releases/download/v1.0.0/voices-v1.0.bin
```

Then just generate as normal — Kokoro is the default:

```powershell
npm run generate --vo "a 30-second horror story about being locked in a mall"
```

Tune the voice with env vars (optional):

```powershell
$env:VIDEOGEN_VOICE    = "af_sarah"   # voice name (default). e.g. af_heart, am_adam, bf_emma, bm_george
$env:VIDEOGEN_VOICE    = "af_sarah:60,am_adam:40"  # or blend two voices
$env:VIDEOGEN_LANGUAGE = "en-us"      # en-us, en-gb, fr-fr, it, ja, zh, ...
$env:VIDEOGEN_SPEED    = "1.0"        # speech speed (0.5 slow .. 2.0 fast)
```

List available voices and languages with the CLI directly:

```powershell
.\.venv-tts\Scripts\kokoro-tts --help-voices
.\.venv-tts\Scripts\kokoro-tts --help-languages
```

### Windows SAPI (built-in, no setup)

Instant and offline, but robotic. Good for quick drafts:

```powershell
npm run generate --vo --tts sapi "a 6-second intro for a podcast called Night Shift"
```

Tweak it with env vars:

```powershell
$env:VIDEOGEN_VOICE = "Microsoft Zira Desktop"   # see voices below
$env:VIDEOGEN_RATE  = "-1"                         # -10 (slow) .. 10 (fast)
```

List installed SAPI voices:

```powershell
Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).GetInstalledVoices() | % { $_.VoiceInfo.Name }
```

Examples:

```powershell
npm run generate --name countdown "a 5s neon countdown 5 to 1"
npm run generate "a vertical reel intro for a fitness channel" --no-render
```

## Preview & tweak in the browser

Open Remotion Studio to scrub the timeline, see the current `GeneratedVideo.tsx`,
and re-render with custom settings:

```powershell
npm run studio
```

## Re-render the current component without calling the API

```powershell
npm run render
```

## How it works

- **`generate.mjs`** holds the system prompt (the "recipe") that constrains Claude
  to output one self-contained Remotion module exporting `videoConfig` and
  `GeneratedVideo`. It asks Claude (via the `claude` CLI by default, or the API
  with `--backend api`) for a JSON object containing the component source, writes
  the result, then shells out to the Remotion renderer.
- **`src/Root.tsx`** registers a single composition that reads its size/duration
  from the generated `videoConfig`. You never edit this.
- **`src/GeneratedVideo.tsx`** is overwritten on every run. The default placeholder
  lets `npm run studio` work before you generate anything.

To change the visual house style, the default resolution, or the model, edit the
`SYSTEM_PROMPT` and the `client.messages.create(...)` call in `generate.mjs`.

## Tips

- If a render fails, run `npm run studio` — the error shows up in the browser with
  a stack trace pointing at the generated code.
- The model is told to keep everything offline and deterministic (no network, no
  random values), so renders are reproducible.
- Generated components only import from `remotion` and `react`.
