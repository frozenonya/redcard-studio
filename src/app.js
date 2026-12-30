/**
 * RedCard Studio — Main Browser UI Controller
 */

import { CONFIG } from './config.js';
import { PRESETS, RATIOS, THEMES, getPresetById, getThemeById } from './presets.js';
import { paginateMarkdown, renderCardToCanvas, canvasToPngUint8Array } from './renderer.js';
import { createZipBlob } from './zip.js';
import { activateLicense, clearLicense, getStoredLicense } from './license.js';

const STATE = {
  themeId: THEMES[0].id,
  ratio: '3:4',
  autoPaginate: true,
  coverMode: true,
  fontScale: 1,
  tag: PRESETS[0].tag,
  author: PRESETS[0].author,
  slogan: PRESETS[0].slogan,
  license: getStoredLicense(),
  renderedPages: [],
  metrics: null,
  theme: THEMES[0],
};

// DOM References
const el = {
  presetSelect: document.getElementById('preset-select'),
  markdownInput: document.getElementById('markdown-input'),
  ratioDesc: document.getElementById('ratio-desc'),
  ratioButtons: Array.from(document.querySelectorAll('[data-ratio]')),
  themeGrid: document.getElementById('theme-grid'),
  cardTagInput: document.getElementById('card-tag-input'),
  customAuthorInput: document.getElementById('custom-author-input'),
  customSloganInput: document.getElementById('custom-slogan-input'),
  brandingStatusHint: document.getElementById('branding-status-hint'),
  toggleAutoPaginate: document.getElementById('toggle-auto-paginate'),
  toggleCoverMode: document.getElementById('toggle-cover-mode'),
  fontScaleRange: document.getElementById('font-scale-range'),
  fontScaleValue: document.getElementById('font-scale-value'),
  cardCountBadge: document.getElementById('card-count-badge'),
  galleryGrid: document.getElementById('gallery-grid'),
  proPreviewBanner: document.getElementById('pro-preview-banner'),
  proPreviewBannerText: document.getElementById('pro-preview-banner-text'),
  btnBannerUnlock: document.getElementById('btn-banner-unlock'),
  btnOpenProModal: document.getElementById('btn-open-pro-modal'),
  btnPricingUnlock: document.getElementById('btn-pricing-unlock'),
  btnExportFirst: document.getElementById('btn-export-first'),
  btnExportZip: document.getElementById('btn-export-zip'),
  proModal: document.getElementById('pro-modal'),
  btnCloseModal: document.getElementById('btn-close-modal'),
  proStatusBox: document.getElementById('pro-status-box'),
  activeLicenseDisplay: document.getElementById('active-license-display'),
  btnDeactivateLicense: document.getElementById('btn-deactivate-license'),
  licenseForm: document.getElementById('license-form'),
  licenseKeyInput: document.getElementById('license-key-input'),
  licenseFeedback: document.getElementById('license-feedback'),
  btnBuyMianbaoduo: document.getElementById('btn-buy-mianbaoduo'),
  btnBuyGumroad: document.getElementById('btn-buy-gumroad'),
  btnSponsorAfdian: document.getElementById('btn-sponsor-afdian'),
  footerAfdianLink: document.getElementById('footer-afdian-link'),
  supportCopy: document.getElementById('support-copy'),
  toast: document.getElementById('toast'),
};

const measureCanvas = document.createElement('canvas');
const measureCtx = measureCanvas.getContext('2d');
let renderTimer = null;
let toastTimer = null;

function isPro() {
  return Boolean(STATE.license && STATE.license.key);
}

function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.add('visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.classList.remove('visible');
  }, 2600);
}

function sendBeaconEvent(eventName, detail = {}) {
  const endpoint = CONFIG.webhookBeaconUrl;
  if (!endpoint) return;
  try {
    const payload = JSON.stringify({
      event: eventName,
      product: CONFIG.productName,
      timestamp: new Date().toISOString(),
      ...detail,
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon(endpoint, new Blob([payload], { type: 'application/json' }));
    } else {
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Never interrupt user workflow for optional telemetry
  }
}

function isPlaceholderUrl(url) {
  return !url || url.includes('YOUR_');
}

function bindPaymentLink(anchor, url) {
  anchor.href = url;
  anchor.addEventListener('click', (e) => {
    if (!isPlaceholderUrl(url)) return;
    e.preventDefault();
    const msg = '收款商品页正在上架配置中；如已获取体验激活码，可直接在下方输入框粘贴解锁！';
    if (el.proModal.hidden) {
      openProModal(msg);
    } else {
      el.licenseFeedback.textContent = msg;
      el.licenseFeedback.className = 'license-feedback';
      el.licenseKeyInput.focus();
    }
  });
}

function applyConfigLinks() {
  bindPaymentLink(el.btnBuyMianbaoduo, CONFIG.paymentUrls.mianbaoduo);
  bindPaymentLink(el.btnBuyGumroad, CONFIG.paymentUrls.gumroad);
  bindPaymentLink(el.btnSponsorAfdian, CONFIG.paymentUrls.afdian);
  bindPaymentLink(el.footerAfdianLink, CONFIG.paymentUrls.afdian);
  el.btnBuyMianbaoduo.textContent = `面包多购买 ${CONFIG.priceCny}`;
  el.btnBuyGumroad.textContent = `Gumroad 购买 ${CONFIG.priceUsd}`;
  el.btnBannerUnlock.textContent = `立即解锁 ${CONFIG.priceCny}`;
  el.supportCopy.textContent = CONFIG.supportLabel;
}

function populatePresets() {
  el.presetSelect.innerHTML = '';
  for (const preset of PRESETS) {
    const opt = document.createElement('option');
    opt.value = preset.id;
    opt.textContent = preset.name;
    el.presetSelect.appendChild(opt);
  }
}

function renderThemeButtons() {
  el.themeGrid.innerHTML = '';
  const proActive = isPro();

  for (const theme of THEMES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = `theme-btn-${theme.id}`;
    btn.className = `theme-btn${STATE.themeId === theme.id ? ' active' : ''}`;
    btn.dataset.themeId = theme.id;
    btn.setAttribute('aria-pressed', String(STATE.themeId === theme.id));

    const swatch = document.createElement('span');
    swatch.className = 'theme-swatch';
    swatch.style.background = theme.previewBg;
    const dot = document.createElement('span');
    dot.className = 'theme-swatch-dot';
    dot.style.background = theme.previewAccent;
    swatch.appendChild(dot);

    const info = document.createElement('span');
    info.className = 'theme-info';

    const name = document.createElement('span');
    name.className = 'theme-name';
    name.textContent = theme.name;

    const tag = document.createElement('span');
    if (theme.proOnly) {
      tag.className = `theme-tag ${proActive ? 'unlocked' : 'pro'}`;
      tag.textContent = proActive ? 'PRO · 已解锁' : 'PRO · 可预览';
    } else {
      tag.className = 'theme-tag';
      tag.textContent = '免费';
    }

    info.append(name, tag);
    btn.append(swatch, info);
    btn.addEventListener('click', () => {
      STATE.themeId = theme.id;
      renderThemeButtons();
      renderCards();
    });
    el.themeGrid.appendChild(btn);
  }
}

function updateProUiState() {
  const proActive = isPro();

  if (proActive) {
    el.btnOpenProModal.textContent = 'PRO 已激活';
    el.btnOpenProModal.className = 'btn btn-pro-active btn-sm';
    el.brandingStatusHint.textContent = '已解锁去水印与自定义 IP 页脚';
    el.customSloganInput.disabled = false;
    el.proStatusBox.hidden = false;
    el.activeLicenseDisplay.textContent = STATE.license.key;
    el.btnExportZip.textContent = '一键打包全部 (.ZIP)';
  } else {
    el.btnOpenProModal.textContent = '解锁 Pro 买断版';
    el.btnOpenProModal.className = 'btn btn-dark btn-sm';
    el.brandingStatusHint.textContent = 'Pro 解锁专属页脚与去水印';
    el.customSloganInput.disabled = true;
    el.proStatusBox.hidden = true;
    el.btnExportZip.textContent = '一键打包全部 (.ZIP)';
  }

  renderThemeButtons();
  updateProPreviewBanner();
}

function updateProPreviewBanner() {
  const theme = getThemeById(STATE.themeId);
  if (theme.proOnly && !isPro()) {
    el.proPreviewBannerText.textContent = `当前正在预览 Pro 专属主题「${theme.name}」— 解锁 Pro（${CONFIG.priceCny} 终身买断）即可无水印高清导出`;
    el.proPreviewBanner.hidden = false;
  } else {
    el.proPreviewBanner.hidden = true;
  }
}

function getDateStamp() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function downloadSingleCard(pageIndex) {
  const theme = getThemeById(STATE.themeId);
  if (theme.proOnly && !isPro()) {
    openProModal(`「${theme.name}」为 Pro 专属皮肤，激活后即可高清无水印导出。`);
    return;
  }

  const canvas = document.querySelector(`canvas[data-card-index="${pageIndex}"]`);
  if (!canvas) return;

  try {
    const pngBytes = await canvasToPngUint8Array(canvas);
    const filename = `redcard-${String(pageIndex + 1).padStart(2, '0')}.png`;
    triggerBlobDownload(new Blob([pngBytes], { type: 'image/png' }), filename);
    showToast(`已导出 ${filename}（${STATE.metrics.W}×${STATE.metrics.H}）`);
    sendBeaconEvent('export_single', { ratio: STATE.ratio, theme: theme.id });
  } catch (err) {
    console.error(err);
    showToast('导出失败，请重试');
  }
}

async function downloadAllAsZip() {
  if (!isPro()) {
    openProModal(`一键打包全部 ${STATE.renderedPages.length} 张无水印 1080P 套图为 Pro 专属权益。`);
    return;
  }

  const canvases = Array.from(el.galleryGrid.querySelectorAll('canvas'));
  if (canvases.length === 0) return;

  const originalLabel = el.btnExportZip.textContent;
  el.btnExportZip.disabled = true;
  el.btnExportZip.textContent = '正在打包 ZIP...';

  try {
    const files = [];
    for (let i = 0; i < canvases.length; i++) {
      const pngBytes = await canvasToPngUint8Array(canvases[i]);
      files.push({
        name: `redcard-${String(i + 1).padStart(2, '0')}.png`,
        data: pngBytes,
      });
    }
    const zipBlob = createZipBlob(files);
    const zipName = `redcard-cards-${getDateStamp()}.zip`;
    triggerBlobDownload(zipBlob, zipName);
    showToast(`成功打包 ${files.length} 张无水印高清卡片：${zipName}`);
    sendBeaconEvent('export_zip', {
      count: files.length,
      ratio: STATE.ratio,
      theme: STATE.themeId,
    });
  } catch (err) {
    console.error(err);
    showToast('ZIP 打包失败，请尝试单张下载');
  } finally {
    el.btnExportZip.disabled = false;
    el.btnExportZip.textContent = originalLabel;
  }
}

function renderCards() {
  const markdown = el.markdownInput.value;
  const { pages, metrics, theme } = paginateMarkdown(measureCtx, markdown, {
    themeId: STATE.themeId,
    ratio: STATE.ratio,
    autoPaginate: STATE.autoPaginate,
    coverMode: STATE.coverMode,
    fontScale: STATE.fontScale,
  });

  STATE.renderedPages = pages;
  STATE.metrics = metrics;
  STATE.theme = theme;

  el.cardCountBadge.textContent = `共 ${pages.length} 张卡片`;
  el.galleryGrid.innerHTML = '';

  const metaBase = {
    totalPages: pages.length,
    coverMode: STATE.coverMode,
    tag: STATE.tag,
    author: STATE.author,
    slogan: STATE.slogan,
    isPro: isPro(),
  };

  pages.forEach((measuredBlocks, idx) => {
    const item = document.createElement('div');
    item.className = 'card-item';

    const frame = document.createElement('div');
    frame.className = 'card-frame';

    const canvas = document.createElement('canvas');
    canvas.dataset.cardIndex = String(idx);
    canvas.setAttribute('aria-label', `第 ${idx + 1} 张卡片预览，共 ${pages.length} 张`);
    renderCardToCanvas(canvas, measuredBlocks, metrics, theme, { ...metaBase, pageIndex: idx });
    frame.appendChild(canvas);

    const footer = document.createElement('div');
    footer.className = 'card-item-footer';

    const label = document.createElement('span');
    label.className = 'card-index-label';
    label.textContent = `P${String(idx + 1).padStart(2, '0')} · ${metrics.W}×${metrics.H}`;

    const dlBtn = document.createElement('button');
    dlBtn.type = 'button';
    dlBtn.id = `btn-download-card-${idx + 1}`;
    dlBtn.className = 'btn btn-secondary btn-sm';
    dlBtn.textContent = '下载单张 PNG';
    dlBtn.addEventListener('click', () => downloadSingleCard(idx));

    footer.append(label, dlBtn);
    item.append(frame, footer);
    el.galleryGrid.appendChild(item);
  });

  updateProPreviewBanner();
}

function scheduleRender() {
  if (renderTimer) clearTimeout(renderTimer);
  renderTimer = setTimeout(renderCards, 55);
}

function insertAtCursor(before, after = '', placeholder = '') {
  const ta = el.markdownInput;
  const start = ta.selectionStart ?? ta.value.length;
  const end = ta.selectionEnd ?? ta.value.length;
  const selected = ta.value.slice(start, end) || placeholder;
  const replacement = `${before}${selected}${after}`;
  ta.setRangeText(replacement, start, end, 'end');
  ta.focus();
  scheduleRender();
}

function openProModal(hintText = '') {
  el.licenseFeedback.textContent = hintText;
  el.licenseFeedback.className = 'license-feedback';
  el.proModal.hidden = false;
  document.body.style.overflow = 'hidden';
  if (!isPro()) {
    setTimeout(() => el.licenseKeyInput.focus(), 40);
  }
}

function closeProModal() {
  el.proModal.hidden = true;
  document.body.style.overflow = '';
}

function bindEvents() {
  el.presetSelect.addEventListener('change', (e) => {
    const preset = getPresetById(e.target.value);
    el.markdownInput.value = preset.content;
    el.cardTagInput.value = preset.tag;
    el.customAuthorInput.value = preset.author;
    el.customSloganInput.value = preset.slogan;
    STATE.tag = preset.tag;
    STATE.author = preset.author;
    STATE.slogan = preset.slogan;
    renderCards();
    showToast(`已载入模板：${preset.name}`);
  });

  el.markdownInput.addEventListener('input', scheduleRender);

  el.cardTagInput.addEventListener('input', (e) => {
    STATE.tag = e.target.value;
    scheduleRender();
  });
  el.customAuthorInput.addEventListener('input', (e) => {
    STATE.author = e.target.value;
    scheduleRender();
  });
  el.customSloganInput.addEventListener('input', (e) => {
    STATE.slogan = e.target.value;
    scheduleRender();
  });

  el.ratioButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      STATE.ratio = btn.dataset.ratio;
      el.ratioButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-checked', String(active));
      });
      el.ratioDesc.textContent = RATIOS[STATE.ratio].description;
      renderCards();
    });
  });

  el.toggleAutoPaginate.addEventListener('change', (e) => {
    STATE.autoPaginate = e.target.checked;
    renderCards();
  });
  el.toggleCoverMode.addEventListener('change', (e) => {
    STATE.coverMode = e.target.checked;
    renderCards();
  });
  el.fontScaleRange.addEventListener('input', (e) => {
    STATE.fontScale = Number.parseFloat(e.target.value);
    el.fontScaleValue.textContent = `${Math.round(STATE.fontScale * 100)}%`;
    scheduleRender();
  });

  // Formatting toolbar
  document.getElementById('tool-h1').addEventListener('click', () => insertAtCursor('\n# ', '\n', '输入封面大标题'));
  document.getElementById('tool-h2').addEventListener('click', () => insertAtCursor('\n## ', '\n', '输入小节标题'));
  document.getElementById('tool-highlight').addEventListener('click', () => insertAtCursor('==', '==', '荧光重点金句'));
  document.getElementById('tool-bold').addEventListener('click', () => insertAtCursor('**', '**', '加粗文本'));
  document.getElementById('tool-quote').addEventListener('click', () => insertAtCursor('\n> ', '\n', '输入引用金句'));
  document.getElementById('tool-code').addEventListener('click', () =>
    insertAtCursor('\n```text\n', '\n```\n', '粘贴提示词或代码')
  );
  document.getElementById('tool-break').addEventListener('click', () => insertAtCursor('\n\n---\n\n'));

  // Export buttons
  el.btnExportFirst.addEventListener('click', () => downloadSingleCard(0));
  el.btnExportZip.addEventListener('click', downloadAllAsZip);

  // Modal triggers
  el.btnOpenProModal.addEventListener('click', () => openProModal());
  el.btnPricingUnlock.addEventListener('click', () => openProModal());
  el.btnBannerUnlock.addEventListener('click', () => openProModal());
  el.btnCloseModal.addEventListener('click', closeProModal);
  el.proModal.addEventListener('click', (e) => {
    if (e.target === el.proModal) closeProModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !el.proModal.hidden) closeProModal();
  });

  // License activation
  el.licenseForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = activateLicense(el.licenseKeyInput.value);
    if (!res.ok) {
      el.licenseFeedback.textContent = res.error;
      el.licenseFeedback.className = 'license-feedback error';
      return;
    }
    STATE.license = res.license;
    el.licenseFeedback.textContent = '激活成功！已解锁全部 8 套皮肤、无水印高清导出与一键 ZIP 打包。';
    el.licenseFeedback.className = 'license-feedback success';
    el.licenseKeyInput.value = '';
    updateProUiState();
    renderCards();
    showToast('欢迎加入 RedCard Studio Pro');
    sendBeaconEvent('pro_activated', { product: CONFIG.productName });
  });

  el.btnDeactivateLicense.addEventListener('click', () => {
    clearLicense();
    STATE.license = null;
    updateProUiState();
    renderCards();
    el.licenseFeedback.textContent = '已在当前设备解除 Pro 激活状态。';
    el.licenseFeedback.className = 'license-feedback';
    showToast('已恢复为免费体验版');
  });
}

function init() {
  applyConfigLinks();
  populatePresets();

  const initialPreset = PRESETS[0];
  el.markdownInput.value = initialPreset.content;
  el.cardTagInput.value = initialPreset.tag;
  el.customAuthorInput.value = initialPreset.author;
  el.customSloganInput.value = initialPreset.slogan;

  updateProUiState();
  bindEvents();
  renderCards();
  sendBeaconEvent('page_view');
}

init();
