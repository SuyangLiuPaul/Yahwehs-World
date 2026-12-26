// A phone can take the graphics context away (too little memory, another app, a driver reset), or the browser can kill the page and load it
// again. Either way the visitor gets a plain sentence and two ways on, never a white or frozen page.
const KEY = 'walk-alive', BEAT = 5000;
const T = {
  p: ['The 3D view cannot run just now: this device may be short of memory, or may not support 3D. Close other tabs or apps, then try again. The Bible and the scenes still work.',
    '立体画面现在无法显示：这台设备的内存可能不够，或不支持立体画面。请关掉其他页面或应用后再试。圣经和画卷仍可使用。',
    '立體畫面現在無法顯示：這台裝置的記憶體可能不夠，或不支援立體畫面。請關掉其他頁面或應用程式後再試。聖經和畫卷仍可使用。',
    'Трёхмерный вид сейчас не работает: возможно, устройству не хватает памяти или оно не поддерживает 3D. Закройте другие вкладки или приложения и попробуйте снова. Библия и сцены по-прежнему доступны.'],
  retry: ['Try again', '重试', '重試', 'Повторить'],
  home: ['Home', '首页', '首頁', 'Домой'],
} as const;
const four = (s: readonly string[]) => ['en', 'hans', 'hant', 'ru'].map((l, i) => `<i class="l-${l}">${s[i]}</i>`).join('');

export function showLost() {
  if (document.getElementById('walk-lost')) return;
  const el = document.createElement('div');
  el.id = 'walk-lost'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'walk-lost-text');
  el.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:grid;place-content:center;justify-items:center;gap:18px;padding:24px;background:#f3eee2;color:#1c2733;text-align:center;font:500 17px/1.55 system-ui,sans-serif';
  const btn = 'display:inline-flex;align-items:center;justify-content:center;min-height:48px;min-width:132px;padding:0 22px;border-radius:999px;font:600 16px/1 system-ui,sans-serif;text-decoration:none;cursor:pointer;';
  el.innerHTML = `<p class="tri" id="walk-lost-text" style="margin:0;max-width:34ch">${four(T.p)}</p><div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">`
    + `<button type="button" class="tri" style="${btn}background:#87590a;color:#fff;border:0">${four(T.retry)}</button>`
    + `<a class="tri" href="/" style="${btn}border:1px solid #87590a;color:#6d4705">${four(T.home)}</a></div>`;
  const button = el.querySelector('button')!;
  button.addEventListener('click', () => location.reload());
  document.body.append(el);
  button.focus({ preventScroll: true });
}

/** Call before the renderer is made. Throws, with the message on screen, when this page was killed seconds ago in this tab. */
export function guardContext(canvas: HTMLCanvasElement, watchCrash: boolean) {
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); clear(); showLost(); });
  if (!watchCrash) return;
  let last = 0;
  try { last = Number(sessionStorage.getItem(KEY) ?? 0); } catch { return; }
  // A page that is left says so (pagehide). One that was killed does not, and the browser loads it again at once.
  clear();
  if (last && Date.now() - last < 3 * BEAT) { showLost(); throw Error('The last visit to this walk ended without leaving it'); }
  const beat = () => { try { if (!document.hidden && !document.getElementById('walk-lost')) sessionStorage.setItem(KEY, String(Date.now())); } catch { /* storage off */ } };
  beat(); const timer = setInterval(beat, BEAT);
  addEventListener('pagehide', () => { clearInterval(timer); clear(); });
  addEventListener('pageshow', (e) => { if (e.persisted) { beat(); setInterval(beat, BEAT); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); else beat(); });
}
function clear() { try { sessionStorage.removeItem(KEY); } catch { /* storage off */ } }
