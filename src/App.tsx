import { StudioProvider, useStudio } from "@/context/StudioContext";
import { TelemetryProvider } from "@/context/TelemetryContext";
import { NowLabBar } from "@/components/NowLabBar";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CommandPalette } from "@/components/CommandPalette";
import { WorkDetailDrawer } from "@/components/WorkDetailDrawer";
import { AudioDock } from "@/components/AudioDock";
import { HomePage } from "@/pages/HomePage";
import { WorksPage } from "@/pages/WorksPage";
import { BlogPage } from "@/pages/BlogPage";
import { PostPage } from "@/pages/PostPage";
import { MomentsPage } from "@/pages/MomentsPage";
import { GuestbookPage } from "@/pages/GuestbookPage";
import { StatsPage } from "@/pages/StatsPage";

function StudioRouter() {
  const { route, postSlug } = useStudio();
  return (
    <div className="studio-shell">
      <NowLabBar />
      <Header />
      <main className="studio-main">
        {route === "/" && <HomePage />}
        {route === "/works" && <WorksPage />}
        {route === "/blog" && (postSlug ? <PostPage slug={postSlug} /> : <BlogPage />)}
        {route === "/moments" && <MomentsPage />}
        {route === "/guestbook" && <GuestbookPage />}
        {route === "/stats" && <StatsPage />}
      </main>
      <Footer />
      <AudioDock />
      <CommandPalette />
      <WorkDetailDrawer />
    </div>
  );
}

export function App() {
  return (
    <StudioProvider>
      <TelemetryProvider>
        <StudioRouter />
      </TelemetryProvider>
    </StudioProvider>
  );
}

export default App;
