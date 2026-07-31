import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const PORT = 4734;
const BASE = `http://127.0.0.1:${PORT}`;
mkdirSync('store-assets', { recursive: true });
const server = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { shell: true, stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// 636×1048 = 318×524 @2x. 상단 카피 문구 배너를 주입한 실제 앱 화면.
const COPY = {
  1: '피우지 않은 만큼\n저금통에 쌓여요',
  2: '몸이 회복되는 순간을\n타임라인으로 확인',
  3: '아낀 돈으로 할 수 있는\n즐거운 일들',
};
const injectCopy = (page, n) => page.evaluate((msg) => {
  document.querySelector('.shot-copy')?.remove();
  const el = document.createElement('div');
  el.className = 'shot-copy';
  el.textContent = msg;
  el.style.cssText =
    'position:sticky;top:0;z-index:99;background:#2C9C3E;color:#fff;font-weight:900;' +
    'font-size:21px;line-height:1.35;padding:18px 20px;white-space:pre-line;letter-spacing:-0.3px;';
  document.body.prepend(el);
}, COPY[n]);

let browser;
try {
  let up = false;
  for (let i = 0; i < 40 && !up; i++) { try { up = (await fetch(BASE)).ok; } catch { await wait(250); } }
  browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 318, height: 524, deviceScaleFactor: 2 });
  await page.goto(BASE, { waitUntil: 'networkidle0' });

  // 42일 경과한 그럴듯한 상태를 만든다
  await page.evaluate(() => {
    localStorage.setItem(
      'smokefree.settings',
      JSON.stringify({ startMs: Date.now() - 42 * 864e5, cigsPerDay: 15, packPrice: 4500 })
    );
    localStorage.setItem('smokefree.urges', '31');
  });
  await page.reload({ waitUntil: 'networkidle0' });
  await wait(400);

  await injectCopy(page, 1);
  await page.screenshot({ path: 'store-assets/shot1.png' });

  // 타임라인 섹션으로 스크롤
  await page.evaluate(() => document.querySelectorAll('.panel')[1]?.scrollIntoView());
  await wait(250);
  await injectCopy(page, 2);
  await page.screenshot({ path: 'store-assets/shot2.png' });

  // 환산 섹션으로 스크롤
  await page.evaluate(() => document.querySelectorAll('.panel')[2]?.scrollIntoView());
  await wait(250);
  await injectCopy(page, 3);
  await page.screenshot({ path: 'store-assets/shot3.png' });

  console.log('shots done');
} finally { await browser?.close(); server.kill(); }
