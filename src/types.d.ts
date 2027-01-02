import type * as THREE from "three";

declare module "@/data/works-data.mjs" {
  export interface WorkItem {
    id: string;
    name: string;
    tagline: string;
    taglineZh: string;
    summary: string;
    summaryEn: string;
    chips: string[];
    chipsEn: string[];
    tags: string;
    tagsEn: string;
    accent: number;
    emblem: string;
    siteUrl: string;
    githubUrl: string | null;
  }
  export const WORKS: WorkItem[];
  export const ONLINE_WORKS: WorkItem[];
  export const ALL_WORKS: WorkItem[];
}

declare module "@/engines/calendar.mjs" {
  export interface SeasonalAtmosphere {
    id: string;
    active: boolean;
    year: number;
    badgeZh: string;
    badgeEn: string;
    accentDark: string;
    accentLight: string;
  }
  export function selectTheme(date?: Date): string;
  export function getSeasonalAtmosphere(date?: Date): SeasonalAtmosphere;
}

declare module "@/engines/globe-data.mjs" {
  export interface GeoLandmark {
    text: string;
    textEn: string;
    lat: number;
    lon: number;
    minZoom: number;
    kind: string;
  }
  export interface WorldCity {
    name: string;
    nameEn: string;
    lat: number;
    lon: number;
    minZoom: number;
    region?: string;
    flagshipId?: string;
  }
  export const GEO_LANDMARKS: GeoLandmark[];
  export const WORLD_CITIES: WorldCity[];
}

declare module "@/engines/globe-world.mjs" {
  export type GlobeLayer = "daynight" | "hdtopo" | "orbits" | "wind";
  export type GlobeLighting = "daynight" | "daylight" | "night";
  export interface GlobeOptions {
    lighting: GlobeLighting;
    lights: boolean;
    clouds: boolean;
    atmosphere: boolean;
    orbits: boolean;
    labels: boolean;
    borders: boolean;
  }
  export interface GlobeCity {
    workId: string;
    lat: number;
    lon: number;
    city: string;
    cityEn: string;
  }
  export interface GlobeMarker {
    work: { id: string; name: string; accent: number };
    m: GlobeCity;
    holder: THREE.Object3D;
  }
  export interface GlobeState {
    group: THREE.Group;
    tilt: THREE.Group;
    spin: THREE.Group;
    earth: THREE.Mesh;
    earthMat: THREE.ShaderMaterial;
    R: number;
    center: THREE.Vector3;
    baseCenter: THREE.Vector3;
    fullscreenBlend: number;
    layer: GlobeLayer;
    opts: GlobeOptions;
    zoom: number;
    tZoom: number;
    camTilt: number;
    tCamTilt: number;
    rotY: number;
    rotX: number;
    tRotY: number;
    tRotX: number;
    vRotY: number;
    vRotX: number;
    flying: boolean;
    autoSpin: boolean;
    solarTimelapse: boolean;
    solarOffsetHours: number;
    markers: GlobeMarker[];
    tour: { active: boolean; index: number; timer: number };
    narrativePulse?: {
      holder: THREE.Group;
      active: boolean;
      lat: number;
      lon: number;
      label: string;
    };
  }
  export const GLOBE_MIN_ZOOM: number;
  export const GLOBE_MAX_ZOOM: number;
  export const DEFAULT_GLOBE_OPTS: Readonly<GlobeOptions>;
  export const GLOBE_CITIES: GlobeCity[];
  export function globeVec(lat: number, lon: number, r: number): THREE.Vector3;
  export function vecToLatLon(v: THREE.Vector3): { lat: number; lon: number };
  export function getGlobeAltitudeKm(zoom?: number): number;
  export function findNearestPlace(lat: number, lon: number): {
    name: string;
    nameEn: string;
    region?: string;
    km: number;
    flagshipId?: string;
  } | null;
  export function addGlobeWorld(opts: {
    root: THREE.Group;
    renderer: THREE.WebGLRenderer;
    theme: { leaf: number; leaf2: number; accent: number };
    workPickables: THREE.Object3D[];
    glowSprite: (color: number, scale: number, opacity?: number) => THREE.Sprite;
    centered?: boolean;
    radius?: number | null;
  }): GlobeState;
  export function setGlobeLayer(gs: GlobeState | null, layer: GlobeLayer): void;
  export function setGlobeZoom(gs: GlobeState | null, nextZoom: number): number;
  export function setGlobeProbe(gs: GlobeState | null, lat: number, lon: number): void;
  export function clearGlobeProbe(gs: GlobeState | null): void;
  export function flyGlobeToLatLon(gs: GlobeState | null, lat: number, lon: number, targetZoom?: number | null, targetTilt?: number | null): boolean;
  export function flyGlobeToWork(gs: GlobeState | null, workId: string, targetZoom?: number | null): boolean;
  export function startGlobeTour(gs: GlobeState | null, onStopCity?: (city: GlobeCity) => void): boolean;
  export function stopGlobeTour(gs: GlobeState | null): void;
  export function setGlobeSolarTimelapse(gs: GlobeState | null, enabled: boolean): boolean;
  export function setGlobeOption(gs: GlobeState | null, key: keyof GlobeOptions, value: GlobeOptions[keyof GlobeOptions]): boolean;
  export function applyGlobeOpticsPreset(gs: GlobeState | null, presetId: "clean-hd" | "night-glow" | "balanced"): GlobeOptions | null;
  export function getGlobeOptions(gs: GlobeState | null): GlobeOptions;
  export function refreshGlobeDetailTile(gs: GlobeState | null, force?: boolean): boolean;
  export function updateGlobeWorld(gs: GlobeState | null, dt: number, time: number, hoveredWork: string | null, dragging: boolean, fullscreen?: boolean): void;
  export function setGlobeNarrativePulse(gs: GlobeState | null, lat: number, lon: number, label?: string): boolean;
  export function disposeGlobeWorld(gs: GlobeState | null): void;
}

declare module "@/engines/star-map-world.mjs" {
  import type { WorkItem } from "@/data/works-data.mjs";
  export interface StarMapNode {
    id: string;
    work: WorkItem;
    group: THREE.Group;
    isOuter: boolean;
  }
  export interface StarMapState {
    pivot: THREE.Group;
    core: THREE.Mesh;
    nodes: StarMapNode[];
    pickables: THREE.Object3D[];
    rotY: number;
    rotX: number;
    tRotY: number;
    tRotX: number;
    vRotY: number;
    vRotX: number;
    dist: number;
    tDist: number;
    minDist: number;
    maxDist: number;
    autoSpin: boolean;
  }
  export function createGlowTexture(): THREE.CanvasTexture;
  export function addStarMapWorld(opts: {
    root: THREE.Group;
    mobile?: boolean;
    glowSprite: (color: number, scale: number, opacity?: number) => THREE.Sprite;
  }): StarMapState;
  export function focusWorkInStarMap(sm: StarMapState | null, workId: string): boolean;
  export function updateStarMapWorld(sm: StarMapState | null, dt: number, time: number, hoveredWork: string | null, dragging: boolean): void;
  export function disposeStarMapWorld(sm: StarMapState | null): void;
}

declare module "@/engines/briefing-data.mjs" {
  export interface BriefingChapter {
    id: string;
    no: string;
    label: string;
    labelEn: string;
    sub: string;
    subEn: string;
    icon: string;
    text: string;
    textEn: string;
  }
  export const BRIEFING_CHAPTERS: BriefingChapter[];
  export const ALL_CHAPTER_ID: string;
  export function matchProjectCue(sentence: string): { workId: string; label: string } | null;
}

declare module "@/engines/voice.mjs" {
  export interface VoiceGuideState {
    supported: boolean;
    status: "idle" | "playing" | "paused" | "error";
    chapterId: string;
    chapterLabel: string;
    index: number;
    total: number;
    text: string;
    rate: number;
    voiceName: string;
    voiceLabel: string;
    activeMode: string;
    cue: { workId: string; label: string } | null;
    error: string;
  }
  export interface VoiceGuideHandle {
    play(chapterId?: string): boolean;
    pause(): boolean;
    resume(): boolean;
    stop(): boolean;
    next(): boolean;
    prev(): boolean;
    setRate(rate: number): number;
    getState(): VoiceGuideState;
  }
  export function createVoiceGuide(opts: {
    getLang?: () => "zh" | "en";
    onState?: (s: VoiceGuideState) => void;
    onCue?: (cue: { workId: string; label: string }) => void;
  }): VoiceGuideHandle;
}
