#!/usr/bin/env node
// @ts-check
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TARGET_FILE = path.join(__dirname, "src", "GeneratedVideo.tsx");
const HISTORY_DIR = path.join(__dirname, "generated");
const OUT_DIR = path.join(__dirname, "out");
const PUBLIC_DIR = path.join(__dirname, "public");
const VOICE_FILE = path.join(PUBLIC_DIR, "voiceover.wav");
const VENV_DIR = path.join(__dirname, ".venv-tts");
// Kokoro TTS loads these two files from its working directory; we keep them in
// tts-models/ and run the CLI from there (input/output paths stay absolute).
const TTS_MODELS_DIR = path.join(__dirname, "tts-models");
const KOKORO_MODEL = path.join(TTS_MODELS_DIR, "kokoro-v1.0.onnx");
const KOKORO_VOICES = path.join(TTS_MODELS_DIR, "voices-v1.0.bin");

// ---------------------------------------------------------------------------
// Backend: how we turn a description into code.
//   "cli" (default) -> uses the `claude` CLI = your Claude Code subscription,
//                       NO API key needed.
//   "api"           -> uses the Anthropic API (needs ANTHROPIC_API_KEY).
// Override with `--backend api` or env VIDEOGEN_BACKEND=api.
// Model override (both backends) with env VIDEOGEN_MODEL.
// ---------------------------------------------------------------------------

// The system prompt — this is what turns a plain-English description into a
// self-contained Remotion component. Edit it to change the house style.
const SYSTEM_PROMPT = `You are an expert motion-graphics engineer who writes Remotion (React-based
video) components. Given a plain-English description of a video, you output ONE
self-contained TypeScript/React module.

HARD CONTRACT — the module MUST export exactly these two named exports and nothing else at top level besides imports:

  export const videoConfig = {
    durationInFrames: <integer>,
    fps: <integer, usually 30>,
    width: <integer, usually 1920>,
    height: <integer, usually 1080>,
  };

  export const GeneratedVideo: React.FC = () => { ...return JSX... };

RULES:
- Import ONLY from "remotion" and "react". No other packages, no external URLs,
  no <Img>/<Audio>/<Video> with remote files, no fonts loaded from the network,
  no fetch, no Node APIs. Everything must render offline and deterministically.
- Drive ALL animation from useCurrentFrame() and useVideoConfig(). Use
  interpolate(), spring(), Sequence, AbsoluteFill, and Easing from "remotion".
  Never use setTimeout, requestAnimationFrame, Date.now(), Math.random(), or
  any non-deterministic value — the same frame must always look identical.
- Always pass { extrapolateLeft: "clamp", extrapolateRight: "clamp" } to
  interpolate() unless an unbounded value is intentional.
- Style with inline style objects only. Build illustrations from CSS/SVG shapes
  (divs, gradients, borderRadius, box-shadow, inline <svg> with paths, circles,
  rects). Make it visually polished: cohesive palette, good spacing, depth.
- Choose durationInFrames from the description (default 5 seconds = 150 frames
  at 30fps). Default to 1920x1080 unless the description implies otherwise
  (e.g. "vertical"/"reel"/"tiktok" => 1080x1920, "square" => 1080x1080).
- The code must compile under TypeScript strict mode and run with no runtime
  errors. Do not reference any identifier you did not define or import.`;

// Extra rules + output contract appended when a voiceover track is requested.
const VOICEOVER_RULES = `

VOICEOVER:
- A spoken voiceover track will be generated and saved to the project's public/
  folder as "voiceover.wav". The component MUST play it: import { Audio, staticFile }
  from "remotion" and render exactly one <Audio src={staticFile("voiceover.wav")} />.
- Also return a "narration" field: the exact words to be spoken, as plain text
  (no markdown, no SSML, no stage directions, no quotes around it). Pace the
  on-screen content to the narration at roughly 2.5 words per second, and size
  durationInFrames to fit the whole script.`;

function buildSystemPrompt(voiceover) {
  const keys = voiceover
    ? `durationInFrames (integer), fps (integer), width (integer), height (integer),
  narration (string: the voiceover script), code (string: the full .tsx source).`
    : `durationInFrames (integer), fps (integer), width (integer), height (integer),
  code (string: the full .tsx source described above).`;
  return (
    SYSTEM_PROMPT +
    (voiceover ? VOICEOVER_RULES : "") +
    `\n\nOUTPUT FORMAT: Respond with a single raw JSON object and NOTHING else — no
prose, no explanation, no markdown code fences. The object must have exactly
these keys:\n  ${keys}`
  );
}

function parseArgs(argv) {
  const args = {
    render: true,
    name: "video",
    prompt: "",
    backend: process.env.VIDEOGEN_BACKEND || "cli",
    voiceover: false,
    tts: (process.env.VIDEOGEN_TTS || "kokoro").toLowerCase(),
  };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--no-render") args.render = false;
    else if (a === "--voiceover" || a === "--vo") args.voiceover = true;
    else if (a === "--name") args.name = argv[++i] ?? args.name;
    else if (a === "--backend") args.backend = argv[++i] ?? args.backend;
    else if (a === "--tts") args.tts = (argv[++i] ?? args.tts).toLowerCase();
    else rest.push(a);
  }
  args.prompt = rest.join(" ").trim();
  return args;
}

function slugify(s) {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "video"
  );
}

/** Pull a JSON object out of arbitrary model text (handles stray fences/prose). */
function extractJsonObject(text) {
  let t = text.trim();
  // Strip a leading ```json / ``` fence and trailing ``` if present.
  t = t.replace(/^```[a-zA-Z]*\n?/, "").replace(/\n?```$/, "").trim();
  try {
    return JSON.parse(t);
  } catch {
    // Fall back to the first balanced {...} span.
    const start = t.indexOf("{");
    const end = t.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(t.slice(start, end + 1));
    }
    throw new Error("Model output was not valid JSON:\n" + text);
  }
}

/** Synthesize narration to a WAV file using the built-in Windows SAPI voice
 *  (offline, free, no API key). `VIDEOGEN_VOICE` / `VIDEOGEN_RATE` env vars
 *  optionally pick a voice name and speed (-10..10). */
function synthesizeVoiceWindows(text, outPath) {
  if (process.platform !== "win32") {
    throw new Error(
      "Built-in voiceover currently supports Windows (SAPI) only.\n" +
        "On macOS/Linux, install a TTS tool (e.g. `edge-tts`) and adapt synthesizeVoice().",
    );
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const txtFile = path.join(__dirname, `.videogen-narration-${Date.now()}.txt`);
  const ps1File = path.join(__dirname, `.videogen-tts-${Date.now()}.ps1`);
  fs.writeFileSync(txtFile, text, "utf8");

  const rate = process.env.VIDEOGEN_RATE || "0";
  const voiceLine = process.env.VIDEOGEN_VOICE
    ? `try { $synth.SelectVoice('${process.env.VIDEOGEN_VOICE.replace(/'/g, "''")}') } catch {}`
    : "";
  const script = [
    "Add-Type -AssemblyName System.Speech",
    `$text = Get-Content -Raw -LiteralPath '${txtFile.replace(/'/g, "''")}'`,
    "$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer",
    `$synth.Rate = ${parseInt(rate, 10) || 0}`,
    voiceLine,
    `$synth.SetOutputToWaveFile('${outPath.replace(/'/g, "''")}')`,
    "$synth.Speak($text)",
    "$synth.Dispose()",
  ].join("\n");
  fs.writeFileSync(ps1File, script, "utf8");

  try {
    const res = spawnSync(
      "powershell.exe",
      ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", ps1File],
      { encoding: "utf8" },
    );
    if (res.error) throw res.error;
    if (res.status !== 0) {
      throw new Error(`SAPI synthesis failed (exit ${res.status}).\n${res.stderr || ""}`);
    }
  } finally {
    for (const f of [txtFile, ps1File]) {
      try {
        fs.unlinkSync(f);
      } catch {}
    }
  }
}

/** Path to the kokoro-tts CLI installed inside the .venv-tts virtual env. */
function kokoroExe() {
  const win = path.join(VENV_DIR, "Scripts", "kokoro-tts.exe");
  const nix = path.join(VENV_DIR, "bin", "kokoro-tts");
  if (fs.existsSync(win)) return win;
  if (fs.existsSync(nix)) return nix;
  return null;
}

/** Synthesize narration to a WAV file using Kokoro TTS
 *  (https://github.com/nazdridoy/kokoro-tts) — a fast, natural, fully offline
 *  ONNX voice. Env: VIDEOGEN_VOICE (voice name, default "af_sarah"; supports a
 *  blend like "af_sarah:60,am_adam:40"), VIDEOGEN_LANGUAGE (default "en-us"),
 *  VIDEOGEN_SPEED (default "1.0"). */
function synthesizeVoiceKokoro(text, outPath) {
  const exe = kokoroExe();
  if (!exe) {
    throw new Error(
      "Kokoro TTS environment (.venv-tts) not found. Set it up once " +
        "(kokoro-tts needs Python 3.11 or 3.12):\n" +
        "  py -3.12 -m venv .venv-tts\n" +
        "  .venv-tts\\Scripts\\python -m pip install kokoro-tts\n\n" +
        "Then download the model files into tts-models/ (see README).\n\n" +
        "Or use the built-in (lower-quality, no-setup) Windows voice with: --tts sapi",
    );
  }
  if (!fs.existsSync(KOKORO_MODEL) || !fs.existsSync(KOKORO_VOICES)) {
    throw new Error(
      "Kokoro model files are missing. Download both into tts-models/:\n" +
        "  kokoro-v1.0.onnx  and  voices-v1.0.bin\n" +
        "from https://github.com/nazdridoy/kokoro-tts/releases/tag/v1.0.0\n" +
        "(see README for the exact commands), then re-run.",
    );
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  // kokoro-tts won't always overwrite an existing target cleanly — start fresh.
  try {
    fs.unlinkSync(outPath);
  } catch {}

  const txtFile = path.join(__dirname, `.videogen-narration-${Date.now()}.txt`);
  fs.writeFileSync(txtFile, text, "utf8");

  const voice = process.env.VIDEOGEN_VOICE || "af_sarah";
  const lang = process.env.VIDEOGEN_LANGUAGE || "en-us";
  const speed = process.env.VIDEOGEN_SPEED || "1.0";
  const cmdArgs = [
    txtFile,
    outPath,
    "--voice",
    voice,
    "--lang",
    lang,
    "--speed",
    speed,
    "--format",
    "wav",
  ];

  try {
    // The CLI loads kokoro-v1.0.onnx / voices-v1.0.bin from its working dir, so
    // run it from tts-models/. No shell, args array -> no quoting/DEP0190
    // concerns. Inherit stdout/stderr so progress is visible.
    const res = spawnSync(exe, cmdArgs, {
      cwd: TTS_MODELS_DIR,
      // Force UTF-8 so the CLI's progress spinner (braille glyphs) doesn't crash
      // its thread on Windows' default cp1252 console encoding.
      env: { ...process.env, PYTHONIOENCODING: "utf-8" },
      stdio: ["ignore", "inherit", "inherit"],
    });
    if (res.error) throw res.error;
    if (res.status !== 0) {
      throw new Error(
        `Kokoro TTS synthesis failed (exit ${res.status}). Try --tts sapi to fall ` +
          "back to the built-in Windows voice.",
      );
    }
    if (!fs.existsSync(outPath)) {
      throw new Error("Kokoro TTS reported success but produced no output file.");
    }
  } finally {
    try {
      fs.unlinkSync(txtFile);
    } catch {}
  }
}

/** Compute a WAV file's duration in seconds from its header (no external tools). */
function wavDurationSeconds(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error("Not a RIFF/WAVE file: " + filePath);
  }
  let offset = 12;
  let byteRate = 0;
  let dataSize = 0;
  let sampleRate = 0;
  let channels = 0;
  let bitsPerSample = 0;
  while (offset + 8 <= buf.length) {
    const id = buf.toString("ascii", offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    if (id === "fmt ") {
      channels = buf.readUInt16LE(offset + 10);
      sampleRate = buf.readUInt32LE(offset + 12);
      byteRate = buf.readUInt32LE(offset + 16);
      bitsPerSample = buf.readUInt16LE(offset + 22);
    } else if (id === "data") {
      dataSize = size;
    }
    offset += 8 + size + (size % 2); // chunks are word-aligned
  }
  if (byteRate > 0 && dataSize > 0) return dataSize / byteRate;
  if (sampleRate && channels && bitsPerSample && dataSize) {
    return dataSize / ((sampleRate * channels * bitsPerSample) / 8);
  }
  throw new Error("Could not determine WAV duration");
}

/** Replace the durationInFrames value inside the generated videoConfig. */
function overrideDurationInFrames(code, frames) {
  return code.replace(/durationInFrames:\s*\d+/, `durationInFrames: ${frames}`);
}

/** Backend A: Claude Code CLI (uses your subscription; no API key). */
function generateViaCli(systemPrompt, userPrompt) {
  // Write the system prompt to a temp file (avoids command-line length/quoting
  // limits). Kept inside the project dir so the path has no spaces.
  const tmp = path.join(__dirname, `.videogen-system-${Date.now()}.txt`);
  fs.writeFileSync(tmp, systemPrompt, "utf8");
  try {
    const claudeCmd = process.platform === "win32" ? "claude.cmd" : "claude";
    // Build a single shell command string (avoids Node's DEP0190 warning that
    // fires when an args array is combined with shell:true). The system prompt
    // and the user prompt are passed via file + stdin, so nothing here needs
    // user-controlled quoting beyond the (space-free) temp path.
    let cmd = `${claudeCmd} -p --system-prompt-file "${tmp}" --output-format json`;
    if (process.env.VIDEOGEN_MODEL) {
      cmd += ` --model "${process.env.VIDEOGEN_MODEL}"`;
    }
    const res = spawnSync(cmd, {
      input: userPrompt, // the description goes in via stdin (no quoting needed)
      encoding: "utf8",
      shell: true,
      maxBuffer: 64 * 1024 * 1024,
    });
    if (res.error) throw res.error;
    if (res.status !== 0) {
      throw new Error(
        `claude CLI exited with code ${res.status}.\n${res.stderr || ""}\n` +
          "Is Claude Code logged in? Try running `claude` once interactively.",
      );
    }
    const env = JSON.parse(res.stdout);
    if (env.is_error || env.subtype !== "success") {
      throw new Error("claude CLI returned an error result:\n" + res.stdout);
    }
    return extractJsonObject(env.result);
  } finally {
    try {
      fs.unlinkSync(tmp);
    } catch {}
  }
}

/** Backend B: Anthropic API (needs ANTHROPIC_API_KEY). */
async function generateViaApi(systemPrompt, userPrompt, voiceover) {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error(
      "Backend 'api' needs ANTHROPIC_API_KEY. Set it in .env, or use the default\n" +
        "CLI backend (your Claude Code subscription) by omitting --backend.",
    );
  }
  const properties = {
    durationInFrames: { type: "integer" },
    fps: { type: "integer" },
    width: { type: "integer" },
    height: { type: "integer" },
    code: { type: "string" },
  };
  const required = ["durationInFrames", "fps", "width", "height", "code"];
  if (voiceover) {
    properties.narration = { type: "string" };
    required.push("narration");
  }
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic();
  const response = await client.messages.create({
    model: process.env.VIDEOGEN_MODEL || "claude-opus-4-8",
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    system: systemPrompt,
    output_config: {
      format: {
        type: "json_schema",
        schema: {
          type: "object",
          properties,
          required,
          additionalProperties: false,
        },
      },
    },
    messages: [{ role: "user", content: userPrompt }],
  });
  if (response.stop_reason === "refusal") {
    throw new Error("Claude declined this request: " + JSON.stringify(response.stop_details ?? {}));
  }
  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("No text content returned from the API.");
  }
  return extractJsonObject(textBlock.text);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (!args.prompt) {
    console.error(
      'Usage: npm run generate "a 5-second neon countdown from 5 to 1"\n\n' +
        "Flags:\n" +
        "  --name foo       name the output out/foo.mp4\n" +
        "  --voiceover      add an AI voiceover (alias --vo)\n" +
        "  --tts kokoro     neural voice via Kokoro TTS (default)\n" +
        "  --tts sapi       built-in Windows voice (robotic, no setup)\n" +
        "  --no-render      only write the .tsx (skip rendering)\n" +
        "  --backend cli    use your Claude Code subscription (default)\n" +
        "  --backend api    use the Anthropic API (needs ANTHROPIC_API_KEY)\n",
    );
    process.exit(1);
  }

  console.log(
    `\n🎬  Generating a Remotion component (backend: ${args.backend}` +
      `${args.voiceover ? `, +voiceover via ${args.tts}` : ""}) for:\n   "${args.prompt}"\n`,
  );

  const systemPrompt = buildSystemPrompt(args.voiceover);

  let result;
  try {
    result =
      args.backend === "api"
        ? await generateViaApi(systemPrompt, args.prompt, args.voiceover)
        : generateViaCli(systemPrompt, args.prompt);
  } catch (e) {
    console.error("Generation failed:\n", e instanceof Error ? e.message : e);
    process.exit(1);
  }

  let code = String(result.code || "").trim();
  code = code.replace(/^```[a-zA-Z]*\n?/, "").replace(/\n?```$/, "").trim();

  if (!code.includes("export const videoConfig") || !code.includes("GeneratedVideo")) {
    console.error(
      "Generated code does not satisfy the export contract. Aborting.\n\n" + code,
    );
    process.exit(1);
  }

  // Voiceover: synthesize the narration, then stretch the video to fit it.
  if (args.voiceover) {
    const narration = String(result.narration || "").trim();
    if (!narration) {
      console.error("Voiceover requested but no narration was returned. Aborting.");
      process.exit(1);
    }
    console.log(`🗣️   Narration: "${narration}"`);
    const useSapi = args.tts === "sapi";
    console.log(
      `🎙️   Synthesizing voiceover with ${useSapi ? "the built-in Windows voice (SAPI)" : "Kokoro TTS"}...`,
    );
    try {
      if (useSapi) synthesizeVoiceWindows(narration, VOICE_FILE);
      else synthesizeVoiceKokoro(narration, VOICE_FILE);
      const seconds = wavDurationSeconds(VOICE_FILE);
      const fps = result.fps || 30;
      const audioFrames = Math.ceil(seconds * fps) + Math.round(fps * 0.5); // +0.5s tail
      const finalFrames = Math.max(result.durationInFrames || 0, audioFrames);
      code = overrideDurationInFrames(code, finalFrames);
      result.durationInFrames = finalFrames;
      console.log(
        `🔊  Voiceover: ${seconds.toFixed(1)}s → public/voiceover.wav ` +
          `(video stretched to ${finalFrames} frames)`,
      );
      if (!code.includes("staticFile")) {
        console.warn(
          "⚠️   Generated code didn't reference staticFile('voiceover.wav'); the\n" +
            "    audio may not play. Preview with `npm run studio` to check.",
        );
      }
    } catch (e) {
      console.error("Voiceover failed:\n", e instanceof Error ? e.message : e);
      process.exit(1);
    }
  }

  fs.mkdirSync(HISTORY_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(TARGET_FILE, code + "\n", "utf8");

  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const baseName = args.name === "video" ? args.prompt : args.name;
  const slug = `${stamp}-${slugify(baseName)}`;
  fs.writeFileSync(path.join(HISTORY_DIR, `${slug}.tsx`), code + "\n", "utf8");

  console.log(
    `✅  Wrote src/GeneratedVideo.tsx  ` +
      `(${result.width}x${result.height}, ${result.durationInFrames} frames @ ${result.fps}fps)`,
  );
  console.log(`   History copy: generated/${slug}.tsx`);

  if (!args.render) {
    console.log("\nSkipping render (--no-render). Preview it with: npm run studio\n");
    return;
  }

  const outFile = path.join("out", `${slugify(baseName)}.mp4`);
  console.log(`\n🎞️   Rendering to ${outFile} ...\n`);

  const npx = process.platform === "win32" ? "npx.cmd" : "npx";
  const render = spawnSync(
    `${npx} remotion render GeneratedVideo "${outFile}"`,
    { stdio: "inherit", cwd: __dirname, shell: true },
  );

  if (render.status !== 0) {
    console.error(
      "\nRender failed. Debug the generated component visually with:\n   npm run studio\n",
    );
    process.exit(render.status ?? 1);
  }

  console.log(`\n🎉  Done! Your video is at ${outFile}\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
