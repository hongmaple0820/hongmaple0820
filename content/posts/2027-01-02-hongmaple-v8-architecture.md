---
title: "从 11 个节日展厅回归克制：HongMaple v8 个人工作室架构笔记"
titleEn: "Returning to Restraint: HongMaple v8 Studio Architecture Notes"
date: "2027-01-02"
category: "工程架构"
tags: ["Vite", "React", "Three.js", "Markdown", "个人站"]
series: "HongMaple v8 构建手记"
seriesOrder: 1
featured: true
summary: "为什么砍掉 9 套节日场景与烟花音效，只留下 4K 物理地球仪与 14 星作品星图，并用编译期 Shiki、双轨 Markdown 与 Giscus 重建个人旗舰站。"
summaryEn: "Why I retired nine seasonal themes and synthetic fireworks, preserved the 4K Earth Globe and 14-star constellation, and rebuilt my studio around build-time Markdown and Giscus."
---

在做上一版主页时，我一度沉迷于给每个节假日单独写一套 Three.js 场景：枫树、圣诞极光、春节宫灯、端午龙舟、多弹型拖尾烟花，甚至还用 WebAudio 手搓了整套合成声景。

从技术试验的角度看，它确实够热闹；但退后一步重新审视，它反而掩盖了一个独立开发者个人站最该有的灵魂——**清晰的作品档案、可持续写作的博客、克制的视觉秩序，以及能真正展开对话的交流闭环**。

> [!note] 本次重构的核心边界
> 开源社区主站继续留在 `scale-os.hongmaple.top`，本仓库聚焦于个人数字工作室与技术博客（`blog.hongmaple.top`）。作品清单保持单源同步，避免两头维护。

## 为什么选择编译期 Markdown 管线

很多人把博客搭得很华丽，最后却因为“写文章太麻烦”而慢慢长草。对我而言，最顺手的写作流永远是本地编辑器（VS Code 或 Obsidian）直接写 `content/posts/*.md`，保存后一条 `git push` 自动上线。

因此 v8 放弃了在浏览器里动态解析 Markdown 和加载高亮器的做法，改为在构建期通过 `scripts/build-content.mjs` 一次性完成编译：

```mermaid
flowchart LR
  A["Obsidian / VS Code\ncontent/posts/*.md\ncontent/moments/*.md"] --> B["build-content.mjs\nGray-Matter + Marked + Shiki"]
  B --> C["src/generated/content.json\n正文 HTML · TOC · 全文检索语料"]
  B --> D["public/rss.xml\npublic/sitemap.xml"]
  C --> E["Vite + React SPA\n零运行时高亮开销 · 跨页音乐不断播"]
```

这样带来三个直接收益：

1. **零运行时代码高亮开销**：Shiki 在 Node 构建期直接输出带 `--shiki-dark` 与 `--shiki-light` 双 CSS 变量的静态 HTML，切换深色曜石蓝与暖纸白主题时零闪烁、零 WASM 体积。
2. **原生兼容 Obsidian 写作习惯**：直接支持 `> [!note]`、`> [!tip]`、`> [!warning]` 等 Callout 语法，以及带文件名的代码块与 Mermaid 架构图。
3. **双轨写作降低心理门槛**：深度架构文章放进 `content/posts/`，日常构建日志、灵感碎片和版本随记放进 `content/moments/`，不用为了三句话硬凑一篇长文。

> [!tip] 双主题 Shiki CSS 切换技巧
> 构建期配置 `defaultColor: false`，让 Shiki 同时输出明暗两套颜色变量，前端只需要两行 CSS 就能实现零重渲染换肤。

```css title="src/styles/content.css"
:root[data-theme="dark"] .shiki,
:root[data-theme="dark"] .shiki span {
  color: var(--shiki-dark) !important;
  background-color: transparent !important;
}

:root[data-theme="light"] .shiki,
:root[data-theme="light"] .shiki span {
  color: var(--shiki-light) !important;
  background-color: transparent !important;
}
```

## 3D 资产的克制复用与显存治理

砍掉 9 套低质节日场景不代表放弃 3D，而是把算力和注意力留给真正耐看的两个核心资产：

- **4K 物理 3D 地球仪**：保留实时太阳晨昏线、1024 动态矢量瓦片（24× 城市缩放不糊）与独立光效开关，并新增东八区构建坐标脉冲，让地球仪成为个人叙事的一部分。
- **14 星双环作品星图**：不再强行作为首页入口，而是收进作品展厅的「3D 星图视图」切换项；默认展示高可读性的 Editorial 卡片墙，想玩 3D 时一键切入。

同时，我们在 React 宿主组件里加了严格的性能护栏：

```ts title="src/components/GlobeStage.tsx"
const io = new IntersectionObserver(
  entries => {
    inViewport = entries[0]?.isIntersecting ?? true;
  },
  { threshold: 0.05 }
);

// 滚离首屏或切换浏览器标签页时自动暂停 WebGL 渲染循环
const tick = (now: number) => {
  rafId = requestAnimationFrame(tick);
  if (!pageVisible || (!inViewport && !fsRef.current)) {
    lastT = now;
    return;
  }
  renderer.render(scene, camera);
};
```

> [!warning] WebGL 组件卸载时的常见内存泄漏
> 单页应用切页时如果只销毁 `renderer` 而不手动 `dispose()` 4K CanvasTexture、ShaderMaterial 和 BufferGeometry，在多次来回切换后显存会持续攀升。我们在 `disposeGlobeWorld` 与 `disposeStarMapWorld` 中对所有纹理与子网格做了递归回收。

## 零运维互动闭环

评论区与留言板统一接入基于 GitHub Discussions 的 **Giscus**：

| 场景 | 映射方式 | 优势 |
| --- | --- | --- |
| 文章底部评论 | `pathname` 自动匹配 | 每篇新文章首次互动自动建串，无需手动维护映射表 |
| 独立留言板 | 专属 `Guestbook` 分类 | 独立空间沉淀访客对话，零数据库、零垃圾广告 |
| 主题与语言 | `postMessage` 实时同步 | 切换站内深浅色与中英文时，评论区同步变色与切语 |

下一步（阶段 3），我们会在同域下接入轻量 Cloudflare Worker，把网易云全网搜歌/歌单播放器与神经语音导览收进统一的 `AudioBus` 音频总线，同时把零 Cookie 双源实时访问统计与 GitHub 开源生态数据合流到 `/stats` 数据看板。
