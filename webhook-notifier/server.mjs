#!/usr/bin/env node
/**
 * Standalone Node.js HTTP wrapper around worker.js for local testing or self-hosting.
 * Usage:
 *   WEBHOOK_SECRET=your_secret FEISHU_WEBHOOK_URL=... node webhook-notifier/server.mjs
 */

import http from 'node:http';
import worker from './worker.js';

const PORT = Number.parseInt(process.env.PORT || '8787', 10);

const server = http.createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    const url = `http://${req.headers.host || `127.0.0.1:${PORT}`}${req.url || '/'}`;

    const request = new Request(url, {
      method: req.method,
      headers: req.headers,
      body: req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS' ? undefined : body,
    });

    const response = await worker.fetch(request, process.env);
    res.statusCode = response.status;
    response.headers.forEach((value, key) => res.setHeader(key, value));
    const out = Buffer.from(await response.arrayBuffer());
    res.end(out);
  } catch (err) {
    console.error(err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: false, error: 'Internal Server Error' }));
  }
});

server.listen(PORT, () => {
  console.log(`RedCard webhook notifier listening on http://127.0.0.1:${PORT}`);
});
