import { useEffect, useMemo, useState } from 'react';
import { BannerAd } from './ads/BannerAd';
import { RelatedApps } from './components/RelatedApps';
import { APP_NAME } from './config';
import { AD_GROUP_ID } from './ads/config';
import { bumpInterstitial } from './ads/interstitial';
import { canShowRewarded, showRewarded } from './ads/rewarded';
import {
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  CoinIcon,
  GiftIcon,
  HeartIcon,
  NoSmokeIcon,
  PiggyIcon,
  ResetIcon,
  ShieldIcon,
} from './components/icons';
import {
  DAY_MS,
  DEFAULT_PACK_PRICE,
  FUN_ITEMS,
  HEALTH_MILESTONES,
  cheerMessage,
  computeStats,
  formatRemain,
  funCount,
  isMilestoneReached,
  mergeHistory,
  nextHealthMilestone,
  projectedSaving,
  type QuitHistory,
  type QuitSettings,
} from './core/quit';
import {
  clearSettings,
  loadHistory,
  loadSettings,
  loadUrgeCount,
  saveHistory,
  saveSettings,
  saveUrgeCount,
} from './storage';

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/** 화면에 표시하는 최소 단위가 '분'이라 1초마다 다시 그릴 필요가 없다 */
const TICK_MS = 20_000;
/** 금연 달력에 보여줄 주 수 */
const HEATMAP_WEEKS = 5;

function todayISO(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function Setup({ history, onStart }: { history: QuitHistory; onStart: (s: QuitSettings) => void }) {
  const [date, setDate] = useState(todayISO());
  const [cigs, setCigs] = useState('10');
  const [price, setPrice] = useState(String(DEFAULT_PACK_PRICE));

  const startMs = useMemo(() => new Date(`${date}T00:00:00`).getTime(), [date]);
  const cigsN = Number(cigs);
  const priceN = Number(price);
  const futureStart = Number.isFinite(startMs) && startMs > Date.now();
  const valid =
    Number.isFinite(startMs) &&
    !futureStart &&
    Number.isFinite(cigsN) &&
    cigsN > 0 &&
    Number.isFinite(priceN) &&
    priceN > 0;

  // 입력을 바꾸는 즉시 결과가 보이도록 예상 절약액을 미리 계산해 둔다
  const month = projectedSaving(cigsN, priceN, 30);
  const year = projectedSaving(cigsN, priceN, 365);
  const restarting = history.restarts > 0 || history.bestDays > 0;

  return (
    <section className="panel">
      <div className="panel-head">
        <PiggyIcon className="accent" />
        <h2>{restarting ? '다시 시작하기' : '금연 기록 시작하기'}</h2>
      </div>
      <p className="panel-desc">
        담배 대신 저금통에 쌓이는 돈과 회복되는 건강을 실시간으로 보여드려요.
      </p>

      {restarting && (
        <div className="carry">
          <p className="carry-title">지난 도전은 사라지지 않았어요</p>
          <div className="carry-row">
            <span>최고 기록</span>
            <strong>{history.bestDays.toLocaleString('ko-KR')}일</strong>
          </div>
          <div className="carry-row">
            <span>지금까지 아낀 돈</span>
            <strong>{won(history.savedBefore)}</strong>
          </div>
          <p className="carry-note">다시 시작해도 최고 기록과 누적 금액은 그대로 이어집니다.</p>
        </div>
      )}

      <div className="preview">
        <span className="preview-label">이대로 금연하면</span>
        <strong className="preview-big">한 달에 {won(month)}</strong>
        <span className="preview-sub">1년이면 약 {won(year)}을 아껴요</span>
      </div>

      <label className="field">
        <span className="field-label">금연 시작일</span>
        <input
          className="field-input"
          type="date"
          max={todayISO()}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>
      <label className="field">
        <span className="field-label">하루 흡연량 (개비)</span>
        <input
          className="field-input"
          inputMode="numeric"
          value={cigs}
          onChange={(e) => setCigs(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
        />
      </label>
      <label className="field">
        <span className="field-label">담배 한 갑 가격 (원)</span>
        <input
          className="field-input"
          inputMode="numeric"
          value={price}
          onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
        />
      </label>
      {futureStart && <p className="field-error">시작일은 오늘 또는 과거 날짜여야 해요.</p>}
      <button
        className="primary-btn"
        disabled={!valid}
        onClick={() => onStart({ startMs, cigsPerDay: cigsN, packPrice: priceN })}
      >
        {restarting ? '다시 금연 시작' : '금연 시작'}
      </button>
    </section>
  );
}

/** 금연 시작일부터 오늘까지를 채운 최근 5주 달력 */
function QuitCalendar({ startMs, now }: { startMs: number; now: number }) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const sunday = today.getTime() - today.getDay() * DAY_MS;
  const first = sunday - (HEATMAP_WEEKS - 1) * 7 * DAY_MS;
  const startDay = new Date(startMs);
  startDay.setHours(0, 0, 0, 0);

  const cells = Array.from({ length: HEATMAP_WEEKS * 7 }, (_, i) => {
    const ms = first + i * DAY_MS;
    const classes = ['q-cell'];
    if (ms > today.getTime()) classes.push('future');
    else if (ms >= startDay.getTime()) classes.push('on');
    if (ms === today.getTime()) classes.push('today');
    if (ms === startDay.getTime()) classes.push('start');
    return { ms, cls: classes.join(' ') };
  });

  return (
    <>
      <div className="q-grid">
        {cells.map((c) => (
          <span key={c.ms} className={c.cls} />
        ))}
      </div>
      <div className="q-legend">
        <span>최근 5주</span>
        <span>금연을 이어간 날</span>
      </div>
    </>
  );
}

function Dashboard({
  settings,
  history,
  onRestart,
}: {
  settings: QuitSettings;
  history: QuitHistory;
  onRestart: (urges: number) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [urges, setUrges] = useState(() => loadUrgeCount());
  const [cheer, setCheer] = useState<string | null>(null);
  const [confirmRestart, setConfirmRestart] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(t);
  }, []);

  const stats = computeStats(settings, now);
  const upcoming = nextHealthMilestone(stats.elapsedMs);
  const best = Math.max(history.bestDays, stats.days);
  const totalSaved = history.savedBefore + stats.moneySaved;
  const totalUrges = history.urgesBefore + urges;

  const holdUrge = () => {
    const next = urges + 1;
    setUrges(next);
    saveUrgeCount(next);
    setCheer(cheerMessage(next - 1));
    // 사용자의 능동 액션 5회째에 전면광고 1회 — 결과 화면을 가리지 않는 지점
    bumpInterstitial(5);
  };

  return (
    <>
      <section className="hero">
        <div className="hero-row">
          <ClockIcon />
          <span className="hero-label">금연 경과</span>
        </div>
        <p className="hero-big">
          {stats.days}일 {stats.hours}시간 {stats.minutes}분
        </p>
        <div className="hero-stats">
          <div className="hero-stat">
            <CoinIcon />
            <span className="hero-stat-label">아낀 돈</span>
            <strong>{won(stats.moneySaved)}</strong>
          </div>
          <div className="hero-stat">
            <NoSmokeIcon />
            <span className="hero-stat-label">안 피운 담배</span>
            <strong>{stats.cigsAvoided.toLocaleString('ko-KR')}개비</strong>
          </div>
        </div>
        {upcoming !== null && (
          <p className="hero-next">
            다음 단계 &lsquo;{upcoming.milestone.title}&rsquo;까지 {formatRemain(upcoming.remainMs)}
          </p>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <CalendarIcon className="accent" />
          <h2>금연 달력</h2>
        </div>
        <QuitCalendar startMs={settings.startMs} now={now} />
        <div className="record-row">
          <div className="record-box">
            <span className="record-k">최고 기록</span>
            <strong className="record-v">{best.toLocaleString('ko-KR')}일</strong>
          </div>
          <div className="record-box">
            <span className="record-k">누적 절약</span>
            <strong className="record-v">{won(totalSaved)}</strong>
          </div>
        </div>
        {history.restarts > 0 && (
          <p className="source">
            다시 시작한 횟수 {history.restarts}번 · 이전 도전 기록까지 합산한 숫자예요.
          </p>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <ShieldIcon className="accent" />
          <h2>흡연 충동이 올 때</h2>
        </div>
        <button className="primary-btn" onClick={holdUrge}>
          한 대 참기
        </button>
        <p className="urge-count">
          지금까지 <strong>{totalUrges.toLocaleString('ko-KR')}번</strong> 참았어요
        </p>
        {cheer !== null && <p className="cheer">{cheer}</p>}
      </section>

      <section className="panel">
        <div className="panel-head">
          <HeartIcon className="accent" />
          <h2>건강 회복 타임라인</h2>
        </div>
        <ul className="timeline">
          {HEALTH_MILESTONES.map((m) => {
            const reached = isMilestoneReached(m, stats.elapsedMs);
            return (
              <li key={m.title} className={reached ? 'milestone done' : 'milestone'}>
                <span className="milestone-mark">{reached ? <CheckIcon /> : <ClockIcon />}</span>
                <div>
                  <p className="milestone-title">
                    {m.title}
                    {reached && <em className="badge">달성</em>}
                  </p>
                  <p className="milestone-desc">{m.desc}</p>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="source">건강 회복 단계 문구는 보건복지부 금연 안내 공개 자료를 참고했어요.</p>
      </section>

      <section className="panel">
        <div className="panel-head">
          <GiftIcon className="accent" />
          <h2>아낀 돈으로 할 수 있는 것</h2>
        </div>
        <ul className="fun-list">
          {FUN_ITEMS.map((item) => (
            <li key={item.label} className="fun-item">
              <span className="fun-label">{item.label}</span>
              <span className="fun-count">
                {funCount(stats.moneySaved, item).toLocaleString('ko-KR')}
                {item.unit}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <button
        className="ghost-btn"
        onClick={() => {
          if (!confirmRestart) {
            setConfirmRestart(true);
            return;
          }
          onRestart(urges);
        }}
      >
        <ResetIcon />
        {confirmRestart ? '한 번 더 누르면 새 도전을 시작해요' : '다시 시작하기'}
      </button>
      <p className="restart-note">
        다시 시작해도 최고 기록 {best.toLocaleString('ko-KR')}일과 누적 {won(totalSaved)}은 그대로
        남아요.
      </p>
    </>
  );
}

/** 보너스 타임라인에 쓸 구간(일). 금액·시간만 다룬다(건강 문구 없음). */
const SAVING_STEPS: readonly number[] = [30, 100, 180, 365, 1095];

function stepLabel(days: number): string {
  if (days === 30) return '30일째';
  if (days === 100) return '100일째';
  if (days === 180) return '6개월째';
  if (days === 365) return '1년째';
  return '3년째';
}

/** 보너스 — 앞으로의 절약액 예상표. 위 화면은 광고 없이 그대로 쓸 수 있다. */
function BonusSaving({ settings, history }: { settings: QuitSettings; history: QuitHistory }) {
  const [bonus, setBonus] = useState(false);
  const [bonusLoading, setBonusLoading] = useState(false);
  const unlockBonus = () => {
    if (bonus || bonusLoading) return;
    setBonusLoading(true);
    showRewarded({ onReward: () => setBonus(true), onClose: () => setBonusLoading(false) });
  };

  const now = Date.now();
  const stats = computeStats(settings, now);
  const rows = SAVING_STEPS.map((d) => {
    const atMs = settings.startMs + d * DAY_MS;
    return {
      days: d,
      reached: stats.elapsedMs >= d * DAY_MS,
      date: new Date(atMs).toLocaleDateString('ko-KR'),
      remainMs: atMs - now,
      money: projectedSaving(settings.cigsPerDay, settings.packPrice, d),
      cigs: Math.floor(settings.cigsPerDay * d),
    };
  });

  return (
    <>
      {canShowRewarded() && !bonus && (
        <button className="bonus-cta" onClick={unlockBonus} disabled={bonusLoading}>
          {bonusLoading ? '광고 확인 중' : '광고 보고 앞으로 얼마나 모이는지 보기'}
        </button>
      )}
      {bonus && (
        <section className="panel">
          <div className="panel-head">
            <PiggyIcon className="accent" />
            <h2>저금통 예상 적립표</h2>
          </div>
          <ul className="timeline">
            {rows.map((r) => (
              <li key={r.days} className={r.reached ? 'milestone done' : 'milestone'}>
                <span className="milestone-mark">{r.reached ? <CheckIcon /> : <ClockIcon />}</span>
                <div>
                  <p className="milestone-title">
                    {stepLabel(r.days)} · {won(r.money)}
                    {r.reached && <em className="badge">달성</em>}
                  </p>
                  <p className="milestone-desc">
                    {r.date} · 안 피운 담배 {r.cigs.toLocaleString('ko-KR')}개비
                    {!r.reached && ` · ${formatRemain(r.remainMs)} 남음`}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <div className="record-row">
            <div className="record-box">
              <span className="record-k">지금까지 누적</span>
              <strong className="record-v">{won(history.savedBefore + stats.moneySaved)}</strong>
            </div>
            <div className="record-box">
              <span className="record-k">3년이면</span>
              <strong className="record-v">
                {won(projectedSaving(settings.cigsPerDay, settings.packPrice, 1095))}
              </strong>
            </div>
          </div>
          <p className="source">
            지금 설정한 하루 {settings.cigsPerDay}개비 · 한 갑 {won(settings.packPrice)} 기준으로
            계산한 금액이에요.
          </p>
        </section>
      )}
    </>
  );
}

export function App() {
  const [settings, setSettings] = useState<QuitSettings | null>(() => loadSettings());
  const [history, setHistory] = useState<QuitHistory>(() => loadHistory());

  return (
    <div className="app">
      <header>
        <h1 className="hdr-title">금연 기록</h1>
        <p className="hdr-sub">피우지 않은 만큼 쌓이는 돈과 건강</p>
      </header>

      {settings === null ? (
        <Setup
          history={history}
          onStart={(s) => {
            saveSettings(s);
            saveUrgeCount(0);
            setSettings(s);
          }}
        />
      ) : (
        <Dashboard
          settings={settings}
          history={history}
          onRestart={(urges) => {
            // 진행 중이던 기록을 누적으로 넘긴 뒤에 새 도전을 연다
            const merged = mergeHistory(history, computeStats(settings, Date.now()), urges);
            saveHistory(merged);
            setHistory(merged);
            clearSettings();
            setSettings(null);
          }}
        />
      )}

      <p className="disclaimer">
        본 앱의 계산 결과와 건강 정보는 참고용이며 의학적 조언이 아닙니다. 금연 치료가 필요한 경우
        의료 전문가 또는 보건소 금연클리닉과 상담하세요.
      </p>

      {settings !== null && <BonusSaving settings={settings} history={history} />}

      <RelatedApps apps={['mujichul', 'jeokgeummate']} currentAppName={APP_NAME} />

      {/* 배너는 sticky라 마지막에 와야 화면 하단에 붙는다 */}
      <BannerAd adGroupId={AD_GROUP_ID} />
    </div>
  );
}
