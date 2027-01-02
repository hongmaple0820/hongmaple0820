export type Lang = "zh" | "en";
export type Theme = "dark" | "light";
export type RoutePath = "/" | "/works" | "/blog" | "/moments" | "/guestbook" | "/stats";

export const COPY = {
  zh: {
    brand: "鸿枫",
    brandSub: "STUDIO",
    nav: {
      home: "首页",
      works: "作品",
      blog: "博客",
      moments: "随笔",
      guestbook: "留言板",
      stats: "数据",
      community: "开源社区"
    },
    nowBar: {
      live: "NOW / LAB",
      latestCommit: "最新脉冲",
      release: "最新发布",
      locate: "定位地球仪"
    },
    hero: {
      kicker: "独立开发者 · 开源作者 · 个人数字工作室",
      titleLine1: "把工程做成作品，",
      titleLine2: "让想法在光里留下来。",
      desc: "长期深耕 AI Agent 工程治理、本地优先工作站与交互式 Web 产品。这里是我的个人博客、作品档案与 4K 实时物理地球仪舞台。",
      ctaWorks: "浏览 14 件作品",
      ctaGlobe: "全屏探索地球仪",
      ctaCommunity: "前往开源社区主站",
      metrics: {
        contributions: "年度真实提交",
        stars: "开源星标",
        works: "代表作品",
        repos: "公开仓库"
      }
    },
    globe: {
      badge: "4K PHYSICAL EARTH · 实时太阳晨昏线",
      narrativeHint: "脉冲锚点：当前东八区构建坐标",
      hint: "拖拽 360° 旋转 · 滚轮/双击放大至 24× · 右键拖拽低空俯瞰 · 点击地表探测",
      fullscreen: "全屏探索",
      exitFullscreen: "退出全屏",
      optics: "光效开关",
      tilt: "低空俯瞰",
      solar: "晨昏快进",
      tour: "七城巡航",
      stopTour: "停止巡航",
      reset: "重置视角",
      locatePulse: "飞往脉冲",
      layers: {
        daynight: "昼夜实景",
        hdtopo: "山川地貌",
        orbits: "星轨航线",
        wind: "大气风场"
      },
      lod: {
        global: "全球",
        terrain: "山川",
        region: "流域",
        city: "城市特写"
      },
      opticsPanel: {
        kicker: "DISPLAY & OPTICS",
        title: "清晰度与光效开关",
        lighting: "光照模式",
        daynight: "昼夜实景",
        daylight: "纯白昼高清",
        night: "纯夜场灯光",
        switches: "元素独立开关",
        lights: "城市灯光",
        clouds: "大气云层",
        atmosphere: "光晕星云",
        orbits: "星轨航线",
        labels: "地名标牌",
        borders: "国界经纬",
        presets: "一键方案",
        cleanHd: "纯净高清",
        nightGlow: "星夜灯火",
        balanced: "默认平衡",
        landmarks: "高清直达"
      },
      probe: {
        title: "地表坐标探测",
        solarTime: "地方太阳时",
        zoomIn: "拉近至此点",
        openWork: "查看作品详情",
        distanceTo: (name: string, km: number) => `距 ${name} 约 ${km} km`
      },
      fallbackTitle: "当前环境未启用 WebGL 渲染",
      fallbackDesc: "已切换至轻量静态说明模式；使用支持硬件加速的现代浏览器即可体验 4K 24× 矢量地球仪。"
    },
    homeSections: {
      featuredKicker: "SELECTED WORKS",
      featuredTitle: "旗舰开源与在线作品",
      featuredMore: "查看全部 14 件与 3D 星图",
      writingKicker: "DUAL-TRACK WRITING",
      writingTitle: "工程文章与随笔动态流",
      writingSub: "本地 Markdown 写作流（VS Code / Obsidian → git push 自动上线），兼顾长文沉淀与轻量记录。",
      postsTrack: "工程长文",
      postsDesc: "架构复盘、AI Agent 治理、Rust/Tauri 实践，支持 Callout、代码高亮与目录联动。",
      momentsTrack: "随笔微记录",
      momentsDesc: "研发日志、灵感碎片与版本迭代随记，保持站点长期的鲜活脉搏。",
      stage2Tag: "阶段 2 交付",
      exploreBlog: "查看博客规划",
      exploreMoments: "查看随笔规划"
    },
    works: {
      kicker: "PORTFOLIO ARCHIVE · 14 WORKS",
      title: "作品展厅",
      subtitle: "7 件开源核心基础设施与 7 件在线交互产品，数据与 scale-os.hongmaple.top 保持单源同步。",
      viewCards: "画廊卡片",
      viewStarMap: "3D 星图视图",
      filterAll: "全部 (14)",
      filterFlagship: "开源旗舰 (7)",
      filterOnline: "在线应用 (7)",
      flagshipBadge: "开源旗舰 · 内环",
      onlineBadge: "在线应用 · 外环",
      openSite: "在线体验",
      openSource: "源代码",
      details: "查看详情",
      locateGlobe: "在 3D 地球仪定位",
      starHint: "360° 拖拽旋转双环星图 · 滚轮缩放 · 点击任意星体或标签打开详情",
      innerOrbit: "内环 · 7 开源旗舰",
      outerOrbit: "外环 · 7 在线应用",
      resetStarMap: "重置星图视角"
    },
    cmd: {
      placeholder: "搜索作品、页面或快捷命令… (ESC 关闭)",
      empty: "未找到匹配项，试试输入作品名或「地球仪」「主题」",
      groups: {
        actions: "快捷操作",
        pages: "站点导航",
        works: "全部作品 (14)"
      },
      actions: {
        toggleTheme: "切换深色 / 暖纸白主题",
        toggleLang: "切换中文 / English 界面",
        globeFs: "全屏打开 4K 3D 地球仪",
        starMap: "进入 14 星 3D 作品星图",
        locatePulse: "飞往地球仪当前构建脉冲",
        openCommunity: "访问开源社区主站 scale-os.hongmaple.top"
      }
    },
    roadmap: {
      blog: {
        kicker: "STAGE 2 · STATIC BLOG ENGINE",
        title: "工程博客",
        desc: "正在按阶段 2 施工：本地 content/posts/*.md 静态编译管线，原生支持 Obsidian Callout、Shiki 双主题代码高亮、Mermaid 架构图、右侧联动 TOC、全文检索、RSS 订阅与 Giscus 评论。"
      },
      moments: {
        kicker: "STAGE 2 · MICRO-MOMENTS STREAM",
        title: "随笔与构建动态流",
        desc: "正在按阶段 2 施工：轻量时间轴微记录流（content/moments/），支持按标签过滤、代码/图片速记，与工程长文组成双轨写作体系。"
      },
      guestbook: {
        kicker: "STAGE 2 · GISCUS GUESTBOOK",
        title: "访客留言板",
        desc: "正在按阶段 2 施工：纯零运维 Giscus（GitHub Discussions）独立留言空间，实时同步深浅色与中英语言，无需独立数据库。"
      },
      stats: {
        kicker: "STAGE 3 · OPEN SOURCE & UMAMI TELEMETRY",
        title: "开源生态与站点数据看板",
        desc: "正在按阶段 3 施工：汇总真实 GitHub 提交热力图、语言占比、仓库星标排行，以及通过 Cloudflare Worker 代理的 Umami 隐私友好访问曲线。"
      },
      backHome: "返回首页 3D 地球仪",
      browseWorks: "浏览作品展厅"
    },
    footer: {
      tagline: "HongMaple v8 · Editorial Studio · 个人站与博客",
      shortcut: "按 Cmd / Ctrl + K 打开全局命令面板"
    }
  },
  en: {
    brand: "HongMaple",
    brandSub: "STUDIO",
    nav: {
      home: "Home",
      works: "Works",
      blog: "Blog",
      moments: "Moments",
      guestbook: "Guestbook",
      stats: "Stats",
      community: "Open Source Hub"
    },
    nowBar: {
      live: "NOW / LAB",
      latestCommit: "Latest pulse",
      release: "Latest release",
      locate: "Locate on globe"
    },
    hero: {
      kicker: "INDEPENDENT DEVELOPER · OPEN SOURCE AUTHOR · DIGITAL STUDIO",
      titleLine1: "Engineering crafted",
      titleLine2: "into lasting work.",
      desc: "Focused on AI Agent governance, local-first workstations, and interactive web products. This is my personal studio, writing archive, and 4K physical Earth stage.",
      ctaWorks: "Explore 14 Works",
      ctaGlobe: "Fullscreen 3D Globe",
      ctaCommunity: "Open Source Hub",
      metrics: {
        contributions: "Yearly Commits",
        stars: "GitHub Stars",
        works: "Shipped Works",
        repos: "Public Repos"
      }
    },
    globe: {
      badge: "4K PHYSICAL EARTH · LIVE UTC TERMINATOR",
      narrativeHint: "Pulse anchor: UTC+8 active build coordinates",
      hint: "Drag 360° · Scroll or double-click up to 24× · Right-drag to tilt horizon · Click surface to probe",
      fullscreen: "Fullscreen",
      exitFullscreen: "Exit Fullscreen",
      optics: "Optics",
      tilt: "Horizon",
      solar: "Solar 24h",
      tour: "Fly Tour",
      stopTour: "Stop Tour",
      reset: "Reset View",
      locatePulse: "Build Pulse",
      layers: {
        daynight: "Day / Night",
        hdtopo: "Relief Map",
        orbits: "Orbits",
        wind: "Wind"
      },
      lod: {
        global: "GLOBAL",
        terrain: "TERRAIN",
        region: "REGION",
        city: "CITY"
      },
      opticsPanel: {
        kicker: "DISPLAY & OPTICS",
        title: "Display & Optics",
        lighting: "Lighting Mode",
        daynight: "Day / Night",
        daylight: "Daylight HD",
        night: "Night Lights",
        switches: "Layer Switches",
        lights: "City Lights",
        clouds: "Clouds",
        atmosphere: "Atmosphere",
        orbits: "Orbits & Arcs",
        labels: "Labels",
        borders: "Borders & Grid",
        presets: "Presets",
        cleanHd: "Clean HD",
        nightGlow: "Night Glow",
        balanced: "Balanced",
        landmarks: "HD Landmarks"
      },
      probe: {
        title: "Surface Probe",
        solarTime: "Local solar time",
        zoomIn: "Zoom in here",
        openWork: "Open work card",
        distanceTo: (name: string, km: number) => `${km} km to ${name}`
      },
      fallbackTitle: "WebGL is unavailable in this browser",
      fallbackDesc: "Switched to static studio fallback. Open in a WebGL-capable browser to explore the 4K 24× interactive Earth."
    },
    homeSections: {
      featuredKicker: "SELECTED WORKS",
      featuredTitle: "Flagship Open Source & Live Apps",
      featuredMore: "View all 14 & 3D Star Map",
      writingKicker: "DUAL-TRACK WRITING",
      writingTitle: "Engineering Articles & Micro-Moments",
      writingSub: "Local Markdown workflow (VS Code / Obsidian -> git push), pairing deep engineering posts with quick build logs.",
      postsTrack: "Engineering Posts",
      postsDesc: "Architecture deep dives, AI Agent governance, and Rust/Tauri craft with Callouts, code highlighting, and live TOC.",
      momentsTrack: "Micro-Moments",
      momentsDesc: "Short engineering notes, build logs, and release thoughts keeping the studio alive.",
      stage2Tag: "Stage 2",
      exploreBlog: "Blog Blueprint",
      exploreMoments: "Moments Blueprint"
    },
    works: {
      kicker: "PORTFOLIO ARCHIVE · 14 WORKS",
      title: "Works Gallery",
      subtitle: "7 open-source core projects and 7 live web products, synced from scale-os.hongmaple.top.",
      viewCards: "Editorial Cards",
      viewStarMap: "3D Star Map",
      filterAll: "All (14)",
      filterFlagship: "Open Source (7)",
      filterOnline: "Online Apps (7)",
      flagshipBadge: "Open Source · Inner Orbit",
      onlineBadge: "Online App · Outer Orbit",
      openSite: "Live Site",
      openSource: "Source Code",
      details: "Details",
      locateGlobe: "Locate on 3D Globe",
      starHint: "Drag 360° to orbit · Scroll to zoom · Click any star or label to inspect",
      innerOrbit: "Inner Ring · 7 Open Source",
      outerOrbit: "Outer Ring · 7 Live Apps",
      resetStarMap: "Reset View"
    },
    cmd: {
      placeholder: "Search works, pages, or quick actions... (ESC to close)",
      empty: "No matches found. Try a project name, 'globe', or 'theme'.",
      groups: {
        actions: "Quick Actions",
        pages: "Navigation",
        works: "All Works (14)"
      },
      actions: {
        toggleTheme: "Toggle Dark / Warm Paper Theme",
        toggleLang: "Switch Chinese / English UI",
        globeFs: "Open 4K 3D Globe Fullscreen",
        starMap: "Open 14-Star 3D Works Constellation",
        locatePulse: "Fly to Active Build Pulse on Globe",
        openCommunity: "Visit Open Source Hub (scale-os.hongmaple.top)"
      }
    },
    roadmap: {
      blog: {
        kicker: "STAGE 2 · STATIC BLOG ENGINE",
        title: "Engineering Blog",
        desc: "Scheduled for Stage 2: local content/posts/*.md static pipeline with Obsidian Callouts, dual-theme Shiki syntax highlighting, Mermaid diagrams, live TOC, instant search, RSS, and Giscus comments."
      },
      moments: {
        kicker: "STAGE 2 · MICRO-MOMENTS STREAM",
        title: "Moments & Build Log",
        desc: "Scheduled for Stage 2: lightweight timeline micro-posts (content/moments/) with tag filtering and snippet previews alongside long-form articles."
      },
      guestbook: {
        kicker: "STAGE 2 · GISCUS GUESTBOOK",
        title: "Guestbook",
        desc: "Scheduled for Stage 2: zero-maintenance Giscus (GitHub Discussions) guestbook synced with studio dark/light themes and bilingual UI."
      },
      stats: {
        kicker: "STAGE 3 · OPEN SOURCE & UMAMI TELEMETRY",
        title: "Open Source & Site Telemetry",
        desc: "Scheduled for Stage 3: live GitHub contribution heatmap, language share, top repositories, and privacy-friendly Umami analytics via Cloudflare Worker."
      },
      backHome: "Back to Home & 3D Globe",
      browseWorks: "Browse Works"
    },
    footer: {
      tagline: "HongMaple v8 · Editorial Studio · Personal Site & Blog",
      shortcut: "Press Cmd / Ctrl + K for Command Palette"
    }
  }
} as const;
