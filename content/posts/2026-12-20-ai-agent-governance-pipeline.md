---
title: "构建工程级 AI Agent 治理流水线：物理门禁、状态机与纯文件记忆"
titleEn: "Engineering-Grade AI Agent Governance: Physical Gates, State Machines & File-Native Memory"
date: "2026-12-20"
category: "AI 工程化"
tags: ["AI Agent", "SCALE Engine", "Memloom", "MCP", "工作流"]
series: "AI 工程治理实战"
seriesOrder: 1
featured: false
summary: "当 AI 编码速度远超人工审查时，仅靠 System Prompt 约束很快失效。本文拆解如何通过声明式工作流契约、物理验证门禁与分层文件记忆，把随机生成变成可复现的工程交付。"
summaryEn: "When AI writes code faster than humans review it, prompt-only guardrails fail quickly. Here is how declarative contracts, physical gates, and tiered file-native memory make delivery reproducible."
---

过去一年里，我在日常开发中深度使用多类本地与云端编码 Agent，最明显的体感变化是：**瓶颈早已不在“写代码的速度”，而在“上下文漂移”和“虚假完成”**。

当一个复杂仓库跨越多轮会话、涉及多端构建和静态审计时，单靠一段长长的 Prompt 叮嘱模型“请务必仔细检查”几乎必然在 15 轮之后失效。解决这个问题的根本方法，是把软件工程里成熟的**确定性约束**重新装回 Agent 执行回路。

## 三层治理架构

在实际落地的工具链中，我把治理能力拆成相互正交的三层：

```mermaid
flowchart TB
  M["记忆层 · Memloom\nL0/L1/L2 分层事实 · 代码锚点 Anti-Rot"] --> W["契约与状态机 · SCALE Engine\nYAML 阶段定义 · 22 项物理门禁"]
  W --> E["执行与协作层 · MapleOS & Skills\n原生 MCP 网关 · 多视口 E2E 回归"]
  E -->|"验收证据 / 踩坑提炼"| M
```

### 1. 用声明式契约替代口头约定

与其每次任务都手写冗长提示词，不如把研发阶段（需求澄清 → 架构锁定 → 实现 → 静态审计 → 浏览器回归 → 原子提交）固化为机器可读的契约：

```yaml title="scale.workflow.yaml"
workflow: release-guard
stages:
  - id: verify-types
    gate: command
    run: "npx tsc --noEmit"
    required: true
  - id: verify-tests
    gate: command
    run: "npm test"
    required: true
  - id: verify-viewports
    gate: playwright-smoke
    viewports: ["1440x900", "820x900", "390x844"]
    zeroHorizontalOverflow: true
```

> [!tip] 物理门禁的核心原则
> 任何“已完成”的声明，都必须附带可验证的客观退出码或产物校验（例如 `exit_code=0`、构建产物体积、多视口截图与零 `console.error`），而非模型自述。

### 2. 纯文件记忆与代码锚点自愈

跨会话协作最大的痛点不是“记不住”，而是**“记住了已经过时的旧结论”**。代码重构之后，如果记忆库里还留着旧文件路径或废弃接口，反而会误导下一位接手的 Agent。

在 Memloom 的设计中，每条工程决策都可以附带代码文件与符号锚点（例如 `src/engines/globe-world.mjs#disposeGlobeWorld`）。当 Git 历史发生文件重命名或高频变更时，Anti-Rot 扫描器会自动标记漂移记录，提示更新或自动修复路径，避免陈旧记忆污染上下文。

### 3. 技能（Skills）与原子提交收口

当某类排障流程（例如移动端 390px 布局校验、发布前 SHA-256 校验和生成、或者静默降级检查）在三个项目里重复出现时，就应该从记忆中结晶为标准化的 `SKILL.md`：

```ts title="verify-release.ts"
export interface GateResult {
  name: string;
  passed: boolean;
  durationMs: number;
  evidencePath?: string;
}

export function allGatesPassed(results: GateResult[]): boolean {
  return results.length > 0 && results.every(item => item.passed);
}
```

> [!important] 给独立开发者的落地建议
> 不需要一开始就引入庞杂的编排平台。先从三条最便宜的物理门禁做起：**类型检查零报错、核心逻辑纯 Node 单元测试、以及三视口无头浏览器零溢出冒烟**。仅这三步就能挡掉 80% 以上的低级回归。
