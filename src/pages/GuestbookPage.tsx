import { useStudio } from "@/context/StudioContext";
import { GiscusComments } from "@/components/GiscusComments";

export function GuestbookPage() {
  const { lang } = useStudio();
  const zh = lang === "zh";

  return (
    <section className="page-wrap">
      <div className="container">
        <div className="section-head">
          <div>
            <p className="section-kicker">GUESTBOOK · ZERO-OPS CONVERSATIONS</p>
            <h1 className="section-title">{zh ? "留言板" : "Guestbook"}</h1>
            <p className="section-sub">
              {zh
                ? "留下一句话、一个产品建议，或者单纯打个招呼。所有留言通过 GitHub Discussions 永久沉淀。"
                : "Leave a note, share project feedback, or say hello. Powered by zero-maintenance GitHub Discussions."}
            </p>
          </div>
        </div>

        <div className="guestbook-intro">
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.8, color: "var(--ink)" }}>
            {zh
              ? "欢迎来到鸿枫的个人数字工作室。如果你在使用 SCALE Engine、Memloom、MapleOS、MapleSky 或其他开源工具时遇到想法与问题，也可以直接在这里交流。"
              : "Welcome to HongMaple Studio. Whether you are exploring SCALE Engine, Memloom, MapleOS, or MapleSky, feel free to leave a message below."}
          </p>

          <div className="guestbook-prompts">
            <div className="guestbook-prompt-card">
              <strong style={{ display: "block", color: "var(--ink)", marginBottom: 4 }}>
                {zh ? "交流工程与工具" : "Engineering & Tools"}
              </strong>
              {zh ? "聊聊 AI Agent 治理、本地优先工具链或 Rust/WebGL 实践。" : "Discuss AI Agent workflows, local-first tools, or Rust/WebGL."}
            </div>
            <div className="guestbook-prompt-card">
              <strong style={{ display: "block", color: "var(--ink)", marginBottom: 4 }}>
                {zh ? "交换友链与站点" : "Blogroll & Links"}
              </strong>
              {zh ? "欢迎独立开发者留下你的个人博客或有趣作品链接。" : "Drop your personal site or indie project link to connect."}
            </div>
            <div className="guestbook-prompt-card">
              <strong style={{ display: "block", color: "var(--ink)", marginBottom: 4 }}>
                {zh ? "反馈体验细节" : "Site Feedback"}
              </strong>
              {zh ? "对 4K 地球仪、14 星图或博客阅读体验的任何建议都很欢迎。" : "Suggestions on the 4K Earth Globe, Star Map, or reading experience."}
            </div>
          </div>
        </div>

        <div style={{ maxWidth: 880 }}>
          <GiscusComments mode="guestbook" />
        </div>
      </div>
    </section>
  );
}
