import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const PORT = 4733;
const BASE = `http://127.0.0.1:${PORT}`;
const ALLOWED = [/ReactNativeWebView is not available/, /Failed to load resource/];
let passed = 0;
const ok = (c, l) => { if (!c) throw new Error('FAIL: ' + l); passed++; console.log('  ok - ' + l); };
const server = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { shell: true, stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const setInput = (page, selector, v) => page.evaluate(({ sel, val }) => {
  const el = document.querySelector(sel);
  Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(el, val);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}, { sel: selector, val: v });

const clickBtn = (page, name) => page.evaluate((n) => {
  [...document.querySelectorAll('button')].find((b) => b.innerText.includes(n))?.click();
}, name);

let browser;
try {
  let up = false;
  for (let i = 0; i < 40 && !up; i++) { try { up = (await fetch(BASE)).ok; } catch { await wait(250); } }
  ok(up, 'preview 기동');
  browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const page = await browser.newPage();
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error' && !ALLOWED.some((re) => re.test(m.text()))) errs.push(m.text()); });
  page.on('pageerror', (e) => { if (!ALLOWED.some((re) => re.test(e.message))) errs.push(e.message); });
  await page.setViewport({ width: 390, height: 844 });

  // 손상 localStorage 내성: 쓰레기 JSON 주입 후에도 초기 화면으로 복구
  await page.goto(BASE, { waitUntil: 'networkidle0' });
  await page.evaluate(() => {
    localStorage.setItem('smokefree.settings', '{broken json!!');
    localStorage.setItem('smokefree.urges', 'abc');
  });
  await page.reload({ waitUntil: 'networkidle0' });
  const text = () => page.evaluate(() => document.body.innerText);
  ok((await text()).includes('금연 저금통'), '홈 타이틀');
  ok((await text()).includes('금연 시작'), '손상 localStorage → 설정 화면 복구');

  // 설정: 어제 시작, 하루 20개비, 4,500원 → 최소 1일 경과, 4,500원 이상 저금
  const yesterday = new Date(Date.now() - 864e5);
  const p = (n) => String(n).padStart(2, '0');
  const yISO = `${yesterday.getFullYear()}-${p(yesterday.getMonth() + 1)}-${p(yesterday.getDate())}`;
  await setInput(page, 'input[type="date"]', yISO);
  const nums = await page.$$('input[inputmode="numeric"]');
  ok(nums.length === 2, '숫자 입력 필드 2개');
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('input[inputmode="numeric"]')];
    const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    set.call(els[0], '20'); els[0].dispatchEvent(new Event('input', { bubbles: true }));
    set.call(els[1], '4500'); els[1].dispatchEvent(new Event('input', { bubbles: true }));
  });
  await clickBtn(page, '금연 시작'); await wait(300);

  let t = await text();
  ok(/[1-9]\d*일/.test(t), '경과 일수 표시(1일 이상)');
  ok(t.includes('아낀 돈'), '아낀 돈 카드');
  ok(t.includes('안 피운 담배'), '안 피운 담배 카드');
  // 어제 00:00 시작, 20개비/4500원 → 최소 하루치 4,500원 이상
  const money = Number((t.match(/([\d,]+)원/) ?? [])[1]?.replace(/,/g, ''));
  ok(Number.isFinite(money) && money >= 4500, `아낀 돈 ≥ 4,500원 (실제 ${money})`);
  ok(t.includes('20분 후') && t.includes('달성'), '건강 타임라인 20분 달성 표시');
  ok(t.includes('치킨'), '재미 환산(치킨)');
  ok(t.includes('의학적 조언이 아닙니다'), '면책 문구');

  // 흡연 충동 버튼: 2번 클릭 → 2번 기록 + 응원 문구
  await clickBtn(page, '한 대 참기'); await wait(100);
  await clickBtn(page, '한 대 참기'); await wait(100);
  t = await text();
  ok(t.includes('2번'), '참은 횟수 2번');
  ok(t.includes('참았어요'), '응원 영역 표시');

  // 리로드 영속성
  await page.reload({ waitUntil: 'networkidle0' }); await wait(300);
  t = await text();
  ok(t.includes('아낀 돈'), '리로드 후 대시보드 유지');
  ok(t.includes('2번'), '리로드 후 참은 횟수 유지');

  // 금지 문자열 노출 0
  for (const bad of ['NaN', 'undefined', 'Infinity', '[object']) ok(!t.includes(bad), `노출 없음: ${bad}`);

  // 초기화 → 설정 화면 복귀
  await clickBtn(page, '처음부터 다시 설정'); await wait(200);
  ok((await text()).includes('금연 시작'), '초기화 후 설정 화면 복귀');

  ok(errs.length === 0, '콘솔 에러 0건' + (errs.length ? ' — ' + errs[0] : ''));
  console.log(`\nE2E SMOKE PASS — ${passed} assertions`);
} finally { await browser?.close(); server.kill(); }
