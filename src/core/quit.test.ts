import { describe, expect, it } from 'vitest';
import {
  CHEER_MESSAGES,
  CIGS_PER_PACK,
  DAY_MS,
  DEFAULT_PACK_PRICE,
  FUN_ITEMS,
  HEALTH_MILESTONES,
  HOUR_MS,
  MINUTE_MS,
  cheerMessage,
  computeStats,
  elapsedSince,
  funCount,
  isMilestoneReached,
} from './quit';

const NOW = 1_800_000_000_000;

describe('elapsedSince', () => {
  it('시작이 미래면 0', () => {
    expect(elapsedSince(NOW + 1, NOW)).toBe(0);
    expect(elapsedSince(NOW + 365 * DAY_MS, NOW)).toBe(0);
  });

  it('NaN·Infinity 입력이면 0', () => {
    expect(elapsedSince(NaN, NOW)).toBe(0);
    expect(elapsedSince(NOW, Infinity)).toBe(0);
  });

  it('정상 경과 계산', () => {
    expect(elapsedSince(NOW - DAY_MS, NOW)).toBe(DAY_MS);
  });
});

describe('computeStats', () => {
  const base = { cigsPerDay: 10, packPrice: DEFAULT_PACK_PRICE };

  it('미래 시작일 방어 — 전부 0', () => {
    const s = computeStats({ startMs: NOW + DAY_MS, ...base }, NOW);
    expect(s).toEqual({ elapsedMs: 0, days: 0, hours: 0, minutes: 0, cigsAvoided: 0, moneySaved: 0 });
  });

  it('정확히 1일: 개비·금액이 정수로 맞아떨어진다', () => {
    const s = computeStats({ startMs: NOW - DAY_MS, ...base }, NOW);
    expect(s.days).toBe(1);
    expect(s.hours).toBe(0);
    expect(s.cigsAvoided).toBe(10);
    // 10개비 = 반 갑 = 2,250원
    expect(s.moneySaved).toBe((10 * DEFAULT_PACK_PRICE) / CIGS_PER_PACK);
  });

  it('일/시간/분 분해', () => {
    const s = computeStats({ startMs: NOW - (2 * DAY_MS + 3 * HOUR_MS + 4 * MINUTE_MS), ...base }, NOW);
    expect([s.days, s.hours, s.minutes]).toEqual([2, 3, 4]);
  });

  it('반나절 경과 — 개비는 내림', () => {
    const s = computeStats({ startMs: NOW - DAY_MS / 2, cigsPerDay: 9, packPrice: 4500 }, NOW);
    expect(s.cigsAvoided).toBe(4); // 4.5 → 4
    expect(s.moneySaved).toBe(Math.floor((4.5 * 4500) / 20)); // 1012
  });

  it('음수·NaN 설정값은 0으로 클램프', () => {
    const s = computeStats({ startMs: NOW - DAY_MS, cigsPerDay: -5, packPrice: NaN }, NOW);
    expect(s.cigsAvoided).toBe(0);
    expect(s.moneySaved).toBe(0);
    expect(s.days).toBe(1);
  });

  it('1년 경과 장기 누적 — 정수 금액', () => {
    const s = computeStats({ startMs: NOW - 365 * DAY_MS, cigsPerDay: 20, packPrice: 4500 }, NOW);
    expect(s.days).toBe(365);
    expect(s.cigsAvoided).toBe(365 * 20);
    expect(s.moneySaved).toBe(365 * 4500);
    expect(Number.isInteger(s.moneySaved)).toBe(true);
  });
});

describe('HEALTH_MILESTONES', () => {
  it('5단계(20분/12시간/2주/1개월/1년) 오름차순', () => {
    expect(HEALTH_MILESTONES.map((m) => m.atMs)).toEqual([
      20 * MINUTE_MS,
      12 * HOUR_MS,
      14 * DAY_MS,
      30 * DAY_MS,
      365 * DAY_MS,
    ]);
  });

  it('경계값: 정확히 달성 시각이면 달성, 1ms 전이면 미달성', () => {
    const m = HEALTH_MILESTONES[0];
    expect(isMilestoneReached(m, m.atMs)).toBe(true);
    expect(isMilestoneReached(m, m.atMs - 1)).toBe(false);
  });
});

describe('funCount', () => {
  it('치킨 환산 내림', () => {
    const chicken = FUN_ITEMS[0];
    expect(funCount(23_000, chicken)).toBe(1);
    expect(funCount(45_999, chicken)).toBe(1);
    expect(funCount(46_000, chicken)).toBe(2);
  });

  it('0원·음수·NaN이면 0', () => {
    for (const item of FUN_ITEMS) {
      expect(funCount(0, item)).toBe(0);
      expect(funCount(-100, item)).toBe(0);
      expect(funCount(NaN, item)).toBe(0);
    }
  });
});

describe('cheerMessage', () => {
  it('횟수에 따라 순환하며 항상 문자열을 돌려준다', () => {
    expect(cheerMessage(0)).toBe(CHEER_MESSAGES[0]);
    expect(cheerMessage(CHEER_MESSAGES.length)).toBe(CHEER_MESSAGES[0]);
    expect(cheerMessage(-3)).toBeTypeOf('string');
    expect(cheerMessage(NaN)).toBe(CHEER_MESSAGES[0]);
  });
});
