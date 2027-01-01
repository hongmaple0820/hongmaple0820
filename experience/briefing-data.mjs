// Narration scripts for the voice guide ("语音导览").
// Written to be spoken aloud: short sentences, warm tone, real facts only.
// Chapters: 2026 year in review · 2027 outlook · projects and what they do.
// Each chapter carries a Chinese script (default) and an English script.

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
      "2026 年，是我把时间真正交还给创造的一年。这一年，我没有急着证明什么，而是把一个个想法，慢慢做成了可以被打开、被点击、被使用的作品。" +
      "从年初到年尾，我陆续开源了 SCALE Engine、Memloom、MapleOS、Maple Skills，还有 Magpie 和 DSH 插件包。" +
      "从让 AI 写代码变得可审计，到给 Agent 装上长期记忆，再到把整套工作站装进本地桌面，它们都在回答同一个问题：怎样让工具更可靠。" +
      "过去一年，我留下了一千八百多次贡献，超过一百二十个活跃日。数字不算惊人，却足够诚实。" +
      "我也做了很多离生活更近的东西。MapleSky 把三百六十度的天气放进屏幕，2027 拼假计算器帮大家把年假算出最优解，还有棋类平台、AI 游戏盒子、AI 资讯，以及这座会随季节变换的鸿枫数字世界。" +
      "回头看，2026 留给我的不只是作品清单，更像是一种确认：认真做过的事，真的会留下来。",
    textEn:
      "2026 was the year I gave my time back to making things. Instead of rushing to prove anything, I turned one idea after another into work you can open, click and actually use. " +
      "Through the year I open-sourced SCALE Engine, Memloom, MapleOS and Maple Skills, along with the Magpie and DSH plugin packs. " +
      "From making AI-written code auditable, to giving agents long-term memory, to putting a whole agent workstation on the local desktop, they all answer one question: how do we make our tools more reliable? " +
      "Over the year I recorded more than 1,800 contributions across more than 120 active days. Not spectacular numbers, but honest ones. " +
      "I also built things closer to everyday life: MapleSky brings a 360-degree weather engine to the screen, the 2027 holiday planner finds the best use of your annual leave, plus a chess platform, an AI game vault, an AI news digest, and this seasonal 3D world you are looking at. " +
      "Looking back, 2026 left me with more than a list of projects. It left me with a quiet certainty: work done with care really does stay."
  },
  {
    id: "outlook2027",
    no: "02",
    label: "2027 年展望",
    labelEn: "2027 OUTLOOK",
    sub: "下一章，从今夜起笔",
    subEn: "The next chapter begins tonight",
    icon: "star",
    text:
      "2027 年，我想把三个方向做得更深。" +
      "第一，让 Agent 真正走向工程级可靠。SCALE Engine 会继续打磨工作流与质量门禁，Memloom 会把记忆做得更自然，MapleOS 会成为更完整的本地工作站。我希望智能不只是能回答，而是能稳定地交付。" +
      "第二，让交互更有温度。我会继续更新这座鸿枫数字世界：更细腻的三维场景、更动听的声音、更顺手的互动，还有你正在听的语音导览。技术最终要落到人的感受上。" +
      "第三，持续开源，持续分享。把踩过的坑、总结出的方法、验证过的技能包都整理出来，和更多人一起把东西做好。" +
      "新的一年，不追求一下子走很远，只希望每一步都算数。下一章，从今夜起笔。",
    textEn:
      "In 2027 I want to go deeper in three directions. " +
      "First, engineering-grade reliability for agents. SCALE Engine will keep sharpening its workflows and quality gates, Memloom will make memory feel more natural, and MapleOS will grow into a more complete local workstation. I want intelligence that does not just answer, but delivers reliably. " +
      "Second, interactions with more warmth. I will keep evolving this HongMaple world with richer 3D scenes, better sound, smoother interaction, and the voice guide you are listening to right now. Technology should finally land on how people feel. " +
      "Third, keep open-sourcing and keep sharing: the pitfalls, the methods and the skills that actually worked, so more people can build good things together. " +
      "A new year does not need one giant leap. It needs every step to count. The next chapter begins tonight."
  },
  {
    id: "projects",
    no: "03",
    label: "做过的项目",
    labelEn: "PROJECTS",
    sub: "它们各自解决什么问题",
    subEn: "What each project is for",
    icon: "cube",
    text:
      "最后，说说我们都做过哪些项目，以及它们各自解决什么问题。" +
      "先看开源核心。SCALE Engine 是给 AI 编程准备的治理引擎，它用物理门禁和工作流状态机，把 AI 写代码从随机生成，变成可审计、可复现的工程交付。" +
      "Memloom 是一个不依赖数据库的记忆操作系统，把陈述式、情景式和程序式记忆统一放在纯文件里，让不同的 AI Agent 都能拥有长期记忆。" +
      "MapleOS 是本地优先的跨端 AI 工作站，用纯 Rust 内核和桌面驾驶舱，把模型、工具、语音和机器人总线收进同一个工作台。" +
      "Maple Skills 是零依赖的工程技能库，把开发防线、端到端测试和架构审计，沉淀成可以复用、可以验证的技能。" +
      "Magpie Plugin Pack 和 DSH Plugin Pack 是两个插件合集，为本地 AI 代理补上多通道接入、桌面监控面板、远程运维和热点追踪。" +
      "再看在线作品。MapleSky 枫境，是三百六十度实景物理气象引擎。ModelAtlas 像一间 AI 作品盒子，收集可以直接体验的作品和原版提示词。" +
      "ChessVerse 弈界，让人和 AI 坐在同一张棋盘前。AI Game Vault 收纳了五百多款打开就能玩的网页游戏。" +
      "喜欢游戏的话，Beacon of Ash 灰烬之光，是基于 Three.js 的动作肉鸽。MapleStrike 是 AI 原生战术竞技场。2027 拼假计算器，用九套三维节日舞台，帮大家把假期安排明白。" +
      "而你现在看到的鸿枫数字世界，是把这些作品、四季和光放在一起的一次尝试。" +
      "每一个项目都不大，但它们加在一起，就是我想对这个世界说的话：把认真做过的事，留在光里。",
    textEn:
      "Finally, here is what we have built, and the problem each project solves. " +
      "Start with the open-source core. SCALE Engine is a governance engine for AI coding: physical gates and workflow state machines turn AI-written code from random generation into auditable, reproducible delivery. " +
      "Memloom is a memory OS with no database dependency, unifying declarative, episodic and procedural memory in plain files so different agents can share long-term memory. " +
      "MapleOS is a local-first cross-platform agent workstation: a pure Rust kernel and desktop cockpit bring models, tools, voice and bot buses into one place. " +
      "Maple Skills is a zero-dependency skill library that turns dev guardrails, end-to-end checks and architecture audits into reusable, verifiable skills. " +
      "Magpie Plugin Pack and DSH Plugin Pack add multi-channel access, desktop HUDs, remote ops and trend tracking for local AI agents. " +
      "Now the online works. MapleSky is a 360-degree physical weather engine. ModelAtlas is a curated box of AI works with runnable demos and original prompts. " +
      "ChessVerse seats humans and agents at the same board. AI Game Vault collects more than five hundred browser games you can play instantly. " +
      "For games, Beacon of Ash is a Three.js action roguelite, MapleStrike is an AI-native tactical arena, and the 2027 holiday planner helps you plan leave with nine 3D festival stages. " +
      "And this HongMaple world you are in now is an attempt to put those works, the four seasons and light together. " +
      "None of these projects is huge. Together, they say what I want to leave behind: work done with care, left in the light."
  }
];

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
