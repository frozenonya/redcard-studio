/**
 * RedCard Studio — High-DPI HTML5 2D Canvas Typesetting & Card Renderer
 *
 * Features:
 *   - CJK-aware rich inline wrapping (**bold**, ==highlight==, `inline code`)
 *   - Smart auto-pagination measuring exact rendered pixel heights
 *   - 8 distinct visual layout variants (memo, editorial, ivory, dark-code, poster, framed, sage, newspaper)
 *   - Watermark viral growth badge (Free tier) vs. custom IP signature bar (Pro tier)
 */

import { parseInline, parseMarkdownBlocks, splitManualPages, tokenizeForWrap, isNoStartPunct } from './parser.js';
import { getThemeById, RATIOS } from './presets.js';

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function setFont(ctx, size, weight, family) {
  ctx.font = `${weight} ${size}px ${family}`;
}

function layoutRichLines(ctx, rawText, maxWidth, fontSize, theme, opts = {}) {
  const baseWeight = opts.weight || 400;
  const family = opts.family || theme.fontSans;
  const monoFamily = theme.fontMono;
  const spans = parseInline(rawText);

  const lines = [[]];
  let curWidth = 0;

  const pushNewLine = () => {
    lines.push([]);
    curWidth = 0;
  };

  for (const span of spans) {
    const isCode = span.type === 'code';
    const isBold = span.type === 'bold';
    const spanFontSize = isCode ? Math.round(fontSize * 0.86) : fontSize;
    const spanWeight = isBold ? 700 : baseWeight;
    const spanFamily = isCode ? monoFamily : family;
    const padX = isCode ? 10 : 0;

    setFont(ctx, spanFontSize, spanWeight, spanFamily);
    const atoms = tokenizeForWrap(span.value);

    for (let idx = 0; idx < atoms.length; idx++) {
      const atom = atoms[idx];
      if (atom === '\n') {
        pushNewLine();
        continue;
      }

      // Skip leading whitespace on a fresh line
      if (lines[lines.length - 1].length === 0 && /^\s+$/.test(atom)) {
        continue;
      }

      const w = ctx.measureText(atom).width + (isCode ? 0 : 0);
      const effectiveExtra = isCode && idx === 0 ? padX : 0;
      const effectiveTrail = isCode && idx === atoms.length - 1 ? padX : 0;
      const atomTotal = w + effectiveExtra + effectiveTrail;

      if (curWidth + atomTotal > maxWidth && lines[lines.length - 1].length > 0 && !isNoStartPunct(atom)) {
        pushNewLine();
        if (/^\s+$/.test(atom)) continue;
      }

      const line = lines[lines.length - 1];
      const seg = {
        text: atom,
        type: span.type,
        width: w,
        fontSize: spanFontSize,
        weight: spanWeight,
        family: spanFamily,
        padStart: isCode && (idx === 0 || line.length === 0 || line[line.length - 1].type !== 'code') ? padX : 0,
        padEnd: isCode && idx === atoms.length - 1 ? padX : 0,
      };
      // If previous segment on this line was also code, remove its trailing pad to keep pill continuous
      if (isCode && line.length > 0 && line[line.length - 1].type === 'code') {
        curWidth -= line[line.length - 1].padEnd;
        line[line.length - 1].padEnd = 0;
        seg.padStart = 0;
      }
      line.push(seg);
      curWidth += seg.width + seg.padStart + seg.padEnd;
    }
  }

  return lines.filter((line, i) => line.length > 0 || i === 0);
}

function layoutCodeLines(ctx, codeText, maxWidth, fontSize, monoFamily) {
  setFont(ctx, fontSize, 400, monoFamily);
  const rawLines = codeText.split('\n');
  const wrapped = [];

  for (const rLine of rawLines) {
    if (!rLine) {
      wrapped.push('');
      continue;
    }
    let current = '';
    for (const ch of rLine) {
      const next = current + ch;
      if (ctx.measureText(next).width > maxWidth && current.length > 0) {
        wrapped.push(current);
        current = ch;
      } else {
        current = next;
      }
    }
    if (current) wrapped.push(current);
  }
  return wrapped;
}

function getLayoutMetrics(ratioKey, theme) {
  const ratio = RATIOS[ratioKey] || RATIOS['3:4'];
  const W = ratio.width;
  const H = ratio.height;

  const isFramed = theme.variant === 'framed';
  const isPoster = theme.variant === 'poster';
  const isEditorial = theme.variant === 'editorial';
  const isNewspaper = theme.variant === 'newspaper';

  const outerMargin = isFramed ? 46 : isPoster ? 38 : isEditorial ? 40 : isNewspaper ? 38 : 42;
  const cardX = outerMargin;
  const cardY = outerMargin;
  const cardW = W - outerMargin * 2;
  const cardH = H - outerMargin * 2;
  const padX = isPoster ? 64 : 68;

  const headerH = isPoster ? 116 : 108;
  const footerH = 112;
  const contentTop = cardY + headerH + 22;
  const contentBottom = cardY + cardH - footerH - 18;
  const contentMaxH = contentBottom - contentTop;
  const contentW = cardW - padX * 2;

  return {
    W,
    H,
    cardX,
    cardY,
    cardW,
    cardH,
    padX,
    headerH,
    footerH,
    contentTop,
    contentBottom,
    contentMaxH,
    contentW,
    contentX: cardX + padX,
    outerMargin,
  };
}

function measureBlock(ctx, block, metrics, theme, opts) {
  const scale = opts.fontScale || 1;
  const bodySize = Math.round(35 * scale);
  const bodyLineH = Math.round(bodySize * 1.66);
  const contentW = metrics.contentW;

  if (block.type === 'h1') {
    const size = Math.round((opts.isCoverFirst ? 68 : 54) * scale);
    const lineH = Math.round(size * 1.28);
    const lines = layoutRichLines(ctx, block.text, contentW, size, theme, {
      weight: 800,
      family: theme.fontDisplay,
    });
    const height = lines.length * lineH + (opts.isCoverFirst ? 44 : 28);
    return { block, lines, size, lineH, height, marginBottom: opts.isCoverFirst ? 34 : 26 };
  }

  if (block.type === 'h2') {
    const size = Math.round(41 * scale);
    const lineH = Math.round(size * 1.38);
    const lines = layoutRichLines(ctx, block.text, contentW - 24, size, theme, {
      weight: 700,
      family: theme.fontDisplay,
    });
    const height = lines.length * lineH + 14;
    return { block, lines, size, lineH, height, marginBottom: 22 };
  }

  if (block.type === 'quote') {
    const size = Math.round(33 * scale);
    const lineH = Math.round(size * 1.62);
    const innerPadX = 36;
    const innerPadY = 26;
    const lines = layoutRichLines(ctx, block.text, contentW - innerPadX * 2 - 8, size, theme, {
      weight: 500,
      family: theme.fontSans,
    });
    const height = lines.length * lineH + innerPadY * 2;
    return { block, lines, size, lineH, innerPadX, innerPadY, height, marginBottom: 28 };
  }

  if (block.type === 'code') {
    const size = Math.round(25 * scale);
    const lineH = Math.round(size * 1.56);
    const innerPadX = 30;
    const barH = 44;
    const innerPadY = 24;
    const lines = layoutCodeLines(ctx, block.content, contentW - innerPadX * 2, size, theme.fontMono);
    const height = barH + innerPadY * 2 + lines.length * lineH;
    return { block, lines, size, lineH, innerPadX, innerPadY, barH, height, marginBottom: 28 };
  }

  if (block.type === 'ul') {
    const items = block.items.map((item) => {
      const lines = layoutRichLines(ctx, item, contentW - 44, bodySize, theme);
      return { lines, height: lines.length * bodyLineH + 12 };
    });
    const height = items.reduce((acc, it) => acc + it.height, 0);
    return { block, items, size: bodySize, lineH: bodyLineH, height, marginBottom: 24 };
  }

  if (block.type === 'ol') {
    const items = block.items.map((item) => {
      const lines = layoutRichLines(ctx, item.text, contentW - 58, bodySize, theme);
      return { index: item.index, lines, height: lines.length * bodyLineH + 14 };
    });
    const height = items.reduce((acc, it) => acc + it.height, 0);
    return { block, items, size: bodySize, lineH: bodyLineH, height, marginBottom: 24 };
  }

  // Paragraph
  const lines = layoutRichLines(ctx, block.text, contentW, bodySize, theme);
  const height = lines.length * bodyLineH;
  return { block, lines, size: bodySize, lineH: bodyLineH, height, marginBottom: 26 };
}

/**
 * Paginate markdown into measured pages ready for instant Canvas rendering.
 */
export function paginateMarkdown(ctx, markdown, options) {
  const theme = getThemeById(options.themeId);
  const metrics = getLayoutMetrics(options.ratio, theme);
  const blocks = parseMarkdownBlocks(markdown);
  const manualSections = splitManualPages(blocks);
  const autoPaginate = options.autoPaginate !== false;
  const coverMode = options.coverMode !== false;

  const pages = [];
  manualSections.forEach((sectionBlocks, secIdx) => {
    if (!autoPaginate) {
      const measured = sectionBlocks.map((b, bi) =>
        measureBlock(ctx, b, metrics, theme, {
          fontScale: options.fontScale,
          isCoverFirst: coverMode && secIdx === 0 && bi === 0 && b.type === 'h1',
        })
      );
      pages.push(measured);
      return;
    }

    let currentPage = [];
    let usedH = 0;

    for (let bi = 0; bi < sectionBlocks.length; bi++) {
      const block = sectionBlocks[bi];
      const isCoverFirst = coverMode && pages.length === 0 && currentPage.length === 0 && block.type === 'h1';
      let m = measureBlock(ctx, block, metrics, theme, {
        fontScale: options.fontScale,
        isCoverFirst,
      });

      // Split oversized lists across pages gracefully
      if ((block.type === 'ul' || block.type === 'ol') && usedH + m.height > metrics.contentMaxH && block.items.length > 1) {
        let slice = [];
        for (const item of block.items) {
          const testBlock = { type: block.type, items: [...slice, item] };
          const testMeasure = measureBlock(ctx, testBlock, metrics, theme, { fontScale: options.fontScale });
          if (usedH + testMeasure.height > metrics.contentMaxH && (slice.length > 0 || currentPage.length > 0)) {
            if (slice.length > 0) {
              const committed = measureBlock(ctx, { type: block.type, items: slice }, metrics, theme, {
                fontScale: options.fontScale,
              });
              currentPage.push(committed);
            }
            pages.push(currentPage);
            currentPage = [];
            usedH = 0;
            slice = [item];
          } else {
            slice.push(item);
          }
        }
        if (slice.length > 0) {
          const rem = measureBlock(ctx, { type: block.type, items: slice }, metrics, theme, {
            fontScale: options.fontScale,
          });
          currentPage.push(rem);
          usedH += rem.height + rem.marginBottom;
        }
        continue;
      }

      if (usedH + m.height > metrics.contentMaxH && currentPage.length > 0) {
        pages.push(currentPage);
        currentPage = [];
        usedH = 0;
        m = measureBlock(ctx, block, metrics, theme, {
          fontScale: options.fontScale,
          isCoverFirst: false,
        });
      }

      currentPage.push(m);
      usedH += m.height + m.marginBottom;
    }

    if (currentPage.length > 0) {
      pages.push(currentPage);
    }
  });

  if (pages.length === 0) {
    pages.push([
      measureBlock(ctx, { type: 'paragraph', text: '输入正文即可预览卡片效果' }, metrics, theme, {
        fontScale: options.fontScale,
      }),
    ]);
  }

  return { pages, metrics, theme };
}

function drawRichLine(ctx, line, startX, baselineY, defaultColor, theme) {
  let x = startX;
  for (const seg of line) {
    setFont(ctx, seg.fontSize, seg.weight, seg.family);

    if (seg.type === 'highlight') {
      const h = Math.round(seg.fontSize * 1.12);
      const topY = baselineY - Math.round(seg.fontSize * 0.90);
      ctx.save();
      ctx.fillStyle = theme.colors.highlightBg;
      roundRectPath(ctx, x - 3, topY, seg.width + 6, h, 8);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = theme.colors.highlightInk;
      ctx.fillText(seg.text, x, baselineY);
      x += seg.width;
      continue;
    }

    if (seg.type === 'code') {
      const pillX = x;
      const pillW = seg.width + seg.padStart + seg.padEnd;
      const pillH = Math.round(seg.fontSize * 1.38);
      ctx.save();
      ctx.fillStyle = theme.colors.inlineCodeBg;
      roundRectPath(ctx, pillX, baselineY - Math.round(seg.fontSize * 1.05), pillW, pillH, 7);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = theme.colors.inlineCodeInk;
      ctx.fillText(seg.text, x + seg.padStart, baselineY);
      x += pillW;
      continue;
    }

    ctx.fillStyle = defaultColor;
    ctx.fillText(seg.text, x, baselineY);
    x += seg.width;
  }
}

function drawCardChrome(ctx, metrics, theme, meta) {
  const { W, H, cardX, cardY, cardW, cardH, padX, headerH, footerH } = metrics;
  const c = theme.colors;
  const pageLabel = `${String(meta.pageIndex + 1).padStart(2, '0')} / ${String(meta.totalPages).padStart(2, '0')}`;
  const isCover = meta.pageIndex === 0 && meta.coverMode;

  // Outer canvas background
  ctx.fillStyle = c.outerBg;
  ctx.fillRect(0, 0, W, H);

  // Card drop shadow
  ctx.save();
  if (theme.variant === 'dark-code') {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 18;
  } else {
    ctx.shadowColor = 'rgba(24, 22, 18, 0.11)';
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 14;
  }
  const radius = theme.variant === 'newspaper' || theme.variant === 'editorial' ? 8 : 26;
  ctx.fillStyle = c.cardBg;
  roundRectPath(ctx, cardX, cardY, cardW, cardH, radius);
  ctx.fill();
  ctx.restore();

  // Card border
  ctx.save();
  ctx.lineWidth = theme.variant === 'newspaper' ? 4 : 2;
  ctx.strokeStyle = c.border;
  roundRectPath(ctx, cardX, cardY, cardW, cardH, radius);
  ctx.stroke();

  if (theme.variant === 'newspaper') {
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, cardX + 10, cardY + 10, cardW - 20, cardH - 20, 4);
    ctx.stroke();
  }
  if (theme.variant === 'framed') {
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.accentGold;
    roundRectPath(ctx, cardX + 16, cardY + 16, cardW - 32, cardH - 32, 16);
    ctx.stroke();
  }
  ctx.restore();

  // Poster top crimson header banner
  if (theme.variant === 'poster') {
    ctx.save();
    roundRectPath(ctx, cardX, cardY, cardW, headerH, 26);
    ctx.clip();
    ctx.fillStyle = c.bannerBg;
    ctx.fillRect(cardX, cardY, cardW, headerH);
    ctx.fillRect(cardX, cardY + headerH - 30, cardW, 30);
    ctx.restore();

    ctx.fillStyle = c.bannerInk;
    setFont(ctx, 26, 700, theme.fontSans);
    ctx.textBaseline = 'middle';
    ctx.fillText(meta.tag || '干货收藏', cardX + padX, cardY + headerH / 2);

    setFont(ctx, 26, 700, theme.fontMono);
    const pw = ctx.measureText(pageLabel).width;
    ctx.fillText(pageLabel, cardX + cardW - padX - pw, cardY + headerH / 2);
  } else {
    // Standard editorial / memo / dark / framed header
    const headerCenterY = cardY + 62;
    ctx.textBaseline = 'middle';

    if (theme.variant === 'memo') {
      // Apple Notes top accent dots + date feel
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(cardX + padX + 8, headerCenterY, 8, 0, Math.PI * 2);
      ctx.fill();
      setFont(ctx, 25, 600, theme.fontSans);
      ctx.fillStyle = c.muted;
      ctx.fillText(meta.tag || '手记备忘', cardX + padX + 30, headerCenterY);
    } else if (theme.variant === 'dark-code') {
      // macOS window traffic lights
      const dots = ['#FF5F56', '#FFBD2E', '#27C93F'];
      dots.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(cardX + padX + i * 24 + 8, headerCenterY, 7, 0, Math.PI * 2);
        ctx.fill();
      });
      setFont(ctx, 23, 500, theme.fontMono);
      ctx.fillStyle = c.muted;
      ctx.fillText(meta.tag || 'note.md', cardX + padX + 94, headerCenterY);
    } else if (theme.variant === 'editorial') {
      // Vermilion accent pill bar
      ctx.fillStyle = c.accent;
      ctx.fillRect(cardX + padX, headerCenterY - 12, 8, 24);
      setFont(ctx, 24, 700, theme.fontSans);
      ctx.fillStyle = c.heading;
      ctx.fillText((meta.tag || 'EDITORIAL').toUpperCase(), cardX + padX + 22, headerCenterY);
    } else if (theme.variant === 'newspaper') {
      setFont(ctx, 23, 700, theme.fontDisplay);
      ctx.fillStyle = c.heading;
      ctx.fillText(meta.tag || '每日特刊 · READING EDITION', cardX + padX, headerCenterY);
    } else {
      setFont(ctx, 24, 600, theme.fontSans);
      ctx.fillStyle = theme.variant === 'framed' ? c.accentGold : c.accent;
      ctx.fillText(`●  ${meta.tag || '精选笔记'}`, cardX + padX, headerCenterY);
    }

    // Top-right page index
    setFont(ctx, 24, 600, theme.fontMono);
    ctx.fillStyle = c.muted;
    const pw = ctx.measureText(pageLabel).width;
    ctx.fillText(pageLabel, cardX + cardW - padX - pw, headerCenterY);

    // Subtle header rule
    ctx.fillStyle = c.divider;
    const ruleY = cardY + headerH;
    ctx.fillRect(cardX + padX, ruleY, cardW - padX * 2, theme.variant === 'newspaper' ? 3 : 2);
    if (theme.variant === 'newspaper') {
      ctx.fillRect(cardX + padX, ruleY + 6, cardW - padX * 2, 1.5);
    }
  }

  // Optional subtle decorative index on cover page
  if (isCover && theme.variant === 'editorial') {
    ctx.save();
    setFont(ctx, 200, 800, theme.fontMono);
    ctx.fillStyle = 'rgba(214, 54, 38, 0.05)';
    ctx.textBaseline = 'top';
    ctx.fillText('01', cardX + cardW - padX - 240, cardY + headerH + 20);
    ctx.restore();
  }

  // Footer rule & branding / watermark
  const footerLineY = cardY + cardH - footerH;
  ctx.fillStyle = c.divider;
  ctx.fillRect(cardX + padX, footerLineY, cardW - padX * 2, 2);

  const footerCenterY = footerLineY + footerH / 2 - 2;
  ctx.textBaseline = 'middle';

  if (meta.isPro) {
    // Pro tier: watermark completely removed! Show sleek custom author IP branding if set
    const authorText = (meta.author || '').trim();
    const sloganText = (meta.slogan || '').trim();
    if (authorText) {
      // Minimal initial avatar circle
      const initial = authorText.replace(/^@/, '').slice(0, 1).toUpperCase() || 'R';
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(cardX + padX + 20, footerCenterY, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      setFont(ctx, 20, 700, theme.fontSans);
      const iw = ctx.measureText(initial).width;
      ctx.fillText(initial, cardX + padX + 20 - iw / 2, footerCenterY + 1);

      ctx.fillStyle = c.heading;
      setFont(ctx, 24, 700, theme.fontSans);
      ctx.fillText(authorText, cardX + padX + 52, footerCenterY);
    }
    if (sloganText) {
      setFont(ctx, 21, 500, theme.fontSans);
      ctx.fillStyle = c.muted;
      const sw = ctx.measureText(sloganText).width;
      ctx.fillText(sloganText, cardX + cardW - padX - sw, footerCenterY);
    }
  } else {
    // Free tier: author hint on left + subtle viral growth badge on right
    const leftHint = meta.author ? meta.author.trim() : '左右滑动查看下一张 →';
    setFont(ctx, 22, 500, theme.fontSans);
    ctx.fillStyle = c.muted;
    ctx.fillText(leftHint, cardX + padX, footerCenterY);

    const badgeText = 'Made with RedCard Studio';
    setFont(ctx, 20, 600, theme.fontMono);
    const bw = ctx.measureText(badgeText).width;
    const pillW = bw + 28;
    const pillH = 38;
    const pillX = cardX + cardW - padX - pillW;
    ctx.save();
    ctx.fillStyle = c.accentSoft;
    roundRectPath(ctx, pillX, footerCenterY - pillH / 2, pillW, pillH, 10);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = c.watermark;
    ctx.fillText(badgeText, pillX + 14, footerCenterY + 1);
  }
}

/**
 * Render a single paginated card onto the provided HTMLCanvasElement.
 */
export function renderCardToCanvas(canvas, measuredBlocks, metrics, theme, meta) {
  canvas.width = metrics.W;
  canvas.height = metrics.H;
  const ctx = canvas.getContext('2d');
  const c = theme.colors;

  drawCardChrome(ctx, metrics, theme, meta);

  let y = metrics.contentTop;
  const x = metrics.contentX;
  const maxW = metrics.contentW;

  // Center vertically slightly on pure quote / short cover pages
  const totalContentH = measuredBlocks.reduce((acc, m) => acc + m.height + m.marginBottom, 0) - 20;
  if (meta.pageIndex === 0 && meta.coverMode && totalContentH < metrics.contentMaxH * 0.7) {
    y += Math.round((metrics.contentMaxH - totalContentH) * 0.16);
  } else if (totalContentH < metrics.contentMaxH * 0.55 && measuredBlocks.length <= 3) {
    y += Math.round((metrics.contentMaxH - totalContentH) * 0.25);
  }

  ctx.textBaseline = 'alphabetic';

  for (const m of measuredBlocks) {
    const { block } = m;

    if (block.type === 'h1') {
      const baselineShift = Math.round(m.size * 0.94);
      if (meta.pageIndex === 0 && meta.coverMode) {
        // Accent bar above hero title
        ctx.fillStyle = c.accent;
        roundRectPath(ctx, x, y, 76, 10, 5);
        ctx.fill();
        y += 30;
      }
      m.lines.forEach((line, li) => {
        drawRichLine(ctx, line, x, y + baselineShift + li * m.lineH, c.heading, theme);
      });
      y += m.lines.length * m.lineH + 14;
      if (meta.pageIndex === 0 && meta.coverMode) {
        // Short editorial divider below cover headline
        ctx.fillStyle = c.divider;
        ctx.fillRect(x, y, maxW, 2);
      }
      y += m.marginBottom;
      continue;
    }

    if (block.type === 'h2') {
      const baselineShift = Math.round(m.size * 0.94);
      // Side accent bar
      ctx.fillStyle = theme.variant === 'framed' ? c.accentGold : c.accent;
      roundRectPath(ctx, x, y + 6, 8, m.lines.length * m.lineH - 8, 4);
      ctx.fill();
      m.lines.forEach((line, li) => {
        drawRichLine(ctx, line, x + 24, y + baselineShift + li * m.lineH, c.heading, theme);
      });
      y += m.height + m.marginBottom;
      continue;
    }

    if (block.type === 'quote') {
      ctx.save();
      ctx.fillStyle = c.quoteBg;
      roundRectPath(ctx, x, y, maxW, m.height, 14);
      ctx.fill();
      ctx.fillStyle = c.quoteBar;
      roundRectPath(ctx, x, y, 9, m.height, 5);
      ctx.fill();
      ctx.restore();

      const baselineShift = Math.round(m.size * 0.96);
      m.lines.forEach((line, li) => {
        drawRichLine(
          ctx,
          line,
          x + m.innerPadX + 6,
          y + m.innerPadY + baselineShift + li * m.lineH,
          c.ink,
          theme
        );
      });
      y += m.height + m.marginBottom;
      continue;
    }

    if (block.type === 'code') {
      ctx.save();
      ctx.fillStyle = c.codeBg;
      roundRectPath(ctx, x, y, maxW, m.height, 16);
      ctx.fill();

      // Header bar
      roundRectPath(ctx, x, y, maxW, m.barH, 16);
      ctx.clip();
      ctx.fillStyle = c.codeHeader;
      ctx.fillRect(x, y, maxW, m.barH);
      ctx.restore();

      const dots = ['#FF5F56', '#FFBD2E', '#27C93F'];
      dots.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x + 26 + i * 22, y + m.barH / 2, 6, 0, Math.PI * 2);
        ctx.fill();
      });

      setFont(ctx, 19, 600, theme.fontMono);
      ctx.fillStyle = '#9BA5AE';
      ctx.textBaseline = 'middle';
      const langLabel = (block.lang || 'code').toUpperCase();
      const lw = ctx.measureText(langLabel).width;
      ctx.fillText(langLabel, x + maxW - 24 - lw, y + m.barH / 2);

      ctx.textBaseline = 'alphabetic';
      setFont(ctx, m.size, 400, theme.fontMono);
      ctx.fillStyle = c.codeInk;
      const baselineShift = Math.round(m.size * 0.96);
      m.lines.forEach((lineStr, li) => {
        ctx.fillText(lineStr, x + m.innerPadX, y + m.barH + m.innerPadY + baselineShift + li * m.lineH);
      });
      y += m.height + m.marginBottom;
      continue;
    }

    if (block.type === 'ul') {
      const baselineShift = Math.round(m.size * 0.96);
      for (const item of m.items) {
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.arc(x + 14, y + Math.round(m.size * 0.65), 7, 0, Math.PI * 2);
        ctx.fill();

        item.lines.forEach((line, li) => {
          drawRichLine(ctx, line, x + 42, y + baselineShift + li * m.lineH, c.ink, theme);
        });
        y += item.height;
      }
      y += m.marginBottom;
      continue;
    }

    if (block.type === 'ol') {
      const baselineShift = Math.round(m.size * 0.96);
      for (const item of m.items) {
        // Numbered pill badge
        ctx.save();
        ctx.fillStyle = c.accentSoft;
        roundRectPath(ctx, x, y + 6, 40, 40, 10);
        ctx.fill();
        ctx.restore();

        setFont(ctx, 22, 800, theme.fontMono);
        ctx.fillStyle = c.accent;
        ctx.textBaseline = 'middle';
        const nw = ctx.measureText(item.index).width;
        ctx.fillText(item.index, x + 20 - nw / 2, y + 26);

        ctx.textBaseline = 'alphabetic';
        item.lines.forEach((line, li) => {
          drawRichLine(ctx, line, x + 56, y + baselineShift + li * m.lineH, c.ink, theme);
        });
        y += item.height;
      }
      y += m.marginBottom;
      continue;
    }

    // Default paragraph
    const baselineShift = Math.round(m.size * 0.96);
    m.lines.forEach((line, li) => {
      drawRichLine(ctx, line, x, y + baselineShift + li * m.lineH, c.ink, theme);
    });
    y += m.height + m.marginBottom;
  }
}

export function canvasToPngUint8Array(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode canvas to PNG'));
        return;
      }
      blob.arrayBuffer().then((buf) => resolve(new Uint8Array(buf))).catch(reject);
    }, 'image/png');
  });
}
