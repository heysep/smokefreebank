import { STORAGE_PREFIX } from './config';
import { DEFAULT_PACK_PRICE, EMPTY_HISTORY, type QuitHistory, type QuitSettings } from './core/quit';

const SETTINGS_KEY = `${STORAGE_PREFIX}settings`;
const URGES_KEY = `${STORAGE_PREFIX}urges`;
/** 재시작해도 유지되는 누적 기록 — settings와 분리된 키라 기존 사용자 데이터에 영향이 없다 */
const HISTORY_KEY = `${STORAGE_PREFIX}history`;

/** 손상된 JSON·구버전 스키마가 있어도 절대 throw하지 않는다 */
export function loadSettings(): QuitSettings | null {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const p = parsed as Record<string, unknown>;
    const startMs = Number(p.startMs);
    const cigsPerDay = Number(p.cigsPerDay);
    const packPrice = Number(p.packPrice);
    if (!Number.isFinite(startMs) || !Number.isFinite(cigsPerDay) || cigsPerDay <= 0) return null;
    return {
      startMs,
      cigsPerDay,
      packPrice: Number.isFinite(packPrice) && packPrice > 0 ? packPrice : DEFAULT_PACK_PRICE,
    };
  } catch {
    return null;
  }
}

export function saveSettings(settings: QuitSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* 저장 실패는 치명적이지 않다 */
  }
}

/** 진행 중인 도전만 지운다. 누적 기록(최고 기록·누적 절약)은 남긴다. */
export function clearSettings(): void {
  try {
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(URGES_KEY);
  } catch {
    /* noop */
  }
}

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

export function loadHistory(): QuitHistory {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw === null) return EMPTY_HISTORY;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return EMPTY_HISTORY;
    const p = parsed as Record<string, unknown>;
    return {
      bestDays: num(p.bestDays),
      savedBefore: num(p.savedBefore),
      urgesBefore: num(p.urgesBefore),
      restarts: num(p.restarts),
    };
  } catch {
    return EMPTY_HISTORY;
  }
}

export function saveHistory(history: QuitHistory): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    /* noop */
  }
}

/** 누적 기록까지 전부 삭제 (사용자가 명시적으로 요청할 때만) */
export function clearEverything(): void {
  try {
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(URGES_KEY);
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    /* noop */
  }
}

export function loadUrgeCount(): number {
  try {
    const n = Number(localStorage.getItem(URGES_KEY));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function saveUrgeCount(count: number): void {
  try {
    localStorage.setItem(URGES_KEY, String(count));
  } catch {
    /* noop */
  }
}
