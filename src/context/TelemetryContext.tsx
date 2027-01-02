import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  TELEMETRY_API,
  TELEMETRY_SITE,
  VERCOUNT_FALLBACK_SCRIPT,
  VERCOUNT_PRIMARY_SCRIPT,
  VERCOUNT_TIMEOUT_MS,
  canCountWorkerHit,
  fetchWorkerTelemetry,
  getTelemetryAccessMode,
  hasLandedVercountText,
  isLocalPreviewHost,
  isNativeAppShell,
  isSharedMirrorHost,
  resolveWorkerTelemetry,
  writeTelemetryCache,
  type TelemetryAccessMode,
  type TelemetryStatus,
  type VercountStatus,
  type WorkerHudSnapshot
} from "@/engines/dual-telemetry.mjs";

export interface TelemetryContextValue {
  vercountState: VercountStatus;
  sitePv: string;
  siteUv: string;
  workerState: TelemetryStatus;
  workerSnapshot: WorkerHudSnapshot | null;
  accessMode: TelemetryAccessMode;
}

const DEFAULT_VALUE: TelemetryContextValue = {
  vercountState: "loading",
  sitePv: "—",
  siteUv: "—",
  workerState: "loading",
  workerSnapshot: null,
  accessMode: "read-only"
};

const TelemetryContext = createContext<TelemetryContextValue>(DEFAULT_VALUE);

export function TelemetryProvider({ children }: { children: React.ReactNode }) {
  const [vercountState, setVercountState] = useState<VercountStatus>("loading");
  const [sitePv, setSitePv] = useState<string>("—");
  const [siteUv, setSiteUv] = useState<string>("—");
  const [workerState, setWorkerState] = useState<TelemetryStatus>("loading");
  const [workerSnapshot, setWorkerSnapshot] = useState<WorkerHudSnapshot | null>(null);
  const [accessMode, setAccessMode] = useState<TelemetryAccessMode>(() =>
    typeof window === "undefined" ? "read-only" : getTelemetryAccessMode()
  );

  const sitePvRef = useRef<HTMLSpanElement | null>(null);
  const siteUvRef = useRef<HTMLSpanElement | null>(null);

  // 1) Vercount source: Site PV & Site UV only (single DOM anchor for entire SPA)
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    const { protocol, hostname } = window.location;
    if (isSharedMirrorHost(hostname)) {
      setVercountState("mirror");
      return;
    }
    if (isNativeAppShell() || isLocalPreviewHost(protocol, hostname) || navigator.webdriver) {
      setVercountState("offline");
      return;
    }

    let disposed = false;
    let landed = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const syncFromDom = (): boolean => {
      if (disposed) return false;
      const pvText = sitePvRef.current?.textContent?.trim() || "";
      const uvText = siteUvRef.current?.textContent?.trim() || "";
      const pvOk = hasLandedVercountText(pvText);
      const uvOk = hasLandedVercountText(uvText);
      if (pvOk) setSitePv(pvText);
      if (uvOk) setSiteUv(uvText);
      if (pvOk || uvOk) {
        landed = true;
        if (timeoutId) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
        setVercountState("ready");
        return true;
      }
      return false;
    };

    if (syncFromDom()) return;

    let observer: MutationObserver | null = null;
    if (typeof MutationObserver !== "undefined") {
      observer = new MutationObserver(() => {
        syncFromDom();
      });
      for (const el of [sitePvRef.current, siteUvRef.current]) {
        if (el) {
          observer.observe(el, { childList: true, characterData: true, subtree: true });
        }
      }
    }

    const markOffline = () => {
      if (disposed || landed) return;
      setVercountState("offline");
    };

    const injectScript = (src: string, onFail: () => void) => {
      if (disposed || landed) return;
      const existing = document.querySelector<HTMLScriptElement>(`script[data-vercount-src="${src}"]`);
      if (existing) existing.remove();
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.dataset.vercountSrc = src;
      script.onerror = () => {
        script.remove();
        onFail();
      };
      document.head.appendChild(script);
    };

    timeoutId = setTimeout(markOffline, VERCOUNT_TIMEOUT_MS);

    injectScript(VERCOUNT_PRIMARY_SCRIPT, () => {
      injectScript(VERCOUNT_FALLBACK_SCRIPT, () => {
        if (timeoutId) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
        markOffline();
      });
    });

    return () => {
      disposed = true;
      if (timeoutId) clearTimeout(timeoutId);
      if (observer) observer.disconnect();
    };
  }, []);

  // 2) First-party Worker source: Online & Today UV only (read/write separated)
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    let disposed = false;
    let pingTimer: ReturnType<typeof setInterval> | null = null;

    const stopHeartbeat = () => {
      if (pingTimer) {
        clearInterval(pingTimer);
        pingTimer = null;
      }
    };

    const sendPing = async () => {
      if (disposed || document.visibilityState === "hidden") return;
      if (!canCountWorkerHit()) return;
      const fresh = await fetchWorkerTelemetry("ping", {
        apiBase: TELEMETRY_API,
        site: TELEMETRY_SITE
      });
      if (disposed || !fresh) return;
      setWorkerSnapshot(fresh);
      setWorkerState("ready");
      writeTelemetryCache(fresh);
    };

    const startHeartbeat = (snapshot: WorkerHudSnapshot) => {
      stopHeartbeat();
      if (!canCountWorkerHit() || snapshot.heartbeat < 15) return;
      pingTimer = setInterval(() => {
        void sendPing();
      }, Math.max(15, snapshot.heartbeat) * 1000);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible" || !pingTimer) return;
      void sendPing();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    void resolveWorkerTelemetry({
      apiBase: TELEMETRY_API,
      site: TELEMETRY_SITE
    }).then(result => {
      if (disposed) return;
      setAccessMode(result.accessMode);
      if (result.status === "ready" && result.snapshot) {
        setWorkerSnapshot(result.snapshot);
        setWorkerState("ready");
        startHeartbeat(result.snapshot);
      } else {
        setWorkerState("offline");
        stopHeartbeat();
      }
    });

    return () => {
      disposed = true;
      stopHeartbeat();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <TelemetryContext.Provider
      value={{
        vercountState,
        sitePv,
        siteUv,
        workerState,
        workerSnapshot,
        accessMode
      }}
    >
      {children}
      {/* Single visually-hidden Vercount mount shared across Footer HUD and /stats panel */}
      <span className="sr-only" aria-hidden="true">
        <span ref={sitePvRef} id="vercount_value_site_pv">
          —
        </span>
        <span ref={siteUvRef} id="vercount_value_site_uv">
          —
        </span>
      </span>
    </TelemetryContext.Provider>
  );
}

export function useTelemetry(): TelemetryContextValue {
  return useContext(TelemetryContext);
}
