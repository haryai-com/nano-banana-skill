# Claude Code 和 Codex 用的 Nano Banana 3 skill

[English](README.md)

装上这个 skill，Claude Code 或 Codex 就能用 Google 在 2026 年 12 月 8 日发布的图片模型 Nano Banana 3 出图和改图，通过 [HaryAI](https://haryai.com/zh/nano-banana-3?utm_source=github&utm_medium=readme&utm_campaign=nano-banana-skill) 调用，价格是 Google 官方价 95 折。用大白话说想要什么图，agent 会自己写提示词、先报价、再调用 Nano Banana 3 API，把图片存下来。不用开 Google Cloud 账号。HaryAI 是超创、AI 导演和独立开发者的模型超市，视频、图片和对话模型都比官方价便宜。

Nano Banana 3 比你的 agent 训练时见过的模型都新，所以这个 skill 会把它需要知道的事告诉它：模型名是 `gemini-nano-banana-3`，支持 1K、2K、4K 三种尺寸，图里的字写什么就出什么（中文也一样），怎么只用一句提示词改图，以及怎么计费。

## 安装

Claude Code：

```sh
git clone https://github.com/haryai-com/nano-banana-skill /tmp/nano-banana-skill
cp -r /tmp/nano-banana-skill/skills/nano-banana ~/.claude/skills/
```

Codex：同样的做法，放进 `~/.codex/skills/`。

Gemini CLI（安装时会让你填 key）或 Antigravity：

```sh
gemini extensions install https://github.com/haryai-com/nano-banana-skill
agy plugin install https://github.com/haryai-com/nano-banana-skill
```

其他能加载 skill 的 Agent（Cursor、OpenCode、Hermes Agent、OpenClaw 等）：把 `skills/nano-banana` 复制到它读取 skill 的目录，很多都读 `~/.agents/skills/`。

然后把 key 交给它，key 在 [HaryAI 账户页](https://haryai.com/zh/dashboard?utm_source=github&utm_medium=readme&utm_campaign=nano-banana-skill) 复制。桌面应用不读 shell 配置文件里的 `export`，所以要把 key 存在 Agent 自己保存配置的地方，名字叫 `HARYAI_KEY`（Codex 是 `~/.codex/config.toml` 的 `[shell_environment_policy.set]`，Claude Code 是 `~/.claude/settings.json` 的 `env`），或者把 key 单独存成一个文本文件 `~/.haryai/key`（Windows 上是 `%USERPROFILE%\.haryai\key`，文件名后面不要带 `.txt`）。

需要 Node 18 或更新版本，没有别的依赖。

还想做视频，或者想让 Agent 每次挑最便宜的模型？Claude Code 和 Codex 可以装 [HaryAI 插件](https://github.com/haryai-com/plugins)，两样都能做；这个 skill 只管 Nano Banana。

## 使用

直接跟 agent 说，比如："给我们的发布夜做一张 2K 海报，标题写「Night Swim」，深蓝配银色。" 它发请求前会先告诉你尺寸和价格，等你确认了才发（在 Claude Code 里是一张确认卡），做好的图存在 `./out`。

脚本也可以单独用：

```sh
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs "一张极简风的演出海报，标题写「夜泳」，底部写日期「12.20 周六」，深蓝配银色" --ratio 3:4 --size 2K
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs "面包店门头，招牌上写着「晨光面包 Morning Bread」，清晨的暖光，照片风格" --ratio 3:2
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs "把招牌改成墨绿底金字，其他地方保持不变" --image out/sign.jpg
node ~/.claude/skills/nano-banana/scripts/nano-banana.mjs "一个黏土风格的吉祥物，手里举着图片 1 的 logo" --image logo.png --estimate   # 只估价，不发请求
```

## 费用

按张从 HaryAI 余额扣费，价格是 Google 官方价 95 折：1K $0.0319，2K $0.0479，4K $0.1077（Google 官方价 1K $0.0336，2K $0.0504，4K $0.1134）。Nano Banana 3 出图前会先思考，思考部分按文字输出计费，一般会多出一成到两成半。请求失败或者被拒绝不扣费。在 Claude Code 里用这个 skill，Claude 照常用你自己的订阅，只有图片从 HaryAI 扣费。全部价格见 [Nano Banana 3 API](https://haryai.com/zh/nano-banana-3?utm_source=github&utm_medium=readme&utm_campaign=nano-banana-skill)。

## 相关

- [nano-banana-api](https://github.com/haryai-com/nano-banana-api)：用 curl、Python 和 Node 调用 Nano Banana API
- [happywan-skill](https://github.com/haryai-com/happywan-skill) 和 [seedance-skill](https://github.com/haryai-com/seedance-skill)：做视频的同款 skill
- [comfyui-haryai](https://github.com/haryai-com/comfyui-haryai)：在 ComfyUI 里用 Nano Banana、Seedream 和视频模型
- [plugins](https://github.com/haryai-com/plugins)：Claude Code 和 Codex 用的 HaryAI 插件，视频、图片和对话模型都能用
- 接口文档：[docs/image.md](https://haryai.com/docs/image.md)

MIT 许可。价格截至 2026-12-18。
