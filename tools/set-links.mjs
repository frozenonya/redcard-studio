#!/usr/bin/env node
/**
 * RedCard Studio — One-Command Payment & Webhook Link Updater
 *
 * Usage:
 *   node tools/set-links.mjs \
 *     --mianbaoduo "https://mbd.pub/o/bread/xxxxx" \
 *     --gumroad "https://yourname.gumroad.com/l/redcard-studio-pro" \
 *     --afdian "https://afdian.com/a/yourhandle" \
 *     --beacon "https://your-worker.workers.dev/webhook/beacon"
 */

import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--') && argv[i + 1] !== undefined) {
      args[token.slice(2)] = argv[i + 1];
      i++;
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const keys = ['mianbaoduo', 'gumroad', 'afdian', 'beacon'];
const provided = keys.filter((k) => args[k] !== undefined);

if (provided.length === 0) {
  console.error('Usage: node tools/set-links.mjs [--mianbaoduo URL] [--gumroad URL] [--afdian URL] [--beacon URL]');
  process.exit(1);
}

const configPath = path.resolve(process.cwd(), 'src/config.js');
let content = fs.readFileSync(configPath, 'utf8');

function replaceField(src, key, value) {
  const escaped = value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const re = new RegExp(`(${key}:\\s*)'[^']*'`);
  if (!re.test(src)) {
    throw new Error(`Could not locate field "${key}" in src/config.js`);
  }
  return src.replace(re, `$1'${escaped}'`);
}

if (args.mianbaoduo !== undefined) {
  content = replaceField(content, 'mianbaoduo', args.mianbaoduo.trim());
}
if (args.gumroad !== undefined) {
  content = replaceField(content, 'gumroad', args.gumroad.trim());
}
if (args.afdian !== undefined) {
  content = replaceField(content, 'afdian', args.afdian.trim());
}
if (args.beacon !== undefined) {
  content = replaceField(content, 'webhookBeaconUrl', args.beacon.trim());
}

fs.writeFileSync(configPath, content, 'utf8');
console.log(`Updated ${configPath} fields: ${provided.join(', ')}`);
