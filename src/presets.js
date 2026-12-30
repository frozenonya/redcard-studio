/**
 * RedCard Studio — Curated Editorial Themes (3 Free + 5 Pro) & Preset Templates
 */

export const RATIOS = {
  '3:4': {
    id: '3:4',
    label: '3:4 小红书',
    width: 1080,
    height: 1440,
    description: '1080×1440 黄金图文比例',
  },
  '1:1': {
    id: '1:1',
    label: '1:1 朋友圈',
    width: 1080,
    height: 1080,
    description: '1080×1080 方图 / 次条封面',
  },
  '9:16': {
    id: '9:16',
    label: '9:16 竖版海报',
    width: 1080,
    height: 1920,
    description: '1080×1920 抖音图文 / 快手 / 视频号',
  },
};

export const THEMES = [
  // ---------- FREE THEMES (3) ----------
  {
    id: 'apple-memo',
    name: '备忘录手记',
    badge: '免费',
    proOnly: false,
    variant: 'memo',
    previewBg: '#FBF9F3',
    previewAccent: '#D97706',
    previewInk: '#1F1D1A',
    colors: {
      outerBg: '#EFECE3',
      cardBg: '#FBF9F3',
      border: '#E5DEC9',
      ink: '#1F1D1A',
      heading: '#161411',
      muted: '#7D7466',
      accent: '#D97706',
      accentSoft: 'rgba(217, 119, 6, 0.14)',
      highlightBg: '#FDE68A',
      highlightInk: '#1F1D1A',
      quoteBg: '#F4EFE1',
      quoteBar: '#D97706',
      codeBg: '#26231F',
      codeHeader: '#1C1A17',
      codeInk: '#F5F0E6',
      inlineCodeBg: '#EDE7D7',
      inlineCodeInk: '#92400E',
      divider: '#E6DFCE',
      watermark: 'rgba(100, 92, 78, 0.62)',
    },
    fontSans: '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    fontDisplay: '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    fontMono: '"JetBrains Mono", "SFMono-Regular", Consolas, Menlo, monospace',
  },
  {
    id: 'swiss-editorial',
    name: '极简杂志白',
    badge: '免费',
    proOnly: false,
    variant: 'editorial',
    previewBg: '#FFFFFF',
    previewAccent: '#D63626',
    previewInk: '#171614',
    colors: {
      outerBg: '#EAE6DE',
      cardBg: '#FFFFFF',
      border: '#DED9CE',
      ink: '#22201D',
      heading: '#11100E',
      muted: '#6E685F',
      accent: '#D63626',
      accentSoft: 'rgba(214, 54, 38, 0.08)',
      highlightBg: '#FFE0DC',
      highlightInk: '#7F1D1D',
      quoteBg: '#F7F5F0',
      quoteBar: '#D63626',
      codeBg: '#1C1B19',
      codeHeader: '#141312',
      codeInk: '#F2EFE9',
      inlineCodeBg: '#F2EFE9',
      inlineCodeInk: '#B91C1C',
      divider: '#E8E3D9',
      watermark: 'rgba(100, 95, 86, 0.60)',
    },
    fontSans: '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    fontDisplay: '"Noto Serif SC", "Songti SC", "PingFang SC", Georgia, serif',
    fontMono: '"JetBrains Mono", "SFMono-Regular", Consolas, Menlo, monospace',
  },
  {
    id: 'ivory-highlight',
    name: '奶油知识卡',
    badge: '免费',
    proOnly: false,
    variant: 'ivory',
    previewBg: '#F5EFE6',
    previewAccent: '#B45309',
    previewInk: '#231F1D',
    colors: {
      outerBg: '#E7DDD0',
      cardBg: '#F8F2E8',
      border: '#E1D4C2',
      ink: '#2B2521',
      heading: '#1B1613',
      muted: '#7E7062',
      accent: '#B45309',
      accentSoft: 'rgba(180, 83, 9, 0.11)',
      highlightBg: '#FDE047',
      highlightInk: '#1F1A14',
      quoteBg: '#EFE6D7',
      quoteBar: '#B45309',
      codeBg: '#27231F',
      codeHeader: '#1D1A17',
      codeInk: '#F7F2E8',
      inlineCodeBg: '#E9DFCF',
      inlineCodeInk: '#92400E',
      divider: '#E1D5C4',
      watermark: 'rgba(110, 96, 80, 0.64)',
    },
    fontSans: '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    fontDisplay: '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    fontMono: '"JetBrains Mono", "SFMono-Regular", Consolas, Menlo, monospace',
  },

  // ---------- PRO THEMES (5) — Note: strictly NO purple/violet on dark ----------
  {
    id: 'obsidian-code',
    name: '暗黑极客风',
    badge: 'PRO',
    proOnly: true,
    variant: 'dark-code',
    previewBg: '#131619',
    previewAccent: '#10B981',
    previewInk: '#ECEFF1',
    colors: {
      outerBg: '#0D1012',
      cardBg: '#161A1E',
      border: '#283037',
      ink: '#D5DCE1',
      heading: '#F5F7F8',
      muted: '#8A96A0',
      accent: '#10B981',
      accentSoft: 'rgba(16, 185, 129, 0.14)',
      highlightBg: '#F59E0B',
      highlightInk: '#111417',
      quoteBg: '#1E2429',
      quoteBar: '#10B981',
      codeBg: '#0E1114',
      codeHeader: '#090B0D',
      codeInk: '#E2F5EC',
      inlineCodeBg: '#232A30',
      inlineCodeInk: '#34D399',
      divider: '#252D34',
      watermark: 'rgba(160, 173, 184, 0.56)',
    },
    fontSans: '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    fontDisplay: '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    fontMono: '"JetBrains Mono", "SFMono-Regular", Consolas, Menlo, monospace',
  },
  {
    id: 'rednote-poster',
    name: '爆款大字报',
    badge: 'PRO',
    proOnly: true,
    variant: 'poster',
    previewBg: '#C82829',
    previewAccent: '#FAF7F2',
    previewInk: '#1F1B18',
    colors: {
      outerBg: '#C82829',
      cardBg: '#FAF7F2',
      border: '#B91C1C',
      bannerBg: '#C82829',
      bannerInk: '#FFFFFF',
      ink: '#221E1B',
      heading: '#14110F',
      muted: '#7B6F65',
      accent: '#C82829',
      accentSoft: 'rgba(200, 40, 41, 0.10)',
      highlightBg: '#FEE2E2',
      highlightInk: '#991B1B',
      quoteBg: '#F3EEE6',
      quoteBar: '#C82829',
      codeBg: '#1F1C1A',
      codeHeader: '#151311',
      codeInk: '#FAF4EB',
      inlineCodeBg: '#EFE7DC',
      inlineCodeInk: '#B91C1C',
      divider: '#E6DDD0',
      watermark: 'rgba(120, 102, 88, 0.62)',
    },
    fontSans: '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    fontDisplay: '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    fontMono: '"JetBrains Mono", "SFMono-Regular", Consolas, Menlo, monospace',
  },
  {
    id: 'forest-journal',
    name: '松烟墨绿志',
    badge: 'PRO',
    proOnly: true,
    variant: 'framed',
    previewBg: '#182B26',
    previewAccent: '#C59B38',
    previewInk: '#F4F0E8',
    colors: {
      outerBg: '#182B26',
      cardBg: '#F4F0E8',
      border: '#C59B38',
      ink: '#1E2A26',
      heading: '#12201C',
      muted: '#61706B',
      accent: '#1E5245',
      accentGold: '#C59B38',
      accentSoft: 'rgba(197, 155, 56, 0.18)',
      highlightBg: '#EAD8A6',
      highlightInk: '#12201C',
      quoteBg: '#EAE3D6',
      quoteBar: '#C59B38',
      codeBg: '#162520',
      codeHeader: '#0F1B17',
      codeInk: '#EEF2EE',
      inlineCodeBg: '#E3DCCF',
      inlineCodeInk: '#1B4B3F',
      divider: '#D9D1C1',
      watermark: 'rgba(65, 82, 76, 0.62)',
    },
    fontSans: '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    fontDisplay: '"Noto Serif SC", "Songti SC", "STSong", Georgia, serif',
    fontMono: '"JetBrains Mono", "SFMono-Regular", Consolas, Menlo, monospace',
  },
  {
    id: 'morandi-sage',
    name: '莫兰迪青灰',
    badge: 'PRO',
    proOnly: true,
    variant: 'sage',
    previewBg: '#E3EAE4',
    previewAccent: '#C85A32',
    previewInk: '#222E26',
    colors: {
      outerBg: '#D4DFD6',
      cardBg: '#EFF4F0',
      border: '#C6D3C8',
      ink: '#26332A',
      heading: '#17211A',
      muted: '#617266',
      accent: '#C85A32',
      accentSoft: 'rgba(200, 90, 50, 0.12)',
      highlightBg: '#F6DAC9',
      highlightInk: '#6E2A12',
      quoteBg: '#E3EBE4',
      quoteBar: '#C85A32',
      codeBg: '#1D2620',
      codeHeader: '#141B16',
      codeInk: '#E8F0EA',
      inlineCodeBg: '#DCE5DD',
      inlineCodeInk: '#A3411E',
      divider: '#CFDAD1',
      watermark: 'rgba(84, 100, 89, 0.62)',
    },
    fontSans: '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    fontDisplay: '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    fontMono: '"JetBrains Mono", "SFMono-Regular", Consolas, Menlo, monospace',
  },
  {
    id: 'newspaper-press',
    name: '复古报刊亭',
    badge: 'PRO',
    proOnly: true,
    variant: 'newspaper',
    previewBg: '#EDE6D8',
    previewAccent: '#1C1A17',
    previewInk: '#1C1A17',
    colors: {
      outerBg: '#DED5C2',
      cardBg: '#EFE8DA',
      border: '#1C1A17',
      ink: '#24211D',
      heading: '#12100D',
      muted: '#665E51',
      accent: '#8B261D',
      accentSoft: 'rgba(139, 38, 29, 0.10)',
      highlightBg: '#DFD2B5',
      highlightInk: '#12100D',
      quoteBg: '#E6DEC9',
      quoteBar: '#1C1A17',
      codeBg: '#1E1C19',
      codeHeader: '#141210',
      codeInk: '#EFE8DA',
      inlineCodeBg: '#E2D8C3',
      inlineCodeInk: '#7A1F17',
      divider: '#BFB5A0',
      watermark: 'rgba(72, 66, 56, 0.65)',
    },
    fontSans: '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    fontDisplay: '"Noto Serif SC", "Songti SC", "STSong", Georgia, serif',
    fontMono: '"JetBrains Mono", "SFMono-Regular", Consolas, Menlo, monospace',
  },
];

export const PRESETS = [
  {
    id: 'xiaohongshu-guide',
    name: '小红书干货清单（默认示例）',
    tag: '效率工具 · 实操复盘',
    author: '@红卡工坊',
    slogan: '每天分享一个省下 1 小时的工具',
    content: `# 别再手排图文了！3 步把长文秒变爆款卡片

做自媒体最耗时间的从来不是写内容，而是把一段文字一页一页复制进设计软件里调整字号、对齐和留白。

今天分享一套 ==10 秒自动分页出图== 的极简工作流：

## 01 先写纯文本，别管排版

打开任意文档写下你的核心观点，用 \`#\` 标记大标题，用 \`##\` 标记小节，需要重点强调的句子用双等号包起来就行。

> 读者划过一篇笔记只给你 0.8 秒：封面标题够大、正文重点有荧光笔高亮、段落之间有呼吸感，收藏率立刻翻倍。

## 02 一键套用高审美皮肤

- **备忘录手记**：适合干货复盘、副业思考和避坑清单
- **极简杂志白**：适合职场方法论、产品经理拆解与读书笔记
- **暗黑极客风**：自带 macOS 代码窗口，写 AI 提示词超高级

---

## 03 导出套图，零多余步骤

1. 检查每张卡片的节奏，想强制换页就在文本里打一行 \`---\`
2. 免费版支持直接导出单张 1080P 高清图，打开手机就能发
3. 需要整套批量打包时，一键导出为 ZIP 压缩包，==省下 90% 的排版苦力时间==

## 给日更博主的 3 条避坑建议

- 单张卡片字数尽量控制在 **120～180 字**，宁可多一页也别密密麻麻
- 每一页最多保留 ==1 处高亮金句==，重点太多等于没有重点
- 固定使用同一套主题色和页脚署名，让粉丝一眼记住你的个人 IP

如果这套流程帮到了你，记得先收藏起来慢慢用！`,
  },
  {
    id: 'ai-prompt-code',
    name: 'AI 提示词与代码卡片',
    tag: 'AI 工作流 · Prompt 模板',
    author: '@独立开发者笔记',
    slogan: '把复杂技术讲给普通人听',
    content: `# 用 1 段提示词让 AI 帮你写高转化小红书文案

很多人觉得 AI 写的笔记「一股翻译腔」，问题不在模型，而在你没给它 ==结构约束和口语化范例==。

直接复制下面这段系统提示词，套用前把括号替换成你的主题：

\`\`\`prompt
角色：你是一位粉丝 10w+ 的垂直领域小红书编辑。
任务：把我的原始笔记改写为 5 张图文卡片。
规则：
1. 每张不超过 130 字，短句为主，多用换行。
2. 严禁出现"首先、其次、总而言之"等书面词。
3. 为每张卡片提炼 1 句加粗金句。
主题：【在这里填入你的笔记主题】
\`\`\`

---

## 实测对比：加上这 2 句收藏率暴涨

- 增加 **具体数字与对比场景**（如「从 2 小时缩短到 10 秒」）
- 结尾留一个低门槛提问，例如 ==「你平时做图最头疼哪一步？」==

## 极简自动化脚本片段

当你整理好 10 篇草稿后，还可以用一行命令统计字数并检查敏感词：

\`\`\`bash
# 统计草稿目录每篇 Markdown 的字数
wc -m drafts/*.md | sort -n
\`\`\`

> 工具永远只是放大器，把你真实踩过的坑写清楚，才是最稀缺的内容资产。`,
  },
  {
    id: 'career-quotes',
    name: '职场清醒金句套图',
    tag: '每日清醒 · 认知升级',
    author: '@松烟读书',
    slogan: '慢慢变富，保持清醒',
    content: `# 给焦虑的年轻人：6 句越早懂越省力的职场真相

不需要鸡汤，只需要把 ==耗损你能量的小事== 逐一砍掉。

右滑查看完整 5 张卡片，建议收藏常看。

---

## 01 / 关于忙碌

> 低水平的勤奋，是用战术上的疲惫，来掩盖战略上的偷懒。

下班前花 5 分钟写下明天最重要的 **1 件事**，比一口气列 15 条待办列表有用十倍。

---

## 02 / 关于汇报

不要把领导当成老师去「交作业」，要把自己当成合伙人去 **给结论、给选项、给风险**。

- 先说结果：项目已上线，转化率提升 ==23%==
- 再说问题：目前卡在渠道预算确认
- 最后给方案：建议采用 A 方案小范围测试

---

## 03 / 关于副业与杠杆

打工卖的是 **同一份时间**，数字产品卖的是 ==可以被复制 10,000 次的价值==。

哪怕每个月只多出第一笔 ¥3,000 的被动收入，你面对世界时也会多一份从容的底气。`,
  },
];

export function getThemeById(id) {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}

export function getPresetById(id) {
  return PRESETS.find((p) => p.id === id) || PRESETS[0];
}
