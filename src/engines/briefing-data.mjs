// Narration scripts for the voice guide ("语音导览").
// Crafted in the warm, spoken-radio cadence of MapleSky: short sentences, genuine numbers,
// zero buzzwords, plus PROJECT_CUES so the 3D scene flies to each project as it is spoken.

export const BRIEFING_CHAPTERS = [
  {
    id: "summary2026",
    no: "01",
    label: "2026 年度总结",
    labelEn: "2026 IN REVIEW",
    sub: "把想做的事，做成上线的事",
    subEn: "Turning ideas into shipped work",
    icon: "leaf",
    text:
      "欢迎来到鸿枫的数字世界。现在由我为你播报第一篇章：2026 年度总结。" +
      "2026 年，是我把时间真正交还给创造的一年。这一年，我没有急着追逐喧闹的概念，而是把一个个想做的东西，老老实实做成可以打开、可以点击、可以天天使用的作品。" +
      "在开源工具这条线上，我陆续推出了 SCALE Engine 工程治理引擎、Memloom 纯文件记忆操作系统、MapleOS 本地优先工作站、Maple Skills 零依赖技能库，还有 Magpie 和 DSH 两个插件合集。" +
      "它们都在回答同一个问题：当 AI 写代码越来越快，怎样让每一次交付都更可靠、可审计、可复用。" +
      "过去一年，在 GitHub 上留下了超过一千八百三十次真实提交、二十多个公开仓库、两百八十多颗 Star。数字不算宏大，却足够诚实。" +
      "与此同时，我也做了一批离生活更近的产品。MapleSky 把三百六十度实景物理气象装进屏幕；2027 拼假计算器帮大家把年假算出最优解；还有 ChessVerse 弈界、AI Game Vault、Beacon of Ash、MapleStrike，以及你此刻所在的鸿枫个人数字工作室与 4K 地球仪。" +
      "回头看，2026 留给我的不只是代码仓库，而是一种踏实的确认：认真做过的事，真的会在光里留下来。",
    textEn:
      "Welcome to the HongMaple digital world. Here is chapter one: 2026 in review. " +
      "2026 was the year I gave my time back to building. Instead of chasing noisy buzzwords, I turned ideas one by one into products you can actually open, click and rely on every day. " +
      "On the open-source core side, I shipped SCALE Engine for AI coding governance, Memloom as a zero-SQLite memory OS, MapleOS as a local-first workstation, Maple Skills as a zero-dependency skill library, plus the Magpie and DSH plugin packs. " +
      "All of them answer the same question: as AI writes code faster, how do we keep every delivery reliable, auditable and reusable? " +
      "Across 2026, that turned into over 1,830 real GitHub contributions, 30 public repositories and 289 stars. Not huge numbers, but honest ones. " +
      "Closer to everyday life, I built MapleSky, a 360-degree physics weather engine, the 2027 Holiday Planner, ChessVerse, AI Game Vault, Beacon of Ash, MapleStrike, and this personal digital studio with its 4K interactive globe. " +
      "Looking back, 2026 gave me more than a list of repos. It left a quiet certainty: work done with care really does stay."
  },
  {
    id: "outlook2027",
    no: "02",
    label: "2027 年展望",
    labelEn: "2027 OUTLOOK",
    sub: "下一章，从今夜起笔",
    subEn: "The next chapter begins today",
    icon: "star",
    text:
      "现在是第二篇章：2027 年展望。站在新年的起点上，我想把三个方向做得更深、更透。" +
      "第一，让 AI Agent 真正走向工程级可靠。SCALE Engine 会继续强化物理门禁与工作流状态机；Memloom 会让跨 Agent 的长期记忆更自然、更抗衰减；MapleOS 会成长为更完整的本地跨端工作站。我希望 AI 不只是擅长回答问题，而是能稳稳地把工程交付到终点。" +
      "第二，让每一次交互都更有温度、更有灵魂。就像你此刻听到的语音导览、能自由旋转三百六十度的昼夜地球仪、十四星双环作品星图，以及克制流畅的阅读与电台体验。技术最终要落到人的感受上。" +
      "第三，坚持开源与坦诚分享。把踩过的坑、跑通的架构、验证过的技能与提示词都毫无保留地整理出来，和更多独立开发者一起，把好用的东西留下来。" +
      "2027 年，不求一下子走很远，只希望每一步都算数。下一章，从今天起笔。",
    textEn:
      "Now chapter two: the 2027 outlook. At the start of a new year, I want to go deeper in three directions. " +
      "First, engineering-grade reliability for AI agents. SCALE Engine will keep sharpening its physical gates and workflow state machines, Memloom will make cross-agent memory more natural, and MapleOS will grow into a fuller local workstation. I want intelligence that does not merely answer, but ships reliably. " +
      "Second, warmer and more soulful interaction. Just like the voice guide you are hearing, the 360-degree day-and-night globe, the 14-star works constellation, and a calm radio and reading flow. Technology should always land on human feeling. " +
      "Third, open source and honest sharing. Publishing real lessons, verified skills and working tools so more builders can create together. " +
      "In 2027, the goal is not a giant leap, only that every step counts. The next chapter begins today."
  },
  {
    id: "projects",
    no: "03",
    label: "做过的项目",
    labelEn: "PROJECTS & IMPACT",
    sub: "它们各自解决什么问题",
    subEn: "What each project is built for",
    icon: "cube",
    text:
      "最后是第三篇章：我们都做过哪些项目，以及它们各自有什么作用。" +
      "先看七件开源核心作品。" +
      "SCALE Engine 是 AI 编程治理引擎，用二十二道物理门禁和工作流状态机，把随机生成变成可审计的工程交付。" +
      "Memloom 是零 SQLite 的分层记忆操作系统，把长期记忆放进纯文件里，让十三种 AI Agent 共享同一份经验。" +
      "MapleOS 是本地优先的跨端 AI 工作站，用纯 Rust 微内核和桌面驾驶舱，整合模型网关、离线语音与机器人总线。" +
      "Maple Skills 是零依赖的工程技能库，把开发防线、端到端测试和架构审计，沉淀成可复用的技能包。" +
      "Magpie Plugin Pack 为本地代理接入二十七个多通道，并提供桌面置顶配额监控面板。" +
      "DSH Plugin Pack 提供六个原生零膨胀插件，覆盖公众号雷达、远程运维、本地 CI/CD 与热点追踪。" +
      "MapleStrike 是 AI 原生 WebGL 战术竞技场，零外部资产，支持与 LLM 实时对战或真人联机。" +
      "再看七件在线互动作品。" +
      "MapleSky 枫境是三百六十度实景物理气象引擎，融合昼夜地球仪、声景与智能语音播报。" +
      "ModelAtlas 是 AI 作品盒子，收录三百多件可直接体验的作品与原版提示词。" +
      "ChessVerse 弈界让人和 AI 同席对弈五种棋类，支持观战与复盘。" +
      "AI Game Vault 收纳了五百多款无需下载、打开即玩的 AI 网页游戏。" +
      "Beacon of Ash 灰烬之光是 Three.js 打造的写实 3D 动作肉鸽，带五幕编年史与自主 AI 小队。" +
      "2027 拼假计算器用九套 3D 节日舞台与动态规划算法，算出请四休十三等最优假期方案。" +
      "AI 资讯聚合四十八个以上全球信源，提供热点榜单、时间线与杂志风简报。" +
      "每一个项目都在认真解决一个具体问题。合在一起，就是我想留下的那句话：把认真做过的事，留在光里。",
    textEn:
      "Finally, chapter three: the projects we built, and what each one does. " +
      "Start with seven open-source core works. " +
      "SCALE Engine is an AI coding governance engine with 22 physical gates and workflow state machines that turn generation into auditable delivery. " +
      "Memloom is a zero-SQLite layered memory OS storing long-term memory in plain files across 13 AI agents. " +
      "MapleOS is a local-first AI workstation built on a pure Rust microkernel with a desktop cockpit, voice and bot bus. " +
      "Maple Skills is a zero-dependency skill monorepo packaging guardrails, E2E checks and audits. " +
      "Magpie Plugin Pack adds 27 isolated channels and an always-on-top quota HUD. " +
      "DSH Plugin Pack ships six native plugins covering feeds, SSH ops, local CI/CD and trend tracking. " +
      "MapleStrike is an AI-native WebGL tactical arena with zero external assets. " +
      "Now seven live web works. " +
      "MapleSky is a 360-degree physical weather engine with a day-night globe and voice briefing. " +
      "ModelAtlas curates over 350 runnable AI demos with original prompts. " +
      "ChessVerse seats humans and agents across five classic board games. " +
      "AI Game Vault collects over 500 instant-play browser games. " +
      "Beacon of Ash is a realistic Three.js 3D action roguelite with an autonomous AI squad. " +
      "The 2027 Holiday Planner pairs optimal leave math with nine 3D festival stages. " +
      "AI News aggregates 48+ curated global sources into daily briefings. " +
      "Each project solves one concrete problem. Together they say: work done with care, left in the light."
  }
];

export const PROJECT_CUES = [
  { match: /SCALE Engine/i, workId: "scale-engine", label: "SCALE Engine" },
  { match: /Memloom/i, workId: "memloom", label: "Memloom" },
  { match: /MapleOS/i, workId: "maple-os", label: "MapleOS" },
  { match: /Maple Skills/i, workId: "maple-skills", label: "Maple Skills" },
  { match: /Magpie Plugin Pack|Magpie/i, workId: "magpie-plugin-pack", label: "Magpie Plugin Pack" },
  { match: /DSH Plugin Pack|DSH/i, workId: "dsh-plugin-pack", label: "DSH Plugin Pack" },
  { match: /MapleStrike/i, workId: "maple-strike", label: "MapleStrike" },
  { match: /MapleSky/i, workId: "maplesky", label: "MapleSky · 枫境" },
  { match: /ModelAtlas/i, workId: "model-atlas", label: "ModelAtlas" },
  { match: /ChessVerse/i, workId: "chessverse", label: "ChessVerse · 弈界" },
  { match: /AI Game Vault/i, workId: "ai-game-vault", label: "AI Game Vault" },
  { match: /Beacon of Ash/i, workId: "beacon-of-ash", label: "Beacon of Ash" },
  { match: /2027 拼假计算器|Holiday Planner/i, workId: "holiday-engine", label: "2027 拼假计算器" },
  { match: /AI 资讯|AI News/i, workId: "ai-news", label: "AI 资讯" }
];

export function matchProjectCue(sentence) {
  const s = String(sentence || "");
  for (const cue of PROJECT_CUES) {
    if (cue.match.test(s)) return cue;
  }
  return null;
}

export const ALL_CHAPTER_ID = "all";

export function chapterById(id) {
  return BRIEFING_CHAPTERS.find(c => c.id === id) || null;
}

export function scriptOf(chapter, lang = "zh") {
  return lang === "en" ? chapter.textEn : chapter.text;
}

export function labelOf(chapter, lang = "zh") {
  return lang === "en" ? chapter.labelEn : chapter.label;
}

export function subOf(chapter, lang = "zh") {
  return lang === "en" ? chapter.subEn : chapter.sub;
}
