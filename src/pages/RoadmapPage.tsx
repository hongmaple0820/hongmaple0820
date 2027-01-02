import { ArrowLeft, Layers } from "lucide-react";
import { useStudio } from "@/context/StudioContext";

interface RoadmapPageProps {
  section: "blog" | "moments" | "guestbook" | "stats";
}

export function RoadmapPage({ section }: RoadmapPageProps) {
  const { t, navigate } = useStudio();
  const info = t.roadmap[section];

  return (
    <section className="page-wrap">
      <div className="container">
        <div className="roadmap-card">
          <p className="section-kicker">{info.kicker}</p>
          <h1 className="section-title" style={{ marginBottom: 14 }}>
            {info.title}
          </h1>
          <p style={{ margin: "0 0 26px", fontSize: 15, lineHeight: 1.8, color: "var(--ink-secondary)" }}>
            {info.desc}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <button type="button" className="btn btn-primary" onClick={() => navigate("/")}>
              <ArrowLeft size={14} />
              {t.roadmap.backHome}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => navigate("/works")}>
              <Layers size={14} />
              {t.roadmap.browseWorks}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
