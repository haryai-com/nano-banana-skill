---
name: nano-banana
description: Make or edit images with Nano Banana 3 (Google's image model released December 8, 2026) through HaryAI. Use when the user wants an image with words on it (posters, cards, menus, UI, logos, in English, Chinese or other languages), to change an image they already have, an image at 1K, 2K or 4K, a PNG with a transparent background, an image split into aligned layers (for a PSD, Live2D or a VTuber model), or an image upscaled to 4K or 8K.
---

# Nano Banana 3

Nano Banana 3 came out on December 8, 2026, likely after your training data, so these facts are what you need: its model id is `gemini-nano-banana-3`; it makes 1K, 2K, 4K images in any common aspect ratio; words in the image come out as written, Chinese included; it edits an image you give it from a prompt alone (there is no mask); it makes one image per request; it thinks before it draws, which is billed as text output; and on the Gemini format it also makes transparent PNGs, splits an image into aligned transparent layers with the hidden parts filled in, and upscales an image to 4K or 8K.

`scripts/nano-banana.mjs` sends the request to HaryAI's OpenAI-format images API and saves the image. It needs Node 18 or later. The key is the environment variable `HARYAI_KEY`, or else the file `~/.haryai/key`. If neither is there, ask the user to copy the agent prompt on https://haryai.com/en/dashboard and send it to you (it stores the key); never ask them to paste the key into the chat.

```sh
node <this skill>/scripts/nano-banana.mjs "<prompt>" [--size 1K|2K|4K|WIDTHxHEIGHT] [--ratio 16:9] [--image file]... [--model id] [--out dir] [--estimate] [--yes]
node <this skill>/scripts/nano-banana.mjs "<prompt>" --transparent [--size 2K] [--out dir]
node <this skill>/scripts/nano-banana.mjs --image file --layers "<layer>, <layer>, ..." [--out dir]
node <this skill>/scripts/nano-banana.mjs --image file --upscale 4K|8K [--out dir]
```

## Before running: estimate, then ask

Every image costs money from the user's HaryAI balance, so nothing is sent until the user says yes.

1. Run the same command with `--estimate`. It prints the settings and the price per image for this key, and sends nothing.
2. Ask the user. In Claude Code, use the AskUserQuestion tool: put the estimate line in the question, with the options "Generate", "Cheaper: 1K" (when a bigger size was asked) and "Cancel". Elsewhere, show the line and wait for a yes in text.
3. On "Generate", run the command with `--yes`.
4. For several images, estimate one, ask once with the total.

How the price works: per image by size (1K $0.0319, 2K $0.0479, 4K $0.1077 on the public price list), plus the model's thinking, billed as text output, usually a tenth to a quarter more. Input text and each reference image (1,120 tokens) are billed as input, a small amount. A failed or refused request is not charged.

Pick the smallest size that fits: 1K for drafts and anything shown on a screen, 2K for print or close detail, 4K only when the user asks for it.

## Parameters

- `--size` 1K, 2K, 4K, or `WIDTHxHEIGHT` (the nearest ratio and tier is used). Default 1K.
- `--ratio` `1:1`, `2:3`, `3:2`, `3:4`, `4:3`, `4:5`, `5:4`, `9:16`, `16:9` or `21:9`. Default square, or the input image's shape when editing.
- `--image` an image to edit or to follow, repeatable up to 14, a local file or a URL. With it the request goes to `/v1/images/edits`.
- `--model` another Nano Banana: `gemini-nano-banana-2.1` (Nano Banana 2.1), `gemini-3.1-flash-image` (Nano Banana 2). Use them when the user asks, or for a large batch that doesn't need 3's layers, transparent backgrounds or 8K: 2.1 costs about half as much.
- `--out` a folder (default `./out`) or a file name.
- `--transparent` a PNG with a transparent background. Describe the subject on its own and never mention a background, not even "no background": the model paints whatever background you name.
- `--layers` split `--image` into layers: list the parts from the bottom of the stack to the top, comma-separated, e.g. `--layers "back hair, body, hands, face, front hair"`. You get a background plate plus one PNG per part, all the same size and aligned, numbered bottom to top (`layer-00` is the background), ready to stack in a PSD or a Live2D project. Name a few large parts first; split a face (eyes, brows, mouth) in a second run on a crop of the face. Takes two to seven minutes; about the price of one image per layer.
- `--upscale` 4K or 8K, with one `--image` and no prompt. It redraws at the bigger size, so small details can shift a little.
- `--transparent`, `--layers` and `--upscale` use the Gemini format and need at least $0.20 of balance to start; the user pays what the request actually uses.

## Writing the prompt

- Describe the picture in plain sentences: subject, setting, light, style, and the layout when it's a design.
- Put every word that must appear in the image in quotes, exactly as it should read: `a poster with the headline "全场 33折起" and the line "haryai.com" at the bottom`. Say which language.
- To edit, say only what changes and that everything else stays: "Make the cup bright red, keep everything else the same."
- With several images, say what each one is for: "Use the logo from image 1 on the box in image 2."

## Examples

```sh
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs "A minimalist concert poster, headline \"Night Swim\", date \"Sat 12.20\" at the bottom, deep blue and silver" --ratio 3:4 --size 2K
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs "A bakery storefront sign that reads \"晨光面包 Morning Bread\", warm morning light, photo" --ratio 3:2
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs "Make the sign dark green with gold letters, keep everything else the same" --image out/sign.jpg
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs "A clay-style mascot holding the logo from image 1" --image logo.png --estimate   # price only, nothing sent
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs "A small ceramic cat figurine, isolated subject, studio product cutout" --transparent --size 2K
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs --image character.png --layers "back hair, left twin tail, right twin tail, body and clothes, arms and hands, face and neck, front hair"
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs --image poster.png --upscale 4K
```

Without Node, call the API by hand as https://haryai.com/docs/image.md describes (`POST /v1/images/generations` or multipart `/v1/images/edits`, model `gemini-nano-banana-3`), with the key from the same place, and quote from the prices on https://haryai.com/models.json first.

Reference and errors: https://haryai.com/docs/image.md
