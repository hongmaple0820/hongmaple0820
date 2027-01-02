import test from "node:test";
import assert from "node:assert/strict";
import { cstParts, lunarParts, nextLunarNewYear, selectTheme, getFestivalCountdown, getSeasonalAtmosphere } from "../src/engines/calendar.mjs";

const cst = iso => new Date(iso);

test("China Standard Time boundary avoids UTC off-by-one errors", () => {
  const justAfterMidnightCst = cst("2026-12-31T16:30:00Z"); // 2027-01-01 00:30+08:00
  assert.deepEqual(cstParts(justAfterMidnightCst), { year: 2027, month: 1, day: 1 });
  assert.equal(selectTheme(justAfterMidnightCst), "newyear");
  const cd = getFestivalCountdown("newyear", justAfterMidnightCst);
  assert.equal(cd.isFestivalActive, true);
  assert.equal(cd.days, 36, "2027-01-01 to 2027-02-06 Lunar New Year is 36 days, never 365");
  assert.match(cd.celebrateZh, /2027 元旦快乐/);
  assert.match(cd.labelZh, /距 2027 春节还有/);
});

test("New Year countdown is exact on Dec 30, Dec 31, Jan 1 and Jan 2", () => {
  const dec30 = getFestivalCountdown("newyear", cst("2026-12-30T12:00:00+08:00"));
  assert.equal(dec30.days, 2);
  assert.equal(dec30.isFestivalActive, false);
  assert.match(dec30.labelZh, /距 2027 年元旦还有/);

  const dec31 = getFestivalCountdown("newyear", cst("2026-12-31T23:55:00+08:00"));
  assert.equal(dec31.days, 1);

  const jan1 = getFestivalCountdown("newyear", cst("2027-01-01T15:33:00+08:00"));
  assert.equal(jan1.days, 36);
  assert.equal(jan1.isFestivalActive, true);

  const jan2 = getFestivalCountdown("newyear", cst("2027-01-02T09:00:00+08:00"));
  assert.equal(jan2.days, 35);
  assert.equal(jan2.isFestivalActive, true);
});

test("Spring Festival countdown never shows 354 days on lunar new year day", () => {
  const eve = getFestivalCountdown("spring", cst("2027-02-05T10:00:00+08:00"));
  assert.equal(eve.days, 1);
  assert.equal(eve.isFestivalActive, false);
  assert.match(eve.labelZh, /距 2027 年春节还有/);

  const day1 = getFestivalCountdown("spring", cst("2027-02-06T10:00:00+08:00"));
  assert.equal(day1.days, 0);
  assert.equal(day1.isFestivalActive, true);
  assert.match(day1.celebrateZh, /正月初一/);

  const day4 = getFestivalCountdown("spring", cst("2027-02-09T10:00:00+08:00"));
  assert.equal(day4.isFestivalActive, false);
  assert.equal(day4.target.year, 2028);
  assert.match(day4.labelZh, /距 2028 年春节还有/);
  assert.equal(day4.days, 351);
});

test("Maple theme shows Spring Festival countdown within 45 days before Lunar New Year", () => {
  const jan10 = getFestivalCountdown("maple", cst("2027-01-10T10:00:00+08:00"));
  assert.ok(jan10);
  assert.equal(jan10.days, 27);
  assert.match(jan10.labelZh, /距 2027 年春节还有/);

  const june = getFestivalCountdown("maple", cst("2027-06-20T10:00:00+08:00"));
  assert.equal(june, null);
});

test("HKO lunar calibration matches published dates", () => {
  assert.deepEqual(lunarParts(cst("2026-02-17T04:00:00+08:00")), { month: 1, day: 1, leap: false });
  assert.deepEqual(lunarParts(cst("2027-02-06T04:00:00+08:00")), { month: 1, day: 1, leap: false });
  assert.deepEqual(lunarParts(cst("2027-02-20T04:00:00+08:00")), { month: 1, day: 15, leap: false });
  assert.deepEqual(lunarParts(cst("2027-06-09T04:00:00+08:00")), { month: 5, day: 5, leap: false });
  assert.deepEqual(lunarParts(cst("2027-09-15T04:00:00+08:00")), { month: 8, day: 15, leap: false });
  assert.equal(nextLunarNewYear(cst("2027-01-01T08:00:00+08:00")).days, 36);
});
