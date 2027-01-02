import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ALL_WORKS, type WorkItem } from "@/data/works-data.mjs";
import { getSeasonalAtmosphere, type SeasonalAtmosphere } from "@/engines/calendar.mjs";
import { GLOBE_CITIES } from "@/engines/globe-world.mjs";
import { StudioAudioBus, type AudioBusSnapshot } from "@/engines/audio-bus";
import { COPY, type Lang, type RoutePath, type Theme } from "@/data/i18n";

const VALID_ROUTES = new Set<RoutePath>(["/", "/works", "/blog", "/moments", "/guestbook", "/stats"]);

function parseLocation(pathname: string): { route: RoutePath; postSlug: string | null } {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean.startsWith("/posts/")) {
    const slug = decodeURIComponent(clean.slice("/posts/".length));
    if (slug) return { route: "/blog", postSlug: slug };
  }
  return {
    route: VALID_ROUTES.has(clean as RoutePath) ? (clean as RoutePath) : "/",
    postSlug: null
  };
}

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

interface GlobeFocusRequest {
  lat: number;
  lon: number;
  zoom?: number;
  workId?: string;
  nonce: number;
}

interface StudioContextValue {
  theme: Theme;
  toggleTheme: () => void;
  lang: Lang;
  toggleLang: () => void;
  t: (typeof COPY)[Lang];
  route: RoutePath;
  postSlug: string | null;
  navigate: (next: RoutePath, opts?: { worksView?: "cards" | "starmap"; openGlobeFs?: boolean }) => void;
  openPost: (slug: string) => void;
  worksView: "cards" | "starmap";
  setWorksView: (view: "cards" | "starmap") => void;
  cmdOpen: boolean;
  setCmdOpen: React.Dispatch<React.SetStateAction<boolean>>;
  selectedWork: WorkItem | null;
  openWorkById: (id: string) => void;
  closeWork: () => void;
  globeFullscreen: boolean;
  setGlobeFullscreen: React.Dispatch<React.SetStateAction<boolean>>;
  globeFocus: GlobeFocusRequest | null;
  requestGlobeFocus: (req: Omit<GlobeFocusRequest, "nonce">) => void;
  atmosphere: SeasonalAtmosphere;
  audioBus: StudioAudioBus;
  audioState: AudioBusSnapshot;
  audioDockOpen: boolean;
  setAudioDockOpen: React.Dispatch<React.SetStateAction<boolean>>;
  audioDockTab: "music" | "voice";
  setAudioDockTab: React.Dispatch<React.SetStateAction<"music" | "voice">>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    return readStorage("hm_theme") === "light" ? "light" : "dark";
  });

  const [lang, setLang] = useState<Lang>(() => {
    const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    if (params?.get("lang") === "en") return "en";
    if (params?.get("lang") === "zh") return "zh";
    return readStorage("hm_lang") === "en" ? "en" : "zh";
  });

  const initialLoc = useMemo(() => {
    if (typeof window === "undefined") return { route: "/" as RoutePath, postSlug: null };
    const parsed = parseLocation(window.location.pathname);
    const params = new URLSearchParams(window.location.search);
    if (parsed.route === "/" && params.get("theme") === "works") {
      return { route: "/works" as RoutePath, postSlug: null };
    }
    return parsed;
  }, []);

  const [route, setRoute] = useState<RoutePath>(initialLoc.route);
  const [postSlug, setPostSlug] = useState<string | null>(initialLoc.postSlug);

  const [worksView, setWorksView] = useState<"cards" | "starmap">(() => {
    if (typeof window === "undefined") return "cards";
    const params = new URLSearchParams(window.location.search);
    return params.get("view") === "starmap" || params.get("theme") === "works" ? "starmap" : "cards";
  });

  const [cmdOpen, setCmdOpen] = useState(false);
  const [selectedWorkId, setSelectedWorkId] = useState<string | null>(null);
  const [globeFullscreen, setGlobeFullscreen] = useState(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    return initialLoc.route === "/" && params.get("globe") === "full";
  });
  const [globeFocus, setGlobeFocus] = useState<GlobeFocusRequest | null>(null);
  const [audioDockOpen, setAudioDockOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    return Boolean(params.get("voice"));
  });
  const [audioDockTab, setAudioDockTab] = useState<"music" | "voice">(() => {
    if (typeof window === "undefined") return "music";
    const params = new URLSearchParams(window.location.search);
    return params.get("voice") ? "voice" : "music";
  });

  const langRef = useRef<Lang>(lang);
  langRef.current = lang;
  const routeRef = useRef<RoutePath>(route);
  routeRef.current = route;

  const audioBusRef = useRef<StudioAudioBus | null>(null);
  if (!audioBusRef.current) {
    audioBusRef.current = new StudioAudioBus({
      getLang: () => langRef.current,
      onProjectCue: workId => {
        if (routeRef.current === "/") {
          const city = GLOBE_CITIES.find(c => c.workId === workId);
          if (city) {
            setGlobeFocus({ lat: city.lat, lon: city.lon, zoom: 4.2, workId, nonce: Date.now() + Math.random() });
          }
        }
      }
    });
  }
  const audioBus = audioBusRef.current;
  const [audioState, setAudioState] = useState<AudioBusSnapshot>(() => audioBus.getSnapshot());

  useEffect(() => {
    const unsub = audioBus.subscribe(() => setAudioState(audioBus.getSnapshot()));
    return () => {
      unsub();
    };
  }, [audioBus]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const voiceParam = params.get("voice");
    if (voiceParam) {
      const allowed = new Set(["all", "summary2026", "outlook2027", "projects"]);
      const chapter = allowed.has(voiceParam) ? voiceParam : "all";
      try {
        audioBus.playVoice(chapter);
      } catch {
        // Browser autoplay policy may block until user click; dock stays open on Voice tab
      }
    }
  }, [audioBus]);

  const atmosphere = useMemo(() => getSeasonalAtmosphere(new Date()), []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.lang = lang === "en" ? "en" : "zh-CN";
    if (atmosphere.active) {
      root.dataset.atmosphere = atmosphere.id;
      root.style.setProperty("--seasonal-accent-dark", atmosphere.accentDark);
      root.style.setProperty("--seasonal-accent-light", atmosphere.accentLight);
    } else {
      delete root.dataset.atmosphere;
      root.style.removeProperty("--seasonal-accent-dark");
      root.style.removeProperty("--seasonal-accent-light");
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#f7f5f0" : "#0b0f17");
    writeStorage("hm_theme", theme);
  }, [theme, lang, atmosphere]);

  useEffect(() => {
    writeStorage("hm_lang", lang);
  }, [lang]);

  useEffect(() => {
    const onPop = () => {
      const parsed = parseLocation(window.location.pathname);
      setRoute(parsed.route);
      setPostSlug(parsed.postSlug);
      const params = new URLSearchParams(window.location.search);
      if (params.get("view") === "starmap") setWorksView("starmap");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen(prev => !prev);
      } else if (e.key === "Escape") {
        if (cmdOpen) setCmdOpen(false);
        else if (selectedWorkId) setSelectedWorkId(null);
        else if (globeFullscreen) setGlobeFullscreen(false);
        else if (audioDockOpen) setAudioDockOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cmdOpen, selectedWorkId, globeFullscreen, audioDockOpen]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => (prev === "dark" ? "light" : "dark"));
  }, []);

  const toggleLang = useCallback(() => {
    setLang(prev => (prev === "zh" ? "en" : "zh"));
  }, []);

  const navigate = useCallback(
    (next: RoutePath, opts?: { worksView?: "cards" | "starmap"; openGlobeFs?: boolean }) => {
      if (opts?.worksView) setWorksView(opts.worksView);
      const url = next === "/works" && opts?.worksView === "starmap" ? "/works?view=starmap" : next;
      if (window.location.pathname + window.location.search !== url) {
        window.history.pushState({}, "", url);
      }
      setRoute(next);
      setPostSlug(null);
      if (opts?.openGlobeFs) {
        setGlobeFullscreen(true);
      } else if (next !== "/") {
        setGlobeFullscreen(false);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    []
  );

  const openPost = useCallback((slug: string) => {
    const url = `/posts/${encodeURIComponent(slug)}`;
    if (window.location.pathname !== url) {
      window.history.pushState({}, "", url);
    }
    setRoute("/blog");
    setPostSlug(slug);
    setGlobeFullscreen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const openWorkById = useCallback((id: string) => {
    if (ALL_WORKS.some(w => w.id === id)) setSelectedWorkId(id);
  }, []);

  const closeWork = useCallback(() => setSelectedWorkId(null), []);

  const requestGlobeFocus = useCallback((req: Omit<GlobeFocusRequest, "nonce">) => {
    setRoute("/");
    setPostSlug(null);
    if (window.location.pathname !== "/") {
      window.history.pushState({}, "", "/");
    }
    setGlobeFocus({ ...req, nonce: Date.now() + Math.random() });
  }, []);

  const selectedWork = useMemo(
    () => (selectedWorkId ? ALL_WORKS.find(w => w.id === selectedWorkId) ?? null : null),
    [selectedWorkId]
  );

  const value: StudioContextValue = {
    theme,
    toggleTheme,
    lang,
    toggleLang,
    t: COPY[lang],
    route,
    postSlug,
    navigate,
    openPost,
    worksView,
    setWorksView,
    cmdOpen,
    setCmdOpen,
    selectedWork,
    openWorkById,
    closeWork,
    globeFullscreen,
    setGlobeFullscreen,
    globeFocus,
    requestGlobeFocus,
    atmosphere,
    audioBus,
    audioState,
    audioDockOpen,
    setAudioDockOpen,
    audioDockTab,
    setAudioDockTab
  };

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error("useStudio must be used inside StudioProvider");
  return ctx;
}
