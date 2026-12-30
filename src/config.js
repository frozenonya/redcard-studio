/**
 * RedCard Studio — Centralized Monetization & Telemetry Config
 *
 * Replace the placeholder URLs below with your real product links after
 * reviewing docs/marketing/mianbaoduo-gumroad-listing.md.
 */

export const CONFIG = {
  productName: 'RedCard Studio',
  productTagline: '自媒体爆款图文卡片自动分页工作台',
  version: '1.0.0',

  // Pricing display
  priceCny: '¥19.9',
  priceCnyOriginal: '¥39.9',
  priceUsd: '$9',

  // Payment / distribution links (replace with your live links once bound)
  paymentUrls: {
    mianbaoduo: 'https://mbd.pub/o/bread/YOUR_PRODUCT_ID',
    gumroad: 'https://yourname.gumroad.com/l/redcard-studio-pro',
    afdian: 'https://afdian.com/a/YOUR_AFDIAN_HANDLE',
  },

  // Optional Cloudflare Worker beacon endpoint for traffic/export milestone alerts
  // Leave empty ('') for strict zero-network-request offline mode.
  webhookBeaconUrl: '',

  // Support / feedback contact shown in modal footer
  supportLabel: '自动秒发激活码 · 后续新主题免费更新',
};
