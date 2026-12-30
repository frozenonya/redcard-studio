# RedCard Studio 收益与流量实时通知服务（0 成本部署）

本目录包含一个轻量级 **Cloudflare Worker**（免费额度：每日 100,000 次请求），支持接收：
1. **面包多（mbd.pub）支付回调**：`POST /webhook/mianbaoduo?token=你的密钥`
2. **Gumroad Ping 海外成交回调**：`POST /webhook/gumroad?token=你的密钥`
3. **前端流量 / 导出里程碑通知**：`POST /webhook/beacon`

一旦成交或达到流量阈值（默认每 `100` 次），自动向你配置的全部通道并发推送包含 **【产品名、金额/指标、时间】** 的实时通知。

## 支持的通知通道（任选 1 个或多个）

| 通道 | 环境变量 | 获取方式（全部免费） |
| :--- | :--- | :--- |
| **企业微信机器人** | `WECOM_WEBHOOK_URL` | 任意内部群 → 添加群机器人 → 复制 Webhook 地址 |
| **飞书自定义机器人** | `FEISHU_WEBHOOK_URL` | 任意飞书群 → 设置 → 群机器人 → 自定义机器人 → 复制 Webhook |
| **Server酱（微信推送）** | `SERVERCHAN_SENDKEY` | 登录 [sct.ftqq.com](https://sct.ftqq.com/) 获取 SendKey |
| **邮件（Resend 免费版）** | `RESEND_API_KEY` + `NOTIFY_TO_EMAIL` | 注册 Resend 免费账号（每月 3,000 封免费） |

## 3 分钟免费部署（Cloudflare Workers）

**方式 A（免命令行，浏览器一键部署）**：  
打开 [一键部署到 Cloudflare Workers](https://deploy.workers.cloudflare.com/?url=https://github.com/frozenonya/redcard-studio/tree/main/webhook-notifier)，登录免费账号即可完成创建，随后在 Worker **Settings → Variables and Secrets** 添加下方密钥。

**方式 B（CLI 部署）**：

```bash
cd webhook-notifier
npx wrangler login
npx wrangler deploy

# 按需设置密钥（不会写入代码仓库）
npx wrangler secret put WEBHOOK_SECRET
npx wrangler secret put FEISHU_WEBHOOK_URL    # 或 WECOM_WEBHOOK_URL / SERVERCHAN_SENDKEY
```

部署完成后你会得到一个形如 `https://redcard-webhook-notifier.<你的子域>.workers.dev` 的地址：
- 填入面包多后台 **支付回调 URL**：`https://<Worker域名>/webhook/mianbaoduo?token=<你的WEBHOOK_SECRET>`
- 填入 Gumroad **Settings → Advanced → Ping**：`https://<Worker域名>/webhook/gumroad?token=<你的WEBHOOK_SECRET>`
- 如需流量里程碑告警，在 `src/config.js` 填入 `webhookBeaconUrl: 'https://<Worker域名>/webhook/beacon'`

## 本地自测示例

```bash
WEBHOOK_SECRET=demo node webhook-notifier/server.mjs

# 另开终端模拟面包多成交回调
curl -X POST "http://127.0.0.1:8787/webhook/mianbaoduo?token=demo" \
  -H "Content-Type: application/json" \
  -d '{"product_name":"RedCard Studio Pro","pay_amount":"19.90","order_id":"MBD20261230001"}'
```
