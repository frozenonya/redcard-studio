/**
 * RedCard Studio — Markdown-lite Parser & Smart Pagination Helpers
 *
 * Supports:
 *   # H1 (Cover / Hero Title)
 *   ## H2 (Section Heading)
 *   > Blockquote (supports multi-line quotes)
 *   ```lang ... ``` (Fenced code block)
 *   - / * bullet lists, 1. numbered lists
 *   --- manual page break
 *   Inline: **bold**, ==highlight==, `inline code`
 */

/**
 * Parse inline markdown tokens into typed runs.
 * @param {string} text
 * @returns {Array<{ type: 'text'|'bold'|'highlight'|'code', value: string }>}
 */
export function parseInline(text) {
  const tokens = [];
  const regex = /(\*\*[^*]+\*\*|==[^=]+==|`[^`]+`)/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ type: 'bold', value: raw.slice(2, -2) });
    } else if (raw.startsWith('==') && raw.endsWith('==')) {
      tokens.push({ type: 'highlight', value: raw.slice(2, -2) });
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push({ type: 'code', value: raw.slice(1, -1) });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }
  return tokens.length > 0 ? tokens : [{ type: 'text', value: text }];
}

/**
 * Parse full markdown document into an array of block objects, preserving
 * manual page breaks (`---`) as `{ type: 'pagebreak' }`.
 * @param {string} markdown
 * @returns {Array<object>}
 */
export function parseMarkdownBlocks(markdown) {
  const normalized = (markdown || '').replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const blocks = [];

  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Manual page break: --- or ***
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push({ type: 'pagebreak' });
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim() || 'text';
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length && lines[i].trim().startsWith('```')) {
        i++;
      }
      blocks.push({ type: 'code', lang, content: codeLines.join('\n') });
      continue;
    }

    // Headings
    if (/^#\s+/.test(trimmed)) {
      blocks.push({ type: 'h1', text: trimmed.replace(/^#\s+/, '').trim() });
      i++;
      continue;
    }
    if (/^#{2,3}\s+/.test(trimmed)) {
      blocks.push({ type: 'h2', text: trimmed.replace(/^#{2,3}\s+/, '').trim() });
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'quote', text: quoteLines.join('\n').trim() });
      continue;
    }

    // Unordered list item
    if (/^[-*+]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, '').trim());
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list item
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        const m = lines[i].trim().match(/^(\d+)[.)]\s+(.*)$/);
        items.push({ index: m ? m[1] : String(items.length + 1), text: m ? m[2].trim() : lines[i].trim() });
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph: collect contiguous normal lines
    const paraLines = [];
    while (i < lines.length) {
      const t = lines[i].trim();
      if (
        !t ||
        /^(-{3,}|\*{3,})$/.test(t) ||
        t.startsWith('```') ||
        /^#{1,3}\s+/.test(t) ||
        t.startsWith('>') ||
        /^[-*+]\s+/.test(t) ||
        /^\d+[.)]\s+/.test(t)
      ) {
        break;
      }
      paraLines.push(t);
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join('\n') });
    }
  }

  return blocks;
}

/**
 * Split blocks strictly on manual `pagebreak` markers into initial sections.
 */
export function splitManualPages(blocks) {
  const pages = [];
  let current = [];
  for (const block of blocks) {
    if (block.type === 'pagebreak') {
      if (current.length > 0) {
        pages.push(current);
        current = [];
      }
    } else {
      current.push(block);
    }
  }
  if (current.length > 0) {
    pages.push(current);
  }
  return pages.length > 0 ? pages : [[{ type: 'paragraph', text: '在左侧输入文字或选择上方模板，即可实时生成高清图文卡片。' }]];
}

/**
 * Break text into wrapping atoms: Latin/numbers stay grouped, CJK breaks per char,
 * punctuation adheres cleanly to prevent orphaned leading punctuation.
 */
const NO_START_PUNCT = /^[，。！？；：、”’）】》,.!?;:)\]]$/;
const CJK_CHAR_RE = /[\u2E80-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]/;

export function tokenizeForWrap(str) {
  const atoms = [];
  let i = 0;
  while (i < str.length) {
    const ch = str[i];
    if (ch === '\n') {
      atoms.push('\n');
      i++;
      continue;
    }
    if (/\s/.test(ch)) {
      let end = i + 1;
      while (end < str.length && str[end] !== '\n' && /\s/.test(str[end])) end++;
      atoms.push(str.slice(i, end));
      i = end;
      continue;
    }
    if (CJK_CHAR_RE.test(ch) || NO_START_PUNCT.test(ch)) {
      atoms.push(ch);
      i++;
      continue;
    }
    // Group ASCII / Latin / digit words together
    let end = i + 1;
    while (
      end < str.length &&
      str[end] !== '\n' &&
      !/\s/.test(str[end]) &&
      !CJK_CHAR_RE.test(str[end]) &&
      !NO_START_PUNCT.test(str[end])
    ) {
      end++;
    }
    atoms.push(str.slice(i, end));
    i = end;
  }
  return atoms;
}

export function isNoStartPunct(str) {
  return NO_START_PUNCT.test(str);
}
