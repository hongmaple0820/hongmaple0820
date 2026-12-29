<!-- HongMaple | Personal profile | https://scale-os.hongmaple.top -->
<div align="center">
  <img src="./assets/hongmaple-banner.svg" alt="HongMaple — Open source and independent software projects" width="100%" />
</div>

<div align="center">
  <h1>鸿枫 · HongMaple</h1>
  <p><strong>独立开发者 · 开源项目作者</strong></p>
  <p>长期关注软件工程、AI Agent、开发者工具与交互式 Web 产品。</p>
  <p>
    <a href="https://scale-os.hongmaple.top/"><img src="https://img.shields.io/badge/作者官网-scale--os.hongmaple.top-B74735?style=flat-square" alt="作者官网" /></a>
    <a href="https://github.com/hongmaple0820"><img src="https://img.shields.io/badge/GitHub-hongmaple0820-292D32?style=flat-square&logo=github&logoColor=white" alt="GitHub" /></a>
    <a href="https://gitee.com/hongmaple"><img src="https://img.shields.io/badge/Gitee-hongmaple-C65B45?style=flat-square&logo=gitee&logoColor=white" alt="Gitee" /></a>
    <a href="https://x.com/hongmaple0820"><img src="https://img.shields.io/badge/X-@hongmaple0820-292D32?style=flat-square&logo=x&logoColor=white" alt="X" /></a>
  </p>
  <p><img src="https://komarev.com/ghpvc/?username=hongmaple0820&color=B74735&style=flat-square&label=PROFILE+VIEWS" alt="Profile views" /></p>
</div>

---

<p align="center">
  <a href="#代表作品">代表作品</a> &nbsp; / &nbsp;
  <a href="#在线作品">在线体验</a> &nbsp; / &nbsp;
  <a href="#开发记录">开发记录</a> &nbsp; / &nbsp;
  <a href="#联系与交流">联系与交流</a>
</p>

## 关于

我主要做两类事情：一类是把 AI Agent 接入真实的软件开发流程，处理工作流、质量门禁、记忆和工具协作；另一类是独立设计并开发可以直接使用的 Web 与桌面产品。

项目从想法、设计、实现到部署和维护尽量自己走完。比起概念包装，我更关心功能是否真实可用、边界是否清楚、数据是否有依据，以及后续能否持续维护。

- **工程与工具：** Agent Runtime、工作流治理、MCP、Skills、开发工具链
- **产品与应用：** 桌面工作站、多 Agent 协作、在线互动应用、内容与知识工具
- **技术方向：** TypeScript、JavaScript、Rust、React、Next.js、Tauri、Node.js

## 代表作品

作品持续更新，下面按方向整理。项目介绍与功能数据来自[作者官网作品矩阵](https://scale-os.hongmaple.top/works)，具体实现和使用方式以各项目文档为准。

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://scale-engine.hongmaple.top/"><img src="./assets/projects/scale-engine.svg" alt="SCALE Engine — engineering governance" width="100%" /></a>
      <h3><a href="https://github.com/hongmaple0820/scale-engine">SCALE Engine</a></h3>
      <p><a href="https://github.com/hongmaple0820/scale-engine/stargazers"><img src="https://img.shields.io/github/stars/hongmaple0820/scale-engine?style=flat-square&color=B74735&label=stars" alt="scale-engine GitHub stars" /></a> <img src="https://img.shields.io/github/last-commit/hongmaple0820/scale-engine?style=flat-square&color=E17B4A&label=updated" alt="scale-engine latest commit" /></p>
      <p><strong>AI 编码工程治理</strong></p>
      <p>面向 Claude Code、Codex、Cursor、OpenCode 等编码代理的工程治理引擎。通过 G1–G22 质量门禁、工作流状态机、规则注入与运行时证据，让编码过程可检查、可追溯。</p>
      <p><code>22 个质量门禁</code> <code>23 个平台适配</code> <code>YAML 契约</code></p>
      <p><a href="https://scale-engine.hongmaple.top/">项目官网</a> · <a href="https://github.com/hongmaple0820/scale-engine">源代码</a> · <a href="https://github.com/hongmaple0820/scale-engine/issues">反馈与讨论</a></p>
    </td>
    <td width="50%" valign="top">
      <a href="https://memloom.hongmaple.top/"><img src="./assets/projects/memloom.svg" alt="Memloom — layered memory and knowledge" width="100%" /></a>
      <h3><a href="https://github.com/hongmaple0820/memloom">Memloom</a></h3>
      <p><a href="https://github.com/hongmaple0820/memloom/stargazers"><img src="https://img.shields.io/github/stars/hongmaple0820/memloom?style=flat-square&color=B74735&label=stars" alt="memloom GitHub stars" /></a> <img src="https://img.shields.io/github/last-commit/hongmaple0820/memloom?style=flat-square&color=E17B4A&label=updated" alt="memloom latest commit" /></p>
      <p><strong>分层记忆与知识工作台</strong></p>
      <p>以纯文件记忆库组织陈述式、情景式与程序式记忆，提供 BM25、中文二元组、本地向量与链接扩散混合召回，并支持多 Agent 接入、技能台账和团队包同步。</p>
      <p><code>13 个 Agent 接入</code> <code>9 个独立插件包</code> <code>纯文件存储</code></p>
      <p><a href="https://memloom.hongmaple.top/">项目官网</a> · <a href="https://github.com/hongmaple0820/memloom">源代码</a> · <a href="https://github.com/hongmaple0820/memloom/issues">反馈与讨论</a></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="https://hongmaple0820.github.io/skills/"><img src="./assets/projects/maple-skills.svg" alt="Maple Skills — engineering toolkit" width="100%" /></a>
      <h3><a href="https://github.com/hongmaple0820/skills">Maple Skills</a></h3>
      <p><a href="https://github.com/hongmaple0820/skills/stargazers"><img src="https://img.shields.io/github/stars/hongmaple0820/skills?style=flat-square&color=B74735&label=stars" alt="skills GitHub stars" /></a> <img src="https://img.shields.io/github/last-commit/hongmaple0820/skills?style=flat-square&color=E17B4A&label=updated" alt="skills latest commit" /></p>
      <p><strong>工程技能与工作流工具集</strong></p>
      <p>遵循 Agent Skills 规范，提供开发防线、端到端测试、前后端架构审计、多模型路由等技能；配套确定性脚本与 YAML 工作流引擎。</p>
      <p><code>11 项核心技能</code> <code>零运行时依赖</code></p>
      <p><a href="https://skills.hongmaple.top/">项目官网</a> · <a href="https://github.com/hongmaple0820/skills">源代码</a> · <a href="https://github.com/hongmaple0820/skills/issues">反馈与讨论</a></p>
    </td>
    <td width="50%" valign="top">
      <a href="https://hongmaple0820.github.io/maple-os/"><img src="./assets/projects/maple-os.svg" alt="MapleOS — local-first agent workstation" width="100%" /></a>
      <h3><a href="https://github.com/hongmaple0820/maple-os">MapleOS</a></h3>
      <p><a href="https://github.com/hongmaple0820/maple-os/stargazers"><img src="https://img.shields.io/github/stars/hongmaple0820/maple-os?style=flat-square&color=B74735&label=stars" alt="maple-os GitHub stars" /></a> <img src="https://img.shields.io/github/last-commit/hongmaple0820/maple-os?style=flat-square&color=E17B4A&label=updated" alt="maple-os latest commit" /></p>
      <p><strong>本地优先的多 Agent 工作站</strong></p>
      <p>围绕桌面端的 Agent 管理、协作会话、工具接入和工作流组织展开，目标是把分散的 Agent 与开发工具放进一个可管理的工作环境。</p>
      <p><code>15 Rust Crates</code> <code>108+ Agent 注册</code></p>
      <p><a href="https://hongmaple0820.github.io/maple-os/">项目主页</a> · <a href="https://github.com/hongmaple0820/maple-os">源代码</a> · <a href="https://github.com/hongmaple0820/maple-os/issues">反馈与讨论</a></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="https://magpie-plugin-pack.hongmaple.top/"><img src="./assets/projects/magpie.svg" alt="Magpie Plugin Pack — AI channels and desktop HUD" width="100%" /></a>
      <h3><a href="https://github.com/hongmaple0820/magpie-plugin-pack">Magpie Plugin Pack</a></h3>
      <p><a href="https://github.com/hongmaple0820/magpie-plugin-pack/stargazers"><img src="https://img.shields.io/github/stars/hongmaple0820/magpie-plugin-pack?style=flat-square&color=B74735&label=stars" alt="magpie-plugin-pack GitHub stars" /></a> <img src="https://img.shields.io/github/last-commit/hongmaple0820/magpie-plugin-pack?style=flat-square&color=E17B4A&label=updated" alt="magpie-plugin-pack latest commit" /></p>
      <p><strong>AI 渠道插件与桌面 HUD</strong></p>
      <p>由 Magpie Nest 与 Magpie HUD 组成，覆盖 Web / IDE AI 渠道接入、本地代理状态观察、配额与燃烧率显示、故障转移及 MCP 工具。</p>
      <p><code>27 个渠道</code> <code>105+ Agent 对齐</code> <code>7 个 MCP 工具</code></p>
      <p><a href="https://magpie-plugin-pack.hongmaple.top/">项目官网</a> · <a href="https://github.com/hongmaple0820/magpie-plugin-pack">源代码</a> · <a href="https://github.com/hongmaple0820/magpie-plugin-pack/issues">反馈与讨论</a></p>
    </td>
    <td width="50%" valign="top">
      <a href="https://dsh.hongmaple.top/"><img src="./assets/projects/dsh.svg" alt="DSH Plugin Pack — desktop workflow plugins" width="100%" /></a>
      <h3><a href="https://github.com/hongmaple0820/dsh-plugin-pack">DSH Plugin Pack</a></h3>
      <p><a href="https://github.com/hongmaple0820/dsh-plugin-pack/stargazers"><img src="https://img.shields.io/github/stars/hongmaple0820/dsh-plugin-pack?style=flat-square&color=B74735&label=stars" alt="dsh-plugin-pack GitHub stars" /></a> <img src="https://img.shields.io/github/last-commit/hongmaple0820/dsh-plugin-pack?style=flat-square&color=E17B4A&label=updated" alt="dsh-plugin-pack latest commit" /></p>
      <p><strong>面向桌面工作流的原生插件集</strong></p>
      <p>包含公众号雷达、SSH 远程运维、本地 CI/CD、AI 热点追踪等插件，提供代理工具、HTTP 路由和可视化工作流。</p>
      <p><code>6 个原生插件</code> <code>中英双语</code> <code>零额外依赖</code></p>
      <p><a href="https://dsh.hongmaple.top/">项目官网</a> · <a href="https://github.com/hongmaple0820/dsh-plugin-pack">源代码</a> · <a href="https://github.com/hongmaple0820/dsh-plugin-pack/issues">反馈与讨论</a></p>
    </td>
  </tr>
</table>

## 在线作品

这里收录可以直接进入的浏览器作品。每张封面都链接到对应体验入口；项目说明以各站点与仓库实际内容为准。

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://atlas.hongmaple.top/"><img src="./assets/online/model-atlas.svg" alt="ModelAtlas — AI work library" width="100%" /></a>
      <h3><a href="https://atlas.hongmaple.top/">ModelAtlas · AI 作品盒子</a></h3>
      <p>围绕作品发现与复用构建的在线作品库。支持站内 Demo、外部作品入口、视频展示、创作者资料，以及逐字保留的原版提示词。</p>
      <p><a href="https://atlas.hongmaple.top/">打开作品盒子</a></p>
    </td>
    <td width="50%" valign="top">
      <a href="https://weather.hongmaple.top/"><img src="./assets/online/maplesky.svg" alt="MapleSky — 360 degree real scenes and weather" width="100%" /></a>
      <h3><a href="https://weather.hongmaple.top/">MapleSky · 枫境</a></h3>
      <p>将 360° 城市实景、实时气象、多引擎地图与灾害预警放在同一体验中，支持多城市和多视角切换。</p>
      <p><a href="https://weather.hongmaple.top/">进入枫境</a> · <a href="https://maplesky-web.pages.dev/">备用入口</a></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="https://chessverse-bl8p.zai.site/"><img src="./assets/online/chessverse.svg" alt="ChessVerse — board game arena" width="100%" /></a>
      <h3><a href="https://chessverse-bl8p.zai.site/">ChessVerse · 弈界</a></h3>
      <p>集成象棋、五子棋、围棋、国际象棋与军棋等玩法，提供人与 Agent 的对弈体验。</p>
      <p><a href="https://chessverse-bl8p.zai.site/">进入弈界</a></p>
    </td>
    <td width="50%" valign="top">
      <a href="https://blacksite.hongmaple.top/"><img src="./assets/online/maplestrike.svg" alt="MapleStrike — WebGL tactical arena" width="100%" /></a>
      <h3><a href="https://blacksite.hongmaple.top/">MapleStrike · 战术竞技场</a></h3>
      <p>以 WebGL 构建的可玩战术场景，包含 AI 对战、实时联机与回放等体验。</p>
      <p><a href="https://blacksite.hongmaple.top/">进入竞技场</a></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="https://ai-game-vault.hongmaple.top/"><img src="./assets/online/ai-game-vault.svg" alt="AI Game Vault — browser game library" width="100%" /></a>
      <h3><a href="https://ai-game-vault.hongmaple.top/">AI Game Vault · 网页游戏库</a></h3>
      <p>集中整理可直接打开的创意网页游戏，适合快速发现、试玩与分享。</p>
      <p><a href="https://ai-game-vault.hongmaple.top/">打开游戏库</a></p>
    </td>
    <td width="50%" valign="top">
      <a href="https://scale-os.hongmaple.top/ai-news"><img src="./assets/online/ai-news.svg" alt="AI News — technology sources and timeline" width="100%" /></a>
      <h3><a href="https://scale-os.hongmaple.top/ai-news">AI 资讯 · 信息与事件时间线</a></h3>
      <p>汇集多方 AI 信息来源，以热点、事件脉络、日报与 RSS 等方式浏览行业动态。</p>
      <p><a href="https://scale-os.hongmaple.top/ai-news">阅读资讯</a></p>
    </td>
  </tr>
</table>

## 其他项目与实验

- [MapleClaw](https://github.com/hongmaple0820/mapleclaw) — 人与机器人协同交流、工作与社区互动的探索。
- [Agent Academy](https://github.com/hongmaple0820/agent-academy) — 面向 Agent 的结构化技能与知识库，覆盖多个实践领域。
- [Netdisk](https://gitee.com/hongmaple/netdisk) — 支持本地存储与 HDFS 的在线文件管理系统。
- [Octopus](https://gitee.com/hongmaple/octopus) — 教务、课程、题库与在线考试管理平台。

## 开发记录

<div align="center">
  <a href="https://github.com/hongmaple0820?tab=repositories"><img height="165" src="https://github-readme-stats.vercel.app/api?username=hongmaple0820&show_icons=true&hide_border=true&bg_color=24282D&title_color=E17B4A&text_color=E9E2D8&icon_color=B74735&include_all_commits=true" alt="GitHub profile statistics" /></a>
  <a href="https://github.com/hongmaple0820?tab=repositories"><img height="165" src="https://github-readme-stats.vercel.app/api/top-langs/?username=hongmaple0820&layout=compact&hide_border=true&bg_color=24282D&title_color=E17B4A&text_color=E9E2D8" alt="Most used languages" /></a>
</div>

<p align="center">
  <a href="https://github-readme-activity-graph.vercel.app/graph?username=hongmaple0820&bg_color=24282d&color=e9e2d8&line=d97745&point=b74735&area=true&hide_border=true">
    <img src="https://github-readme-activity-graph.vercel.app/graph?username=hongmaple0820&bg_color=24282d&color=e9e2d8&line=d97745&point=b74735&area=true&hide_border=true" alt="Contribution activity graph" width="100%" />
  </a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/hongmaple0820/hongmaple0820/output/github-contribution-grid-snake-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/hongmaple0820/hongmaple0820/output/github-contribution-grid-snake.svg" />
    <img src="https://raw.githubusercontent.com/hongmaple0820/hongmaple0820/output/github-contribution-grid-snake.svg" alt="Contribution history" width="100%" />
  </picture>
</p>

## 联系与交流

项目建议、技术交流、合作联系都欢迎通过以下渠道进行。

<div align="center">
  <a href="https://scale-os.hongmaple.top/"><img src="https://img.shields.io/badge/WEBSITE-作者官网-B74735?style=for-the-badge" alt="作者官网" /></a>
  <a href="https://github.com/hongmaple0820"><img src="https://img.shields.io/badge/GITHUB-源代码与协作-292D32?style=for-the-badge&logo=github&logoColor=white" alt="GitHub" /></a>
  <a href="https://gitee.com/hongmaple"><img src="https://img.shields.io/badge/GITEE-国内镜像-C65B45?style=for-the-badge&logo=gitee&logoColor=white" alt="Gitee" /></a>
  <a href="https://space.bilibili.com/435181713"><img src="https://img.shields.io/badge/BILIBILI-视频与分享-BC5268?style=for-the-badge&logo=bilibili&logoColor=white" alt="Bilibili" /></a>
  <a href="https://x.com/hongmaple0820"><img src="https://img.shields.io/badge/X-动态-292D32?style=for-the-badge&logo=x&logoColor=white" alt="X" /></a>
</div>

<p align="center">
  <a href="https://scale-os.hongmaple.top/works">全部作品</a>
  &nbsp; / &nbsp;
  <a href="https://scale-os.hongmaple.top/methodology">方法论</a>
  &nbsp; / &nbsp;
  <a href="https://scale-os.hongmaple.top/ai-news">AI 资讯</a>
  &nbsp; / &nbsp;
  <a href="https://t.zsxq.com/6T5Eq">枫琳 Agent 社群</a>
</p>

<div align="center">
  <img src="./assets/hongmaple-footer.svg" alt="HongMaple — Independent projects, open source, and engineering." width="100%" />
  <p><sub>© 2026 HongMaple · 各项目版权与许可遵循对应仓库说明</sub></p>
  <p><sub><a href="https://scale-os.hongmaple.top/">返回作者官网</a> · <a href="#top">返回顶部</a></sub></p>
</div>
