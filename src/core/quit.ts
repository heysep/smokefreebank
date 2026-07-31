/**
 * 금연 저금통 핵심 계산 — 순수 함수. UI·저장소와 무관하게 단위 테스트된다.
 * 금액은 원 단위 정수로만 노출한다(내부 곱셈은 ms 단위 정수 시간 기반).
 */

export const DEFAULT_PACK_PRICE = 4500; // 담배 한 갑 기본가(원)
export const CIGS_PER_PACK = 20; // 한 갑 개비 수
export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

export interface QuitSettings {
  /** 금연 시작 시각 (epoch ms) */
  startMs: number;
  /** 하루 흡연량(개비) */
  cigsPerDay: number;
  /** 담배 한 갑 가격(원) */
  packPrice: number;
}

export interface QuitStats {
  /** 경과 ms (시작이 미래·유효하지 않으면 0) */
  elapsedMs: number;
  /** 경과 만 단위: 일/시간/분 */
  days: number;
  hours: number;
  minutes: number;
  /** 안 피운 개비 수(내림, 정수) */
  cigsAvoided: number;
  /** 아낀 돈(원, 내림 정수) */
  moneySaved: number;
}

function clampNonNegative(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** 시작 시각이 미래거나 값이 깨져 있으면 0을 돌려주는 방어적 경과 시간 */
export function elapsedSince(startMs: number, nowMs: number): number {
  if (!Number.isFinite(startMs) || !Number.isFinite(nowMs)) return 0;
  return Math.max(0, nowMs - startMs);
}

export function computeStats(settings: QuitSettings, nowMs: number): QuitStats {
  const cigsPerDay = clampNonNegative(settings.cigsPerDay);
  const packPrice = clampNonNegative(settings.packPrice);
  const elapsedMs = elapsedSince(settings.startMs, nowMs);

  const days = Math.floor(elapsedMs / DAY_MS);
  const hours = Math.floor((elapsedMs % DAY_MS) / HOUR_MS);
  const minutes = Math.floor((elapsedMs % HOUR_MS) / MINUTE_MS);

  // 개비·금액 모두 ms 단위 경과 시간에 한 번만 비례 계산(누적 오차 없음)
  const cigsExact = (elapsedMs / DAY_MS) * cigsPerDay;
  const cigsAvoided = Math.floor(cigsExact);
  const moneySaved = Math.floor((cigsExact * packPrice) / CIGS_PER_PACK);

  return { elapsedMs, days, hours, minutes, cigsAvoided, moneySaved };
}

/** 건강 회복 타임라인 — 보건복지부 금연두드림 공개 자료 기준 문구 */
export interface HealthMilestone {
  atMs: number;
  title: string;
  desc: string;
}

export const HEALTH_MILESTONES: readonly HealthMilestone[] = [
  {
    atMs: 20 * MINUTE_MS,
    title: '20분 후',
    desc: '혈압과 맥박이 정상 수준으로 떨어지기 시작합니다.',
  },
  {
    atMs: 12 * HOUR_MS,
    title: '12시간 후',
    desc: '혈중 일산화탄소 농도가 정상 수준으로 회복됩니다.',
  },
  {
    atMs: 14 * DAY_MS,
    title: '2주 후',
    desc: '혈액 순환과 폐 기능이 개선되기 시작합니다.',
  },
  {
    atMs: 30 * DAY_MS,
    title: '1개월 후',
    desc: '기침과 숨 가쁨이 줄어들고 폐 섬모가 회복됩니다.',
  },
  {
    atMs: 365 * DAY_MS,
    title: '1년 후',
    desc: '관상동맥질환 위험이 흡연자의 절반 수준으로 낮아집니다.',
  },
];

export function isMilestoneReached(milestone: HealthMilestone, elapsedMs: number): boolean {
  return elapsedMs >= milestone.atMs;
}

/** 아낀 돈 재미 환산 항목 (이모지 금지 — 텍스트 라벨만) */
export interface FunItem {
  label: string;
  unit: string;
  unitPrice: number;
}

export const FUN_ITEMS: readonly FunItem[] = [
  { label: '치킨', unit: '마리', unitPrice: 23_000 },
  { label: '아메리카노', unit: '잔', unitPrice: 4_500 },
  { label: '영화 관람', unit: '번', unitPrice: 15_000 },
  { label: '국내 왕복 KTX', unit: '번', unitPrice: 120_000 },
];

export function funCount(money: number, item: FunItem): number {
  if (!Number.isFinite(money) || money <= 0) return 0;
  return Math.floor(money / item.unitPrice);
}

/** 흡연 충동을 참았을 때 보여줄 응원 문구 — 횟수에 따라 순환 */
export const CHEER_MESSAGES: readonly string[] = [
  '잘 참았어요. 충동은 3분이면 지나갑니다.',
  '지금 이 순간의 선택이 폐를 회복시키고 있어요.',
  '물 한 잔 마시고 깊게 숨 쉬어 보세요. 이미 이기고 있습니다.',
  '한 개비의 유혹보다 저금통이 더 무거워지고 있어요.',
  '참은 횟수만큼 몸이 젊어지고 있습니다.',
];

export function cheerMessage(urgeCount: number): string {
  const idx = Math.abs(Math.trunc(Number.isFinite(urgeCount) ? urgeCount : 0)) % CHEER_MESSAGES.length;
  return CHEER_MESSAGES[idx];
}
