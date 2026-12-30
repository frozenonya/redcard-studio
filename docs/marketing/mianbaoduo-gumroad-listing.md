# 面包多 & Gumroad 商品上架与定价方案

> 提示：200 枚首发合法激活码已为你生成在本地 `private/pro_keys_batch_01.txt`（已配置 `.gitignore` 防止泄露到公开仓库）。需补充更多激活码时运行：
> `node tools/keygen.mjs --count 500 --out private/pro_keys_batch_02.txt`

---

## 一、面包多（mbd.pub）商品页文案（国内主力变现渠道）

- **商品标题**：`RedCard Studio 红卡工坊 Pro 终身激活码（小红书/公众号爆款图文卡片自动分页工具）`
- **推荐定价策略**：
  - 首发早鸟价：**`¥19.9`**（限量前 100 名，快速跑出评价与复购口碑）
  - 常规正式价：**`¥39.9`**（后续每新增 2 套爆款主题可阶梯涨价）
- **交付模式**：选择 **「自动发卡 / 虚拟卡密」** → 粘贴 `private/pro_keys_batch_01.txt` 中的 200 行激活码（每行 1 枚，售出一单自动秒发，0 人工客服）。
- **商品封面建议**：直接用 RedCard Studio 自身导出的 3 张 3:4 对比图（备忘录风 / 暗黑极客风 / 爆款大字报）拼接成封面图。

### 商品详情页正文（可直接复制粘贴）

```markdown
还在设计软件里一页一页复制粘贴排小红书文字图吗？
用 **RedCard Studio 红卡工坊**，粘贴纯文本或 Markdown，10 秒自动拆分成一整套 1080P 高清爆款图文卡片。

### 买断一次 Pro 终身版，立即解锁：
1. **彻底去除水印**：去掉导出图片右下角的 `Made with RedCard Studio` 角标。
2. **解锁全部 8 套编辑部级皮肤**：含暗黑极客风（带 macOS 代码窗口）、爆款大字报、松烟墨绿志、莫兰迪青灰、复古报刊亭等 5 套 Pro 专属主题。
3. **一键打包下载整套套图（.ZIP）**：再也不用一张一张点保存，10 张图 1 秒打包。
4. **自定义个人 IP 专属页脚**：支持在每张卡片底部显示你的头像首字母圆标、昵称与引流标语，增强粉丝记忆点。
5. **100% 本地隐私安全**：纯浏览器本地渲染，文案零上传服务器，断网也能正常出图。
6. **一次买断，永久免费更新**：拒绝按月订阅刺客，后续新增主题永久免费使用。

### 激活方式（10 秒完成）：
1. 付款后本页面自动发放 1 枚专属激活码（格式：`RC-PRO-XXXX-XXXX-XXXX`）。
2. 打开 RedCard Studio 在线工作台，点击右上角「解锁 Pro 买断版」。
3. 粘贴激活码并点击「立即激活」即可永久解锁！

> 温馨提示：激活码支持离线校验且永不过期，请妥善保存本订单页激活码，换电脑或清缓存后可随时重新激活。虚拟商品自动发卡后不支持无理由退款，请先使用免费版预览全部 8 套皮肤效果满意后再购买。
```

### 支付回调（Webhook）绑定：
部署完 `webhook-notifier` 后，在面包多后台填入：
`https://<你的Worker域名>/webhook/mianbaoduo?token=<你的WEBHOOK_SECRET>`

---

## 二、Gumroad 商品页文案（海外美元被动收入渠道）

- **Product Name**: `RedCard Studio Pro — Lifetime License (Markdown to Social Carousel Cards)`
- **Price**: `$9` (One-time payment; launch special vs `$19`)
- **Delivery**: Upload a license batch to Gumroad's built-in license keys / plain key list (or generate a dedicated batch via `node tools/keygen.mjs --count 200 --out private/gumroad_keys_batch_01.txt`).

### Listing Copy

```markdown
Turn any article, thread, or Markdown note into a clean, scroll-stopping carousel set in 10 seconds — 100% locally in your browser.

### What's included in the Pro Lifetime License
- **No Watermark**: Remove the subtle `Made with RedCard Studio` badge from every card.
- **All 8 Editorial Themes**: Unlock Obsidian Code (macOS window code blocks), Crimson Poster, Forest Journal, Morandi Sage, and Vintage Newspaper.
- **One-Click Batch ZIP Export**: Download the entire 1080px PNG carousel deck in a single click.
- **Custom Author Branding Footer**: Add your handle initial badge and tagline to every slide.
- **Zero Subscriptions & 100% Private**: No cloud uploads, no accounts, works offline.

### How to activate
1. Copy your license key (`RC-PRO-XXXX-XXXX-XXXX`) from your Gumroad receipt.
2. Click **Unlock Pro** in RedCard Studio and paste the key to unlock instantly.
```

### Gumroad Ping Webhook
Set **Settings → Advanced → Ping URL** to:
`https://<your-worker-domain>/webhook/gumroad?token=<YOUR_WEBHOOK_SECRET>`
