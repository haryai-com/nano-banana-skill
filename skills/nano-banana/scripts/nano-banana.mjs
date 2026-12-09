#!/usr/bin/env node
// Make or edit an image with Nano Banana 3 (or another Nano Banana) through
// HaryAI's OpenAI-format images API, and save it. Node 18 or later, no
// dependencies.
//
//   node nano-banana.mjs "<prompt>" [options]
//
// Options:
//   --model <id>            default gemini-nano-banana-3 (any Nano Banana id HaryAI sells)
//   --size <1K|2K|4K|WIDTHxHEIGHT>   default 1K; WIDTHxHEIGHT picks the nearest ratio and tier
//   --ratio <1:1|2:3|3:2|3:4|4:3|4:5|5:4|9:16|16:9|21:9>   aspect ratio (default 1:1, or the input image's shape when editing)
//   --image <file|URL>      an image to edit or to follow, repeatable (up to 14); sends the request to /v1/images/edits
//   --transparent           a PNG with a transparent background (Gemini format)
//   --layers "<a, b, c>"    split --image into these layers, named bottom to top, one aligned PNG each (Gemini format)
//   --upscale <4K|8K>       upscale --image (Gemini format; no prompt needed)
//   --out <dir|file.png>    default ./out
//   --estimate              print the settings and the estimated price, then stop (nothing is sent)
//   --yes                   skip the price line's 3 second pause
// Prices are read from HaryAI's catalog at run time. Key: HARYAI_KEY, or
// else the file ~/.haryai/key.
// API reference: https://haryai.com/docs/image.md

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { request as httpsRequest } from "node:https";
import { request as httpRequest } from "node:http";
import { homedir } from "node:os";
import { basename, dirname, extname, join } from "node:path";

const BASE = (process.env.HARYAI_BASE_URL || "https://api.haryai.com").replace(/\/+$/, "");
// Desktop apps don't read shell profiles, so the key may also be in a file.
const key = process.env.HARYAI_KEY || (await readFile(join(homedir(), ".haryai", "key"), "utf8").catch(() => "")).trim();
if (!key) {
  console.error("No HaryAI key: HARYAI_KEY is not set and ~/.haryai/key doesn't exist. Ask the user to copy the agent prompt on https://haryai.com/en/dashboard and send it to you; it stores the key. Don't ask them to paste the key into the chat.");
  process.exit(1);
}

const o = { model: "gemini-nano-banana-3", size: "1K", out: "out", image: [] };
const words = [];
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--yes" || a === "--estimate" || a === "--transparent") o[a.slice(2)] = true;
  else if (a === "--image") o.image.push(argv[++i]);
  else if (a.startsWith("--")) o[a.slice(2)] = argv[++i];
  else words.push(a);
}
const prompt = words.join(" ");
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
const die = (msg) => {
  console.error(msg);
  process.exit(1);
};
const native = o.transparent || o.layers || o.upscale;
if ((o.layers || o.upscale) && !o.image.length) die("--layers and --upscale need --image.");
if (o.upscale && !["4K", "8K"].includes(String(o.upscale).toUpperCase())) die("--upscale takes 4K or 8K.");
if (!prompt && !o.layers && !o.upscale) die('Usage: node nano-banana.mjs "<prompt>" [--size 1K|2K|4K] [--ratio 16:9] [--image file] [--model id] [--out dir] [--estimate]');
if (o.image.length > 14) die("At most 14 images.");

// The model's card: this key's own prices from /v1/models, else the public catalog.
async function card(id) {
  const mine = await fetch(`${BASE}/v1/models`, { headers: { Authorization: `Bearer ${key}` } }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const own = (mine?.data || []).find((m) => m.id === id && m.price);
  if (own) return own;
  for (let i = 0; i < 3; i++) {
    const cat = await fetch("https://haryai.com/models.json").then((r) => r.json()).catch(() => null);
    if (cat) return (cat.models || []).find((m) => m.id === id) || null;
    await sleep(2);
  }
  return null;
}

// The size tier a request lands on: a tier, or the longer side of WIDTHxHEIGHT.
function tier(size) {
  const t = String(size).toUpperCase();
  if (["1K", "2K", "4K"].includes(t)) return t;
  const d = /^(\d+)x(\d+)$/i.exec(size);
  if (!d) die("--size takes 1K, 2K, 4K or WIDTHxHEIGHT.");
  const long = Math.max(Number(d[1]), Number(d[2]));
  return long <= 1024 ? "1K" : long <= 2048 ? "2K" : "4K";
}

const m = await card(o.model);
if (!m) die(`${o.model} isn't in HaryAI's catalog (https://haryai.com/models.json). Nano Banana ids start with gemini-.`);
if (m.kind !== "image" || m.dialect !== "aspect") die(`${o.model} isn't a Nano Banana model; this skill calls Nano Banana only.`);
const t = tier(o.size);
const per = m.price?.perImage?.[t];
if (!per) die(`${m.name} sizes: ${(m.sizes || []).join(", ")}.`);
if (o.layers) {
  const n = String(o.layers).split(",").filter((x) => x.trim()).length + 1;
  console.log(`${m.name}, split into ${n} layers (a background plate and ${n - 1} named ones): about $${(per * n).toFixed(3)} plus its thinking. Takes two to seven minutes.`);
} else if (o.upscale) {
  const up = String(o.upscale).toUpperCase();
  // An 8K image is three times a 4K one's image tokens (11,340 against 3,780).
  const per4k = m.price?.perImage?.["4K"] || per;
  console.log(`${m.name}, upscale to ${up}: about $${(up === "8K" ? per4k * 3 : per4k).toFixed(3)} (no thinking). Takes one to four minutes.`);
} else {
  console.log(
    `${m.name}, ${t}${o.ratio ? `, ${o.ratio}` : ""}${o.transparent ? ", transparent background" : ""}${o.image.length ? `, editing or following ${o.image.length} image${o.image.length > 1 ? "s" : ""}` : ""}: ` +
      `about $${per} for the image, plus its thinking (billed as text output, usually a tenth to a quarter more)`,
  );
}
if (native) console.log("Needs at least $0.20 of balance to start; you pay what it actually uses.");
if (o.estimate) process.exit(0);
if (!o.yes) await sleep(3);

const MIME = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
async function blob(src) {
  if (/^https?:/.test(src)) {
    const r = await fetch(src);
    if (!r.ok) die(`Can't download ${src} (${r.status}).`);
    return { blob: new Blob([await r.arrayBuffer()], { type: r.headers.get("content-type") || "image/png" }), name: basename(new URL(src).pathname) || "image.png" };
  }
  return { blob: new Blob([await readFile(src)], { type: MIME[extname(src).toLowerCase()] || "image/png" }), name: basename(src) };
}

// Gemini format: transparency, layers and upscaling. No client timeout (a
// split takes minutes, longer than fetch waits), and the images come back as
// links (X-HaryAI-Response-Format: url) that are downloaded one by one.
function post(url, headers, body) {
  // A connection of its own (agent: false) with no timeout: the shared
  // agent's idle handling dropped a minute-long split before its reply came.
  // The ticker keeps the process alive and tells the caller it is working.
  const started = Date.now();
  const tick = setInterval(() => console.error(`still working (${Math.round((Date.now() - started) / 1000)} s)`), 30000);
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = (u.protocol === "http:" ? httpRequest : httpsRequest)(u, { method: "POST", agent: false, headers: { ...headers, "Content-Length": Buffer.byteLength(body) } }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve({ status: res.statusCode, text: Buffer.concat(chunks).toString("utf8") }));
      res.on("error", reject);
    });
    req.setTimeout(0);
    req.on("error", reject);
    req.end(body);
  }).finally(() => clearInterval(tick));
}
const extOf = (mime) => (/jpe?g/.test(mime) ? ".jpg" : /webp/.test(mime) ? ".webp" : /svg/.test(mime) ? ".svg" : ".png");
if (native) {
  const parts = [];
  for (const f of o.image) {
    const b = await blob(f);
    parts.push({ inlineData: { mimeType: b.blob.type, data: Buffer.from(await b.blob.arrayBuffer()).toString("base64") } });
  }
  const config = { responseModalities: ["IMAGE"] };
  if (o.upscale) config.imageConfig = { task: "UPSCALE", imageSize: String(o.upscale).toUpperCase() };
  else {
    config.imageConfig = { ...(o.transparent ? { background: "TRANSPARENT" } : {}), ...(o.ratio ? { aspectRatio: o.ratio } : {}), ...(o.image.length ? {} : { imageSize: t }) };
    let text = prompt;
    if (o.layers) {
      const names = String(o.layers).split(",").map((x) => x.trim()).filter(Boolean);
      text = `Decompose this image into layers. Return a background plate with the areas behind everything filled in, then these foreground layers on transparent backgrounds, from bottom to top: ${names.join("; ")}. Every layer keeps exactly the same canvas size, position and scale as the original image so that stacking them rebuilds the picture, and the parts hidden behind other parts are filled in so each layer is complete.${prompt ? " " + prompt : ""}`;
    }
    parts.push({ text });
  }
  const r = await post(`${BASE}/v1beta/models/${o.model}:generateContent`, { "x-goog-api-key": key, "X-HaryAI-Response-Format": "url", "Content-Type": "application/json" }, JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: config }));
  let reply = {};
  try { reply = JSON.parse(r.text); } catch {}
  const got = (reply.candidates?.[0]?.content?.parts || []).filter((p) => p.fileData || p.inlineData);
  if (r.status !== 200 || !got.length) die(`Failed (${r.status}): ${JSON.stringify(reply.error || reply.promptFeedback || reply).slice(0, 500)}. A failed or refused request is not charged.`);
  const dir = /\.(png|jpe?g|webp)$/i.test(o.out) ? dirname(o.out) : o.out;
  await mkdir(dir, { recursive: true });
  const stamp = Date.now();
  for (let i = 0; i < got.length; i++) {
    const p = got[i];
    let bytes, mime;
    if (p.fileData) {
      const d = await fetch(p.fileData.fileUri);
      if (!d.ok) die(`Can't download ${p.fileData.fileUri} (${d.status}); the link lasts a day.`);
      bytes = Buffer.from(await d.arrayBuffer());
      mime = p.fileData.mimeType;
    } else {
      bytes = Buffer.from(p.inlineData.data, "base64");
      mime = p.inlineData.mimeType;
    }
    const name = o.layers ? `layer-${String(i).padStart(2, "0")}` : o.upscale ? `upscaled-${String(o.upscale).toUpperCase()}` : "nano-banana";
    const file = join(dir, `${name}-${stamp}${got.length > 1 && !o.layers ? `-${i}` : ""}${extOf(mime)}`);
    await writeFile(file, bytes);
    console.log(`saved ${file}`);
  }
  process.exit(0);
}

let res;
const size = /x/i.test(o.size) ? o.size : undefined;
if (o.image.length) {
  const form = new FormData();
  form.append("model", o.model);
  form.append("prompt", prompt);
  form.append("response_format", "b64_json");
  if (size) form.append("size", size);
  else form.append("image_size", t);
  if (o.ratio) form.append("aspect_ratio", o.ratio);
  for (const f of o.image) {
    const b = await blob(f);
    form.append("image", b.blob, b.name);
  }
  res = await fetch(`${BASE}/v1/images/edits`, { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: form });
} else {
  const body = { model: o.model, prompt, response_format: "b64_json", ...(size ? { size } : { image_size: t }), ...(o.ratio ? { aspect_ratio: o.ratio } : {}) };
  res = await fetch(`${BASE}/v1/images/generations`, { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
}
const out = await res.json().catch(() => ({}));
const b64 = out.data?.[0]?.b64_json;
// A failed or refused request is not charged.
if (!res.ok || !b64) die(`Failed (${res.status}): ${JSON.stringify(out.error || out).slice(0, 500)}. A refusal means the prompt or image was blocked by moderation; change it and try again.`);

const bytes = Buffer.from(b64, "base64");
const ext = bytes[0] === 0xff && bytes[1] === 0xd8 ? ".jpg" : bytes[0] === 0x52 && bytes[1] === 0x49 ? ".webp" : ".png";
// --out is a folder, or a file name; the extension follows what came back.
const file = /\.(png|jpe?g|webp)$/i.test(o.out) ? o.out.replace(/\.(png|jpe?g|webp)$/i, ext) : join(o.out, `nano-banana-${Date.now()}${ext}`);
await mkdir(dirname(file), { recursive: true });
await writeFile(file, bytes);
console.log(`saved ${file}`);
