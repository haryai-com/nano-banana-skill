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
//   --out <dir|file.png>    default ./out
//   --estimate              print the settings and the estimated price, then stop (nothing is sent)
//   --yes                   skip the price line's 3 second pause
// Prices are read from HaryAI's catalog at run time. Key: HARYAI_KEY, or
// else the file ~/.haryai/key.
// API reference: https://haryai.com/docs/image.md

import { mkdir, readFile, writeFile } from "node:fs/promises";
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
  if (a === "--yes" || a === "--estimate") o[a.slice(2)] = true;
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
if (!prompt) die('Usage: node nano-banana.mjs "<prompt>" [--size 1K|2K|4K] [--ratio 16:9] [--image file] [--model id] [--out dir] [--estimate]');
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
console.log(
  `${m.name}, ${t}${o.ratio ? `, ${o.ratio}` : ""}${o.image.length ? `, editing or following ${o.image.length} image${o.image.length > 1 ? "s" : ""}` : ""}: ` +
    `about $${per} for the image, plus its thinking (billed as text output, usually a tenth to a quarter more)`,
);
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
