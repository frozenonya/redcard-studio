#!/usr/bin/env node
/**
 * Batch generator for RedCard Studio Pro license keys (RC-PRO-AAAA-BBBB-CCCC)
 * Ready to paste directly into 面包多 (mbd.pub) 自动发卡 or Gumroad license pools.
 *
 * Usage:
 *   node tools/keygen.mjs --count 200 --out private/pro_keys_batch_01.txt
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  LICENSE_ALPHABET,
  computeLicenseChecksum,
  validateLicenseKey,
} from '../src/license.js';

function parseArgs(argv) {
  let count = 200;
  let out = 'private/pro_keys_batch_01.txt';
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--count' && argv[i + 1]) {
      count = Number.parseInt(argv[i + 1], 10);
      i++;
    } else if (argv[i] === '--out' && argv[i + 1]) {
      out = argv[i + 1];
      i++;
    }
  }
  if (!Number.isFinite(count) || count < 1 || count > 100000) {
    throw new Error('--count must be between 1 and 100000');
  }
  return { count, out };
}

function randomSegment(length) {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += LICENSE_ALPHABET[bytes[i] % LICENSE_ALPHABET.length];
  }
  return out;
}

function generateKeys(count) {
  const keys = new Set();
  while (keys.size < count) {
    const partA = randomSegment(4);
    const partB = randomSegment(4);
    if (new Set((partA + partB).split('')).size < 3) continue;
    const partC = computeLicenseChecksum(partA, partB);
    const candidate = `RC-PRO-${partA}-${partB}-${partC}`;
    if (validateLicenseKey(candidate)) {
      keys.add(candidate);
    }
  }
  return Array.from(keys);
}

const { count, out } = parseArgs(process.argv.slice(2));
const resolvedOut = path.resolve(process.cwd(), out);
fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });

const keys = generateKeys(count);
fs.writeFileSync(resolvedOut, `${keys.join('\n')}\n`, 'utf8');
console.log(`Generated ${keys.length} valid RedCard Studio Pro keys -> ${resolvedOut}`);
