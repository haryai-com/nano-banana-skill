# Nano Banana 3 skill for Claude Code and Codex

[中文](README.zh-CN.md)

A skill that lets Claude Code or Codex make and edit images with Nano Banana 3, Google's image model released December 8, 2026, at 50% off Google's official price through [HaryAI](https://haryai.com/en/nano-banana-3?utm_source=github&utm_medium=readme&utm_campaign=nano-banana-skill). Ask for an image in plain words; the agent writes the prompt, quotes the price, calls the Nano Banana 3 API and saves the file. No Google Cloud account needed. HaryAI is the model store for builders, AI filmmakers and dreamers, with video, image and chat models below their official prices.

Nano Banana 3 is newer than the models your agent was trained on, so the skill tells it what it needs: the model id `gemini-nano-banana-3`, the sizes (1K, 2K, 4K), that words in the image come out as written (Chinese too), how to edit an image from a prompt and how the price works.

## Install

Claude Code:

```sh
git clone https://github.com/haryai-com/nano-banana-skill /tmp/nano-banana-skill
cp -r /tmp/nano-banana-skill/skills/nano-banana ~/.claude/skills/
```

Codex: the same, into `~/.codex/skills/`.

Gemini CLI (asks for your key on install) or Antigravity:

```sh
gemini extensions install https://github.com/haryai-com/nano-banana-skill
agy plugin install https://github.com/haryai-com/nano-banana-skill
```

Other agents that load skills (Cursor, OpenCode, Hermes Agent, OpenClaw and others): copy `skills/nano-banana` into the folder they read skills from; many read `~/.agents/skills/`.

Then give it your key, from your [HaryAI account page](https://haryai.com/en/dashboard?utm_source=github&utm_medium=readme&utm_campaign=nano-banana-skill). Desktop apps don't read `export` lines in your shell profile, so keep it where your agent keeps its settings, as `HARYAI_KEY` (Codex: `[shell_environment_policy.set]` in `~/.codex/config.toml`; Claude Code: `env` in `~/.claude/settings.json`), or save the key alone in a text file at `~/.haryai/key` (on Windows `%USERPROFILE%\.haryai\key`, with no `.txt` at the end).

Node 18 or later. No other dependencies.

Want video too, or the cheapest model picked for each job? The [HaryAI plugin](https://github.com/haryai-com/plugins) for Claude Code and Codex does both; this skill is the Nano Banana one.

## Use

Ask the agent, for example: "Make a 2K poster for our launch night, headline \"Night Swim\", deep blue and silver." It shows the size and price and waits for your yes before sending (a confirmation card in Claude Code), then saves the image to `./out`.

The script also works on its own:

```sh
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs "A minimalist concert poster, headline \"Night Swim\", date \"Sat 12.20\" at the bottom" --ratio 3:4 --size 2K
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs "A bakery storefront sign that reads \"晨光面包 Morning Bread\", warm morning light, photo" --ratio 3:2
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs "Make the sign dark green with gold letters, keep everything else the same" --image out/sign.jpg
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs "A clay-style mascot holding the logo from image 1" --image logo.png --estimate   # price only, nothing sent
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs "A small ceramic cat figurine, isolated subject, studio product cutout" --transparent --size 2K
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs --image character.png --layers "back hair, left twin tail, right twin tail, body and clothes, arms and hands, face and neck, front hair"
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs --image poster.png --upscale 4K
```

## Cost

Paid from your HaryAI balance per image, at 50% off Google's price: 1K $0.0168, 2K $0.0252, 4K $0.0567 (Google's price 1K $0.0336, 2K $0.0504, 4K $0.1134). Nano Banana 3 thinks before it draws, and that thinking is billed as text output, usually a tenth to a quarter on top. A failed or refused request is not charged. Using the skill in Claude Code still runs on your own Claude plan; only the image is paid from HaryAI. All prices: [Nano Banana 3 API](https://haryai.com/en/nano-banana-3?utm_source=github&utm_medium=readme&utm_campaign=nano-banana-skill).

## Related

- [nano-banana-api](https://github.com/haryai-com/nano-banana-api): the Nano Banana API with curl, Python and Node
- [happywan-skill](https://github.com/haryai-com/happywan-skill) and [seedance-skill](https://github.com/haryai-com/seedance-skill): the same for video
- [comfyui-haryai](https://github.com/haryai-com/comfyui-haryai): Nano Banana, Seedream and video models in ComfyUI
- [plugins](https://github.com/haryai-com/plugins): the HaryAI plugin for Claude Code and Codex, every video, image and chat model
- API reference: [docs/image.md](https://haryai.com/docs/image.md)

MIT. Prices as of 2026-12-11.
