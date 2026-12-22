# LexiDepth · 4,000 词英语深度记忆

基于 **Vite + React + Tailwind CSS** 的极简静态英语词汇深度记忆网站，配套 **Gemini 2.5 Flash 免费 API 批量生成脚本** 与 **GitHub Actions 每小时全自动挂机工作流**。

## 目录结构

```text
├── wordlist.txt                      # 4,000 词高频英语词表（Oxford 5000 + 3000 精选）
├── public/data/
│   ├── index.json                    # 轻量索引（id/word/phonetic/summary/unit），首屏秒开 & 全局搜索
│   └── units/
│       ├── unit-01.json              # 按需异步加载的分片词条（每 50 词 1 个 Unit）
│       └── ... unit-80.json
├── scripts/
│   ├── generate_vocab.py             # Gemini 2.5 Flash 省额度批量生成 & 断点续传脚本
│   └── generated_cache.json          # 已生成词条持久化缓存，绝不重复生成
└── .github/workflows/
    └── generate.yml                  # 每小时自动挂机生成 100 词并自动提交回仓库
```

## 本地开发与预览

```bash
npm install
npm run dev
```

## 手动运行免费 API 批量生成

脚本仅依赖 Python 3.12 标准库，无需安装第三方包：

```bash
export GEMINI_API_KEY="你的_Gemini_API_Key"
python3 scripts/generate_vocab.py --limit 100
```

仅根据现有缓存重新构建分片数据（不消耗 API）：

```bash
python3 scripts/generate_vocab.py --rebuild-only
```

## 开启 GitHub Actions 自动挂机

1. 将本仓库推送到 GitHub。
2. 在仓库 **Settings → Secrets and variables → Actions** 中新增 Secret：`GEMINI_API_KEY`。
3. 在 **Actions** 页面启用 `Auto Generate Vocabulary Data` 工作流（每小时自动跑一次 `--limit 100`，也可手动点击 **Run workflow** 立即触发）。
4. 当 `wordlist.txt` 中的 4,000 词全部生成完毕后，工作流会自动检测无变更并跳过提交。
