# RedCard Studio（红卡工坊）

> 把一篇纯文本或 Markdown 长文，**10 秒自动拆分为一套高审美 1080P 图文卡片**。  
> Turn any article or Markdown note into a clean, publication-grade social carousel deck in seconds — **100% client-side, zero cloud uploads, zero build step.**

- **在线体验 / Live Demo**：https://frozenonya.github.io/redcard-studio/
- **开源仓库 / GitHub**：https://github.com/frozenonya/redcard-studio

---

## 核心亮点 / Features

- **智能自动分页（Smart Auto-Pagination）**：基于 HTML5 Canvas 真实像素测算与中文标点避头尾折行算法，长文自动拆分留白均匀的多张卡片，也支持 `---` 手动换页。
- **8 套编辑部级视觉皮肤（8 Editorial Themes）**：
  - 免费版：备忘录手记、极简杂志白、奶油知识卡（永久免费，支持单张 1080P PNG 下载）
  - Pro 买断版：暗黑极客风（带 macOS 代码窗口）、爆款大字报、松烟墨绿志、莫兰迪青灰、复古报刊亭
- **富文本排版元素**：支持 `# 封面大标题`、`## 小节标题`、`**加粗**`、`==荧光笔高亮==`、`> 引用卡片`、有序/无序列表与代码块卡片。
- **多平台黄金画幅**：`3:4` 小红书（1080×1440）、`1:1` 朋友圈（1080×1080）、`9:16` 竖版海报（1080×1920）。
- **零依赖纯前端打包（Zero-Dependency ZIP）**：内置纯 JS PKZIP（CRC-32 + UTF-8）打包器，断网即可在浏览器内一键打包整套无水印高清套图。
- **隐私绝对安全**：零后端、零付费 API、零数据上传，所有渲染与授权校验均在本地设备完成。

---

## 目录结构 / Structure

```text
├── index.html                        # 在线工作台 + 产品介绍页 + Pro 解锁弹窗
├── styles/main.css                   # 编辑部风格 Vanilla CSS 设计系统（响应式）
├── src/
│   ├── config.js                     # 收款链接（面包多 / Gumroad / 爱发电）与可选 Beacon 配置
│   ├── presets.js                    # 8 套主题配色与 3 套高转化示例模板
│   ├── parser.js                     # Markdown-lite 解析器与中文避头尾分词器
│   ├── renderer.js                   # 高清 1080P Canvas 排版渲染引擎
│   ├── zip.js                        # 零依赖纯 JS PKZIP 打包器
│   ├── license.js                    # 纯前端同步 SHA-256 离线激活码校验
│   └── app.js                        # 页面交互与导出控制器
├── tools/keygen.mjs                  # 离线批量生成 RC-PRO-... 激活码 CLI
├── webhook-notifier/                 # Cloudflare Worker 实时成交/流量阈值通知脚本
├── docs/marketing/                   # 面包多/Gumroad 商品文案 & 三大平台冷启动推广稿
└── .github/workflows/deploy-pages.yml # GitHub Pages 零成本自动部署工作流
```

---

## 本地运行与测试 / Local Development & Tests

```bash
# 启动任意静态服务器预览
python3 -m http.server 4173

# 运行自动化验证测试（激活码校验、ZIP 完整性、Webhook 通知）
node tests/verify-all.mjs

# 批量生成面包多自动发卡激活码（请确保 private/ 已在 .gitignore 中）
node tools/keygen.mjs --count 200 --out private/pro_keys_batch_01.txt
```

---

## 零成本上线部署 / Zero-Cost Deployment

1. **前端页面**：推送到 GitHub 仓库并在 `Settings → Pages → Build and deployment → Source` 选择 **GitHub Actions**，仓库内置的 [deploy-pages.yml](.github/workflows/deploy-pages.yml) 会自动仅打包 `index.html`、`styles/`、`src/` 部署上线（绝不会打包 `private/`、`tools/` 或 `webhook-notifier/`）。
2. **收益与流量实时通知**：参考 [webhook-notifier/README.md](webhook-notifier/README.md)，3 分钟部署至 **Cloudflare Workers Free Tier**，支持企业微信 / 飞书机器人 / Server酱 / 邮件实时推送。
3. **变现与冷启动**：参考 [docs/marketing/mianbaoduo-gumroad-listing.md](docs/marketing/mianbaoduo-gumroad-listing.md) 与 [docs/marketing/cold-start-posts.md](docs/marketing/cold-start-posts.md)。

---

## License

MIT / Commercial indie distribution template.
