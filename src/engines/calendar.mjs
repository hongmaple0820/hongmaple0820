// Single source of truth for China Standard Time (Asia/Shanghai) Gregorian + Lunar
// calendar calculations, seasonal theme selection, and accurate festival countdowns.
// Zero external dependencies; shared by both browser ES modules and Node scripts.

export const TZ = "Asia/Shanghai";

// Hong Kong Observatory published civil dates for Lunar New Year (正月初一).
// Intl's Chinese calendar can drift by ±1 day when a new moon falls near midnight CST;
// calibrating each lunar year against this table keeps every day of the year accurate.
export const LUNAR_YEAR_STARTS = [
  "2025-01-29",
  "2026-02-17",
  "2027-02-06",
  "2028-01-26",
  "2029-02-13",
  "2030-02-03",
  "2031-01-23",
  "2032-02-11",
  "2033-01-31",
  "2034-02-19",
  "2035-02-08"
];

const cstDateFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "numeric",
  day: "numeric"
});

const rawLunarFmt = new Intl.DateTimeFormat("en-u-ca-chinese", {
  timeZone: TZ,
  month: "numeric",
  day: "numeric"
});

export function cstParts(date = new Date()) {
  const arr = cstDateFmt.formatToParts(date);
  const out = {};
  for (const part of arr) {
    if (part.type !== "literal") out[part.type] = Number(part.value);
  }
  return out;
}

function rawLunarParts(date) {
  const arr = rawLunarFmt.formatToParts(date);
  const rawMonth = arr.find(x => x.type === "month")?.value || "";
  const match = rawMonth.match(/^(\d+)/);
  return {
    month: match ? Number(match[1]) : 0,
    day: Number(arr.find(x => x.type === "day")?.value || 0),
    leap: /bis/i.test(rawMonth)
  };
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function dateKeyFromParts(p) {
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}

function parseDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return { year, month, day };
}

export function daysBetweenParts(a, b) {
  const utcA = Date.UTC(a.year, a.month - 1, a.day);
  const utcB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((utcB - utcA) / 86400000);
}

export function lunarParts(date = new Date()) {
  const p = cstParts(date);
  const key = dateKeyFromParts(p);
  let start = null;
  for (const value of LUNAR_YEAR_STARTS) {
    if (value <= key) start = value;
  }
  if (!start) return rawLunarParts(date);
  const s = parseDateKey(start);
  const daysSinceStart = daysBetweenParts(s, p);
  // Only month 1 (days 0..29 from HKO 正月初一) drifts when a new moon falls near
  // midnight CST in ICU; later months re-align on their own conjunction boundaries.
  if (daysSinceStart < 0 || daysSinceStart > 29) return rawLunarParts(date);
  const boundary = new Date(Date.UTC(s.year, s.month - 1, s.day, 4));
  let offset = 0;
  for (const candidate of [0, 1, -1]) {
    const probe = rawLunarParts(new Date(boundary.getTime() + candidate * 86400000));
    if (probe.month === 1 && probe.day === 1 && !probe.leap) {
      offset = candidate;
      break;
    }
  }
  if (offset === 0) return rawLunarParts(date);
  return { month: 1, day: daysSinceStart + 1, leap: false };
}

function nextKnownLunarNewYear(p) {
  const key = dateKeyFromParts(p);
  for (const startKey of LUNAR_YEAR_STARTS) {
    const target = parseDateKey(startKey);
    const delta = daysBetweenParts(p, target);
    if (delta > 0 && startKey > key) {
      return { ...target, days: delta };
    }
  }
  return null;
}

export function nextLunarNewYear(date = new Date()) {
  const p = cstParts(date);
  const l = lunarParts(date);
  if (!l.leap && l.month === 1 && l.day >= 1 && l.day <= 3) {
    return {
      year: p.year,
      month: p.month,
      day: p.day,
      days: 0,
      isSpringFestival: true,
      festivalDay: l.day
    };
  }
  const known = nextKnownLunarNewYear(p);
  if (known) {
    return { ...known, isSpringFestival: false, festivalDay: 0 };
  }
  for (let i = 1; i <= 400; i++) {
    const d = new Date(date.getTime() + i * 86400000);
    const lp = lunarParts(d);
    if (!lp.leap && lp.month === 1 && lp.day === 1) {
      return { ...cstParts(d), days: i, isSpringFestival: false, festivalDay: 0 };
    }
  }
  return null;
}

export function nextLunarFestivalDate(date, month, day, minOffset = 0) {
  for (let i = minOffset; i <= 400; i++) {
    const d = new Date(date.getTime() + i * 86400000);
    const lp = lunarParts(d);
    if (!lp.leap && lp.month === month && lp.day === day) {
      return { ...cstParts(d), days: i };
    }
  }
  throw new Error(`Could not locate lunar festival ${month}-${day}`);
}

export function selectTheme(date = new Date()) {
  const p = cstParts(date);
  const l = lunarParts(date);
  if ((p.month === 12 && p.day >= 28) || (p.month === 1 && p.day <= 2)) return "newyear";
  if (p.month === 12 && p.day >= 20 && p.day <= 26) return "christmas";
  if (!l.leap && l.month === 1 && l.day >= 1 && l.day <= 3) return "spring";
  if (!l.leap && l.month === 1 && l.day >= 14 && l.day <= 16) return "lantern";
  if (p.month === 5 && p.day >= 1 && p.day <= 5) return "mayday";
  if (!l.leap && l.month === 5 && l.day >= 4 && l.day <= 6) return "dragonboat";
  if (!l.leap && l.month === 8 && l.day >= 14 && l.day <= 16) return "midautumn";
  if (p.month === 10 && p.day >= 1 && p.day <= 7) return "national";
  return "maple";
}

const LUNAR_DAY_NAMES = ["", "初一", "初二", "初三"];

function buildSpringCountdown(date, p) {
  const lunar = nextLunarNewYear(date);
  if (!lunar) return null;
  if (lunar.isSpringFestival) {
    const dayName = LUNAR_DAY_NAMES[lunar.festivalDay] || "新春";
    return {
      kind: "spring-active",
      isFestivalActive: true,
      days: 0,
      target: { year: lunar.year, month: lunar.month, day: lunar.day },
      celebrateZh: `正月初${["", "一", "二", "三"][lunar.festivalDay] || "一"} · ${p.year} 新春大吉`,
      celebrateEn: `DAY ${lunar.festivalDay} · HAPPY LUNAR NEW YEAR`,
      labelZh: `${p.year} 农历新春 · ${dayName}`,
      labelEn: `LUNAR NEW YEAR ${p.year}`
    };
  }
  return {
    kind: "lunar",
    isFestivalActive: false,
    days: lunar.days,
    target: { year: lunar.year, month: lunar.month, day: lunar.day },
    celebrateZh: "",
    celebrateEn: "",
    labelZh: `距 ${lunar.year} 年春节还有`,
    labelEn: `DAYS TO ${lunar.year} LUNAR NEW YEAR`
  };
}

function buildNewYearCountdown(date, p) {
  // On Jan 1–2, celebrate the arrived Gregorian New Year and count down accurately to Lunar New Year.
  if (p.month === 1 && p.day <= 2) {
    const lunar = nextLunarNewYear(date);
    if (lunar && !lunar.isSpringFestival) {
      return {
        kind: "newyear-active-lunar",
        isFestivalActive: true,
        days: lunar.days,
        target: { year: lunar.year, month: lunar.month, day: lunar.day },
        celebrateZh: `${p.year} 元旦快乐`,
        celebrateEn: `HAPPY NEW YEAR ${p.year}`,
        labelZh: `${p.year} 元旦快乐 · 距 ${lunar.year} 春节还有`,
        labelEn: `HAPPY ${p.year} · DAYS TO LUNAR NEW YEAR`
      };
    }
    return {
      kind: "newyear-active",
      isFestivalActive: true,
      days: 0,
      target: { year: p.year, month: 1, day: 1 },
      celebrateZh: `${p.year} 元旦快乐`,
      celebrateEn: `HAPPY NEW YEAR ${p.year}`,
      labelZh: `${p.year} 元旦快乐 · 新章已启`,
      labelEn: `HAPPY NEW YEAR ${p.year}`
    };
  }
  const nextYear = p.year + 1;
  const target = { year: nextYear, month: 1, day: 1 };
  const days = Math.max(0, daysBetweenParts(p, target));
  return {
    kind: "year",
    isFestivalActive: false,
    days,
    target,
    celebrateZh: "",
    celebrateEn: "",
    labelZh: `距 ${nextYear} 年元旦还有`,
    labelEn: `DAYS TO ${nextYear} NEW YEAR`
  };
}

export function getFestivalCountdown(themeId, date = new Date()) {
  const p = cstParts(date);
  if (themeId === "newyear") return buildNewYearCountdown(date, p);
  if (themeId === "spring") return buildSpringCountdown(date, p);
  // In the default maple window between Jan 3 and Lunar New Year eve, show the Spring Festival countdown.
  if (themeId === "maple") {
    const lunar = nextLunarNewYear(date);
    if (lunar && !lunar.isSpringFestival && lunar.year === p.year && lunar.days <= 45) {
      return buildSpringCountdown(date, p);
    }
  }
  return null;
}

const SEASONAL_META = {
  newyear: { badgeZh: "元旦 · 新章", badgeEn: "NEW YEAR", accentDark: "#d47550", accentLight: "#b84a32" },
  christmas: { badgeZh: "冬至 · 暖灯", badgeEn: "WINTER SOLSTICE", accentDark: "#5fa897", accentLight: "#3b7c6d" },
  spring: { badgeZh: "新春 · 岁启", badgeEn: "LUNAR NEW YEAR", accentDark: "#d95b48", accentLight: "#be3c2b" },
  lantern: { badgeZh: "元宵 · 望夜", badgeEn: "LANTERN NIGHT", accentDark: "#d98c4a", accentLight: "#b86b2d" },
  mayday: { badgeZh: "立夏 · 造物", badgeEn: "CRAFT & BUILD", accentDark: "#cf744e", accentLight: "#ad5432" },
  dragonboat: { badgeZh: "端午 · 仲夏", badgeEn: "MIDSUMMER", accentDark: "#5a9f96", accentLight: "#37766e" },
  midautumn: { badgeZh: "中秋 · 望月", badgeEn: "MID-AUTUMN", accentDark: "#d4a25e", accentLight: "#a67732" },
  national: { badgeZh: "金秋 · 霜降", badgeEn: "GOLDEN AUTUMN", accentDark: "#cf5d47", accentLight: "#b3432e" }
};

/**
 * Invisible, restrained seasonal micro-atmosphere for HongMaple v8.
 * Returns { active: false } on regular days so the core Editorial Studio palette stays untouched.
 * Activates automatically ONLY during real holiday windows (no manual theme switcher).
 */
export function getSeasonalAtmosphere(date = new Date()) {
  const id = selectTheme(date);
  const p = cstParts(date);
  if (id === "maple" || !SEASONAL_META[id]) {
    return {
      id: "default",
      active: false,
      year: p.year,
      badgeZh: "",
      badgeEn: "",
      accentDark: "#c85e43",
      accentLight: "#b74735"
    };
  }
  const meta = SEASONAL_META[id];
  return {
    id,
    active: true,
    year: p.year,
    badgeZh: `${meta.badgeZh} · ${p.year}`,
    badgeEn: `${meta.badgeEn} · ${p.year}`,
    accentDark: meta.accentDark,
    accentLight: meta.accentLight
  };
}
