#!/usr/bin/env node
/**
 * Automated verification suite for RedCard Studio:
 *   1. Offline SHA-256 License keygen & validation (all 200 batch keys + 50 invalid/mutated keys)
 *   2. Zero-dependency PKZIP builder integrity (verified by Python zipfile.testzip())
 *   3. Cloudflare Worker Webhook Notifier (Mianbaoduo, Gumroad Ping, Auth 401, Traffic Milestone)
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { validateLicenseKey } from '../src/license.js';
import { createZipBytes } from '../src/zip.js';
import { parseMarkdownBlocks, splitManualPages } from '../src/parser.js';
import worker, { resetMemoryCountersForTests } from '../webhook-notifier/worker.js';

function testLicenses() {
  const keysPath = path.resolve(process.cwd(), 'private/pro_keys_batch_01.txt');
  assert.ok(fs.existsSync(keysPath), 'Expected private/pro_keys_batch_01.txt to exist');

  const keys = fs
    .readFileSync(keysPath, 'utf8')
    .split('\n')
    .map((k) => k.trim())
    .filter(Boolean);

  assert.equal(keys.length, 200, `Expected 200 generated keys, got ${keys.length}`);
  assert.equal(new Set(keys).size, 200, 'Expected all 200 keys to be unique');

  for (const key of keys) {
    assert.equal(validateLicenseKey(key), true, `Valid key failed verification: ${key}`);
    assert.equal(validateLicenseKey(`  ${key.toLowerCase()}  `), true, `Normalized key failed: ${key}`);
  }

  // Test 50 invalid / mutated keys
  const invalids = [
    '',
    'RC-PRO-AAAA-AAAA-AAAA',
    'RC-PRO-2222-2222-2222',
    'INVALID-KEY',
    'RC-PRO-0000-1111-2222',
  ];
  for (let i = 0; i < 45; i++) {
    const base = keys[i];
    const chars = base.split('');
    const last = chars[chars.length - 1];
    chars[chars.length - 1] = last === 'Z' ? '2' : 'Z';
    if (chars.join('') === base) chars[chars.length - 2] = chars[chars.length - 2] === 'X' ? 'Y' : 'X';
    invalids.push(chars.join(''));
  }

  assert.equal(invalids.length, 50);
  for (const bad of invalids) {
    assert.equal(validateLicenseKey(bad), false, `Invalid key unexpectedly passed: ${bad}`);
  }
  console.log('[PASS] License validation: 200/200 valid keys accepted, 50/50 invalid/mutated keys rejected.');
}

function testParser() {
  const md = '# 标题\n\n第一段包含 ==高亮== 与 **加粗**\n\n---\n\n## 第二页\n\n- 要点 A\n- 要点 B';
  const blocks = parseMarkdownBlocks(md);
  const pages = splitManualPages(blocks);
  assert.equal(pages.length, 2, 'Expected 2 manual pages');
  assert.equal(pages[0][0].type, 'h1');
  assert.equal(pages[1][0].type, 'h2');
  assert.equal(pages[1][1].type, 'ul');
  console.log('[PASS] Markdown parser & manual pagination checks passed.');
}

function testZipIntegrity() {
  const enc = new TextEncoder();
  const zipBytes = createZipBytes([
    { name: 'redcard-01.png', data: enc.encode('PNG_MOCK_HEADER_AND_BODY_01') },
    { name: 'redcard-02.png', data: enc.encode('PNG_MOCK_HEADER_AND_BODY_02_LONGER') },
    { name: '卡片-说明.txt', data: enc.encode('RedCard Studio 中文文件名测试') },
  ]);

  const tmpZip = path.join(os.tmpdir(), `redcard-test-${Date.now()}.zip`);
  fs.writeFileSync(tmpZip, zipBytes);

  try {
    const out = execFileSync(
      'python3',
      [
        '-c',
        `import zipfile, sys; z = zipfile.ZipFile(sys.argv[1]); bad = z.testzip(); assert bad is None, f"CRC error: {bad}"; print("|".join(z.namelist()))`,
        tmpZip,
      ],
      { encoding: 'utf8' }
    ).trim();
    assert.equal(out, 'redcard-01.png|redcard-02.png|卡片-说明.txt');
    console.log(`[PASS] Pure-JS ZIP archive verified by Python zipfile: ${out}`);
  } finally {
    fs.rmSync(tmpZip, { force: true });
  }
}

async function testWebhooks() {
  resetMemoryCountersForTests();
  const captured = [];
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (url, init) => {
    captured.push({ url: String(url), body: init?.body ? String(init.body) : '', headers: init?.headers || {} });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  const env = {
    WEBHOOK_SECRET: 'test-secret-2026',
    WECOM_WEBHOOK_URL: 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=mock',
    FEISHU_WEBHOOK_URL: 'https://open.feishu.cn/open-apis/bot/v2/hook/mock',
    SERVERCHAN_SENDKEY: 'SCTmockkey',
    RESEND_API_KEY: 're_mock_key',
    NOTIFY_TO_EMAIL: 'owner@example.com',
    TRAFFIC_THRESHOLD: '3',
  };

  try {
    // 1. Health check
    const healthRes = await worker.fetch(new Request('https://worker.test/health'), env);
    assert.equal(healthRes.status, 200);

    // 2. Unauthorized check -> 401
    const unauthRes = await worker.fetch(
      new Request('https://worker.test/webhook/mianbaoduo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_name: 'RedCard Studio Pro', pay_amount: '19.90' }),
      }),
      env
    );
    assert.equal(unauthRes.status, 401, 'Expected 401 without valid WEBHOOK_SECRET');
    assert.equal(captured.length, 0);

    // 3. Mianbaoduo webhook -> fires all 4 channels with product, amount, time
    const mbdRes = await worker.fetch(
      new Request('https://worker.test/webhook/mianbaoduo?token=test-secret-2026', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_name: 'RedCard Studio Pro',
          pay_amount: '19.90',
          order_id: 'MBD20261230001',
          paid_at: '2026-12-30T07:50:00Z',
        }),
      }),
      env
    );
    assert.equal(mbdRes.status, 200);
    const mbdJson = await mbdRes.json();
    assert.deepEqual(mbdJson.dispatch.sent.sort(), ['email', 'feishu', 'serverchan', 'wecom']);
    assert.equal(captured.length, 4);
    for (const call of captured) {
      const decoded = call.body.includes('%') ? decodeURIComponent(call.body.replace(/\+/g, ' ')) : call.body;
      assert.ok(decoded.includes('RedCard Studio Pro'), `Missing product in ${call.url}`);
      assert.ok(decoded.includes('19.90'), `Missing amount in ${call.url}`);
      assert.ok(decoded.includes('2026'), `Missing timestamp in ${call.url}`);
    }

    // 4. Gumroad Ping form-encoded ($9.00 from 900 cents)
    captured.length = 0;
    const gumRes = await worker.fetch(
      new Request('https://worker.test/webhook/gumroad?token=test-secret-2026', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          product_name: 'RedCard Studio Pro',
          price: '900',
          sale_id: 'GR-9988',
          sale_timestamp: '2026-12-30T08:00:00Z',
        }).toString(),
      }),
      env
    );
    assert.equal(gumRes.status, 200);
    const gumJson = await gumRes.json();
    assert.equal(gumJson.alert.metricValue, '$9.00');
    assert.equal(captured.length, 4);
    assert.ok(captured[0].body.includes('$9.00'));

    // 5. Traffic milestone beacon (threshold = 3)
    captured.length = 0;
    const r1 = await (await worker.fetch(new Request('https://worker.test/webhook/beacon', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'export_zip', product: 'RedCard Studio' }),
    }), env)).json();
    const r2 = await (await worker.fetch(new Request('https://worker.test/webhook/beacon', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'export_zip', product: 'RedCard Studio' }),
    }), env)).json();
    const r3 = await (await worker.fetch(new Request('https://worker.test/webhook/beacon', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'export_zip', product: 'RedCard Studio' }),
    }), env)).json();

    assert.equal(r1.milestone, false);
    assert.equal(r2.milestone, false);
    assert.equal(r3.milestone, true);
    assert.equal(r3.count, 3);
    assert.equal(captured.length, 4, 'Expected all 4 channels to alert on traffic milestone');
    console.log('[PASS] Webhook notifier: auth 401, Mianbaoduo ¥19.90, Gumroad $9.00, and beacon milestone verified across all 4 channels.');
  } finally {
    globalThis.fetch = originalFetch;
  }
}

testLicenses();
testParser();
testZipIntegrity();
await testWebhooks();
console.log('\nAll automated verification checks passed.');
