/**
 * RedCard Studio — Real-Time Revenue & Traffic Milestone Webhook Notifier
 * Zero-cost Cloudflare Worker (Free tier: 100,000 requests/day)
 *
 * Supported inbound routes:
 *   GET  /health               -> Health check
 *   POST /webhook/mianbaoduo   -> 面包多 (mbd.pub) payment callback
 *   POST /webhook/gumroad      -> Gumroad Ping callback
 *   POST /webhook/beacon       -> Traffic / export milestone counter alert
 *
 * Supported outbound channels (all configured channels fire in parallel):
 *   - WeCom Bot  (WECOM_WEBHOOK_URL)
 *   - Feishu Bot (FEISHU_WEBHOOK_URL)
 *   - ServerChan (SERVERCHAN_SENDKEY)
 *   - Email via Resend (RESEND_API_KEY + NOTIFY_TO_EMAIL + optional RESEND_FROM_EMAIL)
 */

const memoryCounters = new Map();

function formatShanghaiTime(input) {
  const date = input ? new Date(input) : new Date();
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(safeDate);
  } catch {
    return safeDate.toISOString();
  }
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Webhook-Token, Authorization',
    },
  });
}

async function parsePayload(request) {
  const contentType = (request.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
    const form = await request.formData();
    return Object.fromEntries(form.entries());
  }
  const text = await request.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    const params = new URLSearchParams(text);
    return Object.fromEntries(params.entries());
  }
}

function isAuthorized(request, url, env, required = true) {
  const secret = env.WEBHOOK_SECRET;
  if (!secret) return !required;

  const queryToken = url.searchParams.get('token');
  const headerToken = request.headers.get('x-webhook-token');
  const authHeader = request.headers.get('authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  return queryToken === secret || headerToken === secret || bearer === secret;
}

function formatCnyAmount(raw) {
  if (raw === undefined || raw === null || raw === '') return '¥0.00';
  const str = String(raw).trim();
  if (str.startsWith('¥') || str.startsWith('￥')) return str;
  const num = Number.parseFloat(str);
  if (!Number.isFinite(num)) return str;
  // 面包多 occasionally sends cents (integer >= 1000) or yuan string; if field looks like yuan keep as-is
  return `¥${num.toFixed(2)}`;
}

function formatUsdFromCents(raw) {
  if (raw === undefined || raw === null || raw === '') return '$0.00';
  const num = Number.parseFloat(String(raw));
  if (!Number.isFinite(num)) return String(raw);
  const dollars = num >= 50 && Number.isInteger(num) ? num / 100 : num;
  return `$${dollars.toFixed(2)}`;
}

async function incrementCounter(key, env) {
  if (env.TRAFFIC_KV && typeof env.TRAFFIC_KV.get === 'function') {
    const prev = Number.parseInt((await env.TRAFFIC_KV.get(key)) || '0', 10) || 0;
    const next = prev + 1;
    await env.TRAFFIC_KV.put(key, String(next));
    return next;
  }
  const next = (memoryCounters.get(key) || 0) + 1;
  memoryCounters.set(key, next);
  return next;
}

export async function dispatchNotifications(alert, env) {
  const title = alert.title || 'RedCard Studio 通知';
  const markdownLines = [
    `### ${title}`,
    `- **产品名称**：${alert.product}`,
    `- **${alert.metricLabel || '金额'}**：${alert.metricValue}`,
    `- **渠道/事件**：${alert.channel}`,
    `- **发生时间**：${alert.time} (UTC+8)`,
  ];
  if (alert.orderId) {
    markdownLines.push(`- **订单编号**：${alert.orderId}`);
  }
  const markdown = markdownLines.join('\n');

  const plainLines = [
    `产品名称：${alert.product}`,
    `${alert.metricLabel || '金额'}：${alert.metricValue}`,
    `渠道/事件：${alert.channel}`,
    `发生时间：${alert.time} (UTC+8)`,
  ];
  if (alert.orderId) plainLines.push(`订单编号：${alert.orderId}`);
  const plainText = plainLines.join('\n');

  const jobs = [];
  const channelNames = [];

  if (env.WECOM_WEBHOOK_URL) {
    channelNames.push('wecom');
    jobs.push(
      fetch(env.WECOM_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          msgtype: 'markdown',
          markdown: { content: markdown },
        }),
      })
    );
  }

  if (env.FEISHU_WEBHOOK_URL) {
    channelNames.push('feishu');
    jobs.push(
      fetch(env.FEISHU_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          msg_type: 'interactive',
          card: {
            header: {
              title: { tag: 'plain_text', content: title },
              template: alert.kind === 'revenue' ? 'green' : 'orange',
            },
            elements: [
              {
                tag: 'div',
                text: { tag: 'lark_md', content: markdown.replace(/^###.*\n/, '') },
              },
            ],
          },
        }),
      })
    );
  }

  if (env.SERVERCHAN_SENDKEY) {
    channelNames.push('serverchan');
    const url = `https://sctapi.ftqq.com/${encodeURIComponent(env.SERVERCHAN_SENDKEY)}.send`;
    jobs.push(
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          title,
          desp: markdown,
        }).toString(),
      })
    );
  }

  if (env.RESEND_API_KEY && env.NOTIFY_TO_EMAIL) {
    channelNames.push('email');
    jobs.push(
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: env.RESEND_FROM_EMAIL || 'RedCard Notifier <onboarding@resend.dev>',
          to: [env.NOTIFY_TO_EMAIL],
          subject: `[${alert.product}] ${title} - ${alert.metricValue}`,
          text: plainText,
        }),
      })
    );
  }

  if (jobs.length === 0) {
    return { sent: [], failed: [], warning: 'No notification channels configured in env' };
  }

  const settled = await Promise.allSettled(jobs);
  const sent = [];
  const failed = [];
  settled.forEach((res, i) => {
    if (res.status === 'fulfilled' && res.value.ok) {
      sent.push(channelNames[i]);
    } else {
      failed.push(channelNames[i]);
    }
  });
  return { sent, failed };
}

export function resetMemoryCountersForTests() {
  memoryCounters.clear();
}

export default {
  async fetch(request, env = {}) {
    if (request.method === 'OPTIONS') {
      return jsonResponse({ ok: true }, 204);
    }

    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    if (request.method === 'GET' && pathname === '/health') {
      return jsonResponse({ ok: true, service: 'redcard-webhook-notifier', time: formatShanghaiTime() });
    }

    if (request.method !== 'POST') {
      return jsonResponse({ ok: false, error: 'Method Not Allowed' }, 405);
    }

    if (pathname === '/webhook/mianbaoduo') {
      if (!isAuthorized(request, url, env, Boolean(env.WEBHOOK_SECRET))) {
        return jsonResponse({ ok: false, error: 'Unauthorized' }, 401);
      }
      const data = await parsePayload(request);
      const product = data.product_name || data.title || data.body || 'RedCard Studio Pro';
      const amount = formatCnyAmount(data.pay_amount ?? data.amount ?? data.price ?? '19.90');
      const orderId = data.order_id || data.out_trade_no || data.id || '';
      const time = formatShanghaiTime(data.paid_at || data.created_at || data.timestamp);

      const alert = {
        kind: 'revenue',
        title: '面包多新订单成交 🎉',
        product,
        metricLabel: '成交金额',
        metricValue: amount,
        channel: '面包多 Webhook',
        orderId,
        time,
      };
      const result = await dispatchNotifications(alert, env);
      return jsonResponse({ ok: true, alert, dispatch: result });
    }

    if (pathname === '/webhook/gumroad') {
      if (!isAuthorized(request, url, env, Boolean(env.WEBHOOK_SECRET))) {
        return jsonResponse({ ok: false, error: 'Unauthorized' }, 401);
      }
      const data = await parsePayload(request);
      if (env.GUMROAD_SELLER_ID && data.seller_id && data.seller_id !== env.GUMROAD_SELLER_ID) {
        return jsonResponse({ ok: false, error: 'Seller ID mismatch' }, 403);
      }
      const product = data.product_name || 'RedCard Studio Pro';
      const amount = formatUsdFromCents(data.price ?? data.sale_price ?? 900);
      const orderId = data.sale_id || data.order_number || '';
      const time = formatShanghaiTime(data.sale_timestamp || data.timestamp);

      const alert = {
        kind: 'revenue',
        title: 'Gumroad 海外新订单 🎉',
        product,
        metricLabel: '成交金额',
        metricValue: amount,
        channel: 'Gumroad Ping',
        orderId,
        time,
      };
      const result = await dispatchNotifications(alert, env);
      return jsonResponse({ ok: true, alert, dispatch: result });
    }

    if (pathname === '/webhook/beacon') {
      const data = await parsePayload(request);
      const event = String(data.event || 'page_view').slice(0, 40);
      const product = String(data.product || 'RedCard Studio').slice(0, 60);
      const threshold = Number.parseInt(String(env.TRAFFIC_THRESHOLD || '100'), 10) || 100;
      const count = await incrementCounter(`metric:${event}`, env);

      if (count % threshold === 0) {
        const alert = {
          kind: 'traffic',
          title: '流量/使用里程碑达成 📈',
          product,
          metricLabel: `累计 ${event} 次数`,
          metricValue: `${count} 次（阈值 ${threshold}）`,
          channel: '前端 Beacon',
          time: formatShanghaiTime(data.timestamp),
        };
        const result = await dispatchNotifications(alert, env);
        return jsonResponse({ ok: true, milestone: true, count, alert, dispatch: result });
      }
      return jsonResponse({ ok: true, milestone: false, event, count, threshold });
    }

    return jsonResponse({ ok: false, error: 'Not Found' }, 404);
  },
};
