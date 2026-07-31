import { STORAGE_PREFIX } from './config';
import { DEFAULT_PACK_PRICE, type QuitSettings } from './core/quit';

const SETTINGS_KEY = `${STORAGE_PREFIX}settings`;
const URGES_KEY = `${STORAGE_PREFIX}urges`;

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

export function clearSettings(): void {
  try {
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(URGES_KEY);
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
