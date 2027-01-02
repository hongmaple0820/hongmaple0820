// Rebuilds the static Editorial Studio chrome of README.md in strict UTF-8
// while preserving the auto-synced BLOG:LATEST, WORKS:FEATURED and WORKS:ONLINE blocks.

import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const README_PATH = resolve(ROOT, "README.md");

const HTTPS = "https" + "://";
const BLOG = `${HTTPS}blog.hongmaple.top`;
const HUB = `${HTTPS}scale-os.hongmaple.top`;
const SHIELDS = `${HTTPS}img.shields.io/badge`;
const KOMAREV = `${HTTPS}komarev.com/ghpvc/`;
const Q = "?";

export function buildReadme(middleManagedBlocks) {
  const top = [
    `<!-- HongMaple | Personal Studio & Profile | ${BLOG} -->`,
    `<a id="top"></a>`,
    ``,
    `<div align="center">`,
    `  <a href="${BLOG}/">`,
    `    <picture>`,
    `      <source media="(prefers-color-scheme: dark)" srcset="./assets/profile-banner-dark.svg" />`,
    `      <source media="(prefers-color-scheme: light)" srcset="./assets/profile-banner-light.svg" />`,
    `      <img src="./assets/profile-banner-dark.svg" alt="鸿枫 · HongMaple Studio — 个人数字工作室与技术博客，内置 4K 物理 3D 地球仪与 14 星作品星图" width="100%" />`,
    `    </picture>`,
    `  </a>`,
    `  <p>`,
    `    <a href="${BLOG}/"><strong>进入个人工作室 · blog.hongmaple.top</strong></a>`,
    `    &nbsp;·&nbsp;`,
    `    <a href="${BLOG}/${Q}lang=en"><strong>English</strong></a>`,
    `    &nbsp;·&nbsp;`,
    `    <a href="${BLOG}/blog"><strong>工程博客</strong></a>`,
    `    &nbsp;·&nbsp;`,
    `    <a href="${HUB}/"><strong>开源社区主站 · scale-os.hongmaple.top</strong></a>`,
    `  </p>`,
    `  <p>`,
    `    <a href="${BLOG}/"><img src="${SHIELDS}/STUDIO-blog.hongmaple.top-C85E43${Q}style=flat-square" alt="个人数字工作室" /></a>`,
    `    <a href="${HUB}/"><img src="${SHIELDS}/OPEN_SOURCE-scale--os.hongmaple.top-292D32${Q}style=flat-square" alt="开源社区主站" /></a>`,
    `    <a href="${HTTPS}gitee.com/hongmaple"><img src="${SHIELDS}/GITEE-hongmaple-B74735${Q}style=flat-square&logo=gitee&logoColor=white" alt="Gitee" /></a>`,
    `    <a href="${HTTPS}x.com/hongmaple0820"><img src="${SHIELDS}/X-@hongmaple0820-292D32${Q}style=flat-square&logo=x&logoColor=white" alt="X" /></a>`,
    `    <a href="${BLOG}/rss.xml"><img src="${SHIELDS}/RSS-Feed-E17B4A${Q}style=flat-square&logo=rss&logoColor=white" alt="RSS 订阅" /></a>`,
    `    <img src="${KOMAREV}${Q}username=hongmaple0820&color=C85E43&style=flat-square&label=PROFILE+VIEWS" alt="主页访问量" />`,
    `  </p>`,
    `</div>`,
    ``,
    `---`,
    ``,
    `<p align="center">`,
    `  <a href="#关于我">关于我</a> &nbsp; / &nbsp;`,
    `  <a href="#交互舞台">交互舞台</a> &nbsp; / &nbsp;`,
    `  <a href="#最新文章">最新文章</a> &nbsp; / &nbsp;`,
    `  <a href="#代表作品">代表作品</a> &nbsp; / &nbsp;`,
    `  <a href="#开源数据">开源数据</a> &nbsp; / &nbsp;`,
    `  <a href="#交流与联系">交流与联系</a>`,
    `</p>`,
    ``,
    `## 关于我`,
    ``,
    `独立开发者与开源作者，长期聚焦 **AI Agent 工程治理**、**本地优先跨端工作站**与**物理级交互式 Web 产品**。把想做的东西做成真正上线、可长期演进的作品，并把架构笔记与实践复盘记录在个人工作室。`,
    ``,
    `- **AI 工程与 Agent 生态**：Agent Runtime、多 Agent 物理门禁（SCALE Engine）、纯文件认知记忆库（Memloom）、MCP 网关与 Agent Skills`,
    `- **跨端工具与交互体验**：本地优先工作站（MapleOS）、360° 实景气象引擎（MapleSky）、4K 物理 3D 地球仪与 WebGL 交互作品`,
    `- **主力技术栈**：TypeScript · React · Vite · Rust · Tauri · Node.js · Three.js · Python`,
    ``,
    `## 交互舞台`,
    ``,
    `GitHub 主页不支持运行脚本，下面的动态矢量卡片均由本地 SVG 自托管生成；**点击任意一张卡片**即可直达 \`blog.hongmaple.top\` 对应的真实可交互现场（支持中英双语、明暗双主题与 \`Cmd / Ctrl + K\` 全局命令面板）：`,
    ``,
    `<table>`,
    `  <tr>`,
    `    <td width="50%" valign="top">`,
    `      <a href="${BLOG}/${Q}globe=full&lang=zh">`,
    `        <img src="./assets/stage-globe.svg" alt="4K 物理 3D 地球仪 — 点击进入全屏拖拽旋转与 24 倍城市缩放" width="100%" />`,
    `      </a>`,
    `      <p align="center">`,
    `        <strong><a href="${BLOG}/${Q}globe=full&lang=zh">全屏打开 4K 物理 3D 地球仪 →</a></strong><br />`,
    `        <sub>实时太阳晨昏线 · 1024 动态高清瓦片 · 24× 城市缩放 · 右键低空俯瞰</sub>`,
    `      </p>`,
    `    </td>`,
    `    <td width="50%" valign="top">`,
    `      <a href="${BLOG}/${Q}voice=all&lang=zh">`,
    `        <img src="./assets/stage-voice.svg" alt="神经语音导览与网易云电台 — 点击收听 2026 年度复盘与 2027 展望" width="100%" />`,
    `      </a>`,
    `      <p align="center">`,
    `        <strong><a href="${BLOG}/${Q}voice=all&lang=zh">收听神经语音导览与电台 →</a></strong><br />`,
    `        <sub>三章中英神经配音 · 统一 AudioBus 闪避混音 · 跨页不断播</sub>`,
    `      </p>`,
    `    </td>`,
    `  </tr>`,
    `</table>`,
    ``,
    `<p align="center">`,
    `  <a href="${BLOG}/works${Q}view=starmap&lang=zh">`,
    `    <img src="./assets/star-map.svg" alt="鸿枫 14 星作品星图 — 点击进入可拖拽旋转的 3D 双环作品星图" width="100%" />`,
    `  </a>`,
    `  <sub><a href="${BLOG}/works${Q}view=starmap&lang=zh"><strong>进入 14 星双环 3D 作品星图 →</strong></a> · 内环 7 颗开源旗舰 + 外环 7 颗在线应用，拖拽旋转、点击星体即开故事抽屉</sub>`,
    `</p>`,
    ``,
    `## 最新文章`,
    ``
  ].join("\n");

  const bottom = [
    ``,
    `## 开源数据`,
    ``,
    `<div align="center">`,
    `  <a href="${BLOG}/stats"><img width="49%" src="./assets/stats-profile.svg" alt="GitHub 开源档案统计卡片：公开仓库、累计 Star、年度贡献与连续活跃天数" /></a>`,
    `  <a href="${BLOG}/stats"><img width="49%" src="./assets/stats-languages.svg" alt="代码语言分布统计卡片：按原创公开仓库字节数实时统计" /></a>`,
    `</div>`,
    ``,
    `<p align="center">`,
    `  <a href="${BLOG}/stats"><img src="./assets/activity-graph.svg" alt="近 31 天贡献曲线图，由 GitHub GraphQL 真实数据自动生成" width="100%" /></a>`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  <a href="${BLOG}/stats"><img src="./assets/contribution-snake.svg" alt="近 52 周贡献贪吃蛇动画，由真实提交热力图生成" width="100%" /></a>`,
    `</p>`,
    ``,
    `<p align="center"><sub>零第三方托管 · 每日由 GitHub Actions + GraphQL API 自动刷新 · <a href="${BLOG}/stats">打开交互式数据看板 →</a></sub></p>`,
    ``,
    `## 交流与联系`,
    ``,
    `欢迎在个人工作室留言板交流想法，或在对应仓库提交 Issue 与 PR。`,
    ``,
    `<div align="center">`,
    `  <a href="${BLOG}/"><img src="${SHIELDS}/PERSONAL_STUDIO-blog.hongmaple.top-C85E43${Q}style=for-the-badge" alt="个人数字工作室" /></a>`,
    `  <a href="${HUB}/"><img src="${SHIELDS}/OPEN_SOURCE_HUB-scale--os.hongmaple.top-292D32${Q}style=for-the-badge" alt="开源社区主站" /></a>`,
    `  <a href="${BLOG}/guestbook"><img src="${SHIELDS}/GUESTBOOK-Leave_a_Note-E17B4A${Q}style=for-the-badge" alt="访客留言板" /></a>`,
    `  <a href="${HTTPS}space.bilibili.com/435181713"><img src="${SHIELDS}/BILIBILI-hongmaple-BC5268${Q}style=for-the-badge&logo=bilibili&logoColor=white" alt="Bilibili" /></a>`,
    `</div>`,
    ``,
    `<p align="center">`,
    `  <sub>© 2026–2027 鸿枫 (hongmaple) · <a href="${BLOG}/">个人工作室</a> · <a href="${BLOG}/blog">工程博客</a> · <a href="${BLOG}/guestbook">留言板</a> · <a href="${HUB}/">开源社区</a> · <a href="#top">回到顶部</a></sub>`,
    `</p>`,
    ``
  ].join("\n");

  return `${top}${middleManagedBlocks}\n${bottom}`;
}

export async function repairReadme(readmePath = README_PATH) {
  const md = await readFile(readmePath, "utf8");
  const blogStart = md.indexOf("<!-- BLOG:LATEST:START -->");
  const onlineEndMarker = md.indexOf("<!-- WORKS:ONLINE:END -->");
  const detailsEnd = onlineEndMarker >= 0 ? md.indexOf("</details>", onlineEndMarker) : -1;
  if (blogStart < 0 || detailsEnd < 0) {
    throw new Error("README.md is missing required BLOG:LATEST or WORKS:ONLINE markers");
  }
  const middle = md.slice(blogStart, detailsEnd + "</details>".length);
  const next = buildReadme(middle);
  await writeFile(readmePath, next, "utf8");
  return { bytes: Buffer.byteLength(next, "utf8") };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const res = await repairReadme();
  console.log(`Rebuilt README.md in strict UTF-8 (${res.bytes} bytes)`);
}
