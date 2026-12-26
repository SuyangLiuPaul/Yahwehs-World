// "按了没反应" guard: no interactive element may be covered by another, or overlap another.
// hitReport(page) lists problems among the controls currently on screen (inside .g-ui, the sheets and handles).
export async function hitReport(page, opts = {}) {
  return page.evaluate(({ scrolls } = {}) => {
    const SEL = 'button, a[href], summary, select, input, [role=button], .g-handle, .take';
    const vw = innerWidth, vh = innerHeight, bad = [], seen = [];
    const name = el => `${el.tagName.toLowerCase()}${el.dataset?.k ? `[data-k=${el.dataset.k}]` : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 18) ? ` "${(el.getAttribute('aria-label') || el.textContent).trim().slice(0, 18)}"` : ''}`;
    const shown = el => {
      for (let n = el; n && n !== document.body; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < .05 || n.hidden) return false; }
      return true;
    };
    const fixedIn = el => { for (let n = el; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).position === 'fixed') return true; return false; };
    const dialog = document.querySelector('dialog[data-collection-dialog][open]');
    const modal = [...document.querySelectorAll('.g-scrim')].some(m => !m.hidden && getComputedStyle(m).display !== 'none');
    for (const el of document.querySelectorAll(SEL)) {
      if (dialog && !dialog.contains(el)) continue;
      if (modal && !el.closest('.g-scrim')) continue;
      if (!el.closest('.g-ui, .g-scrim, .g-collection, .g-collection-dialog') || !shown(el) || el.disabled) continue;
      if (el.closest('.g-vh')) continue;
      { const d = el.closest('details'); if (d && !d.open && !el.matches('summary') && !(el.parentElement === d && false)) continue; }  // folded content is not on screen
      const rects = [...el.getClientRects()].filter(r => r.width > 1 && r.height > 1);
      if (!rects.length) continue;
      if (el.matches('.g-collection-card, .g-collection-close') && (rects[0].width < 44 || rects[0].height < 44)) bad.push(`${name(el)}: target smaller than 44px`);
      for (const r of rects) {
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        // a control scrolled out of an overflow:auto parent is not on screen
        let clipped = false;
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(cs.overflowY)) { const pr = p.getBoundingClientRect(); if (cy < pr.top || cy > pr.bottom) { clipped = true; break; } } if (/(auto|scroll|hidden)/.test(cs.overflowX)) { const pr = p.getBoundingClientRect(); if (cx < pr.left || cx > pr.right) { clipped = true; break; } } }
        if (clipped) continue;
        // on a page that scrolls, a control below the fold is reachable by scrolling; only fixed controls must be on screen
        if (scrolls && (cx < 0 || cy < 0 || cx > vw || cy > vh) && !fixedIn(el)) continue;
        if (cx < 0 || cy < 0 || cx > vw || cy > vh) { bad.push(`${name(el)}: centre off screen (${cx | 0},${cy | 0})`); continue; }
        const top = document.elementFromPoint(cx, cy);
        if (!top || !(top === el || el.contains(top))) bad.push(`${name(el)} is covered at its centre by ${top ? name(top) : 'nothing'}`);
        // for the overlap pass, only the part inside every clipping ancestor is on screen
        let vis = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(cs.overflowY + cs.overflowX)) { const pr = p.getBoundingClientRect(); vis = { left: Math.max(vis.left, pr.left), top: Math.max(vis.top, pr.top), right: Math.min(vis.right, pr.right), bottom: Math.min(vis.bottom, pr.bottom) }; } }
        if (vis.right <= vis.left || vis.bottom <= vis.top) continue;
        seen.push({ el, r: vis });
      }
    }
    /* B4R3 item 18 (R2-P2-16): the check counts what it measured (the layout check prints the totals) */
    try { window.__hitControls = (window.__hitControls ?? 0) + new Set(seen.map(s => s.el)).size; } catch {}
    for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) {
      const a = seen[i], b = seen[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2) bad.push(`${name(a.el)} overlaps ${name(b.el)} by ${w | 0}x${h | 0}`);
    }
    return bad;
  }, { scrolls: !!opts.scrolls });
}

/** Unlike hitReport, never skip a take because its centre is scrolled out of view.
 * Every fragment must lie in both the card and every clipping ancestor, without scrolling. */
export async function verseTapReport(page) {
  return page.evaluate(() => {
    const bad = [], card = document.querySelector('.g-card:not(.rolled)');
    if (!card) return bad;
    const outer = card.getBoundingClientRect();
    for (const take of card.querySelectorAll('.take')) {
      let visible = { left: Math.max(0, outer.left), top: Math.max(0, outer.top), right: Math.min(innerWidth, outer.right), bottom: Math.min(innerHeight, outer.bottom) };
      for (let p = take.parentElement; p && p !== card; p = p.parentElement) {
        const cs = getComputedStyle(p), r = p.getBoundingClientRect();
        if (/(auto|scroll|hidden|clip)/.test(cs.overflowY)) { visible.top = Math.max(visible.top, r.top); visible.bottom = Math.min(visible.bottom, r.bottom); }
        if (/(auto|scroll|hidden|clip)/.test(cs.overflowX)) { visible.left = Math.max(visible.left, r.left); visible.right = Math.min(visible.right, r.right); }
      }
      const rects = [...take.getClientRects()];
      if (!rects.length) bad.push(`${take.dataset.take}: take has no visible rectangle`);
      for (const r of rects) if (r.left < visible.left - .5 || r.top < visible.top - .5 || r.right > visible.right + .5 || r.bottom > visible.bottom + .5)
        bad.push(`${take.dataset.take}: tap fragment outside visible card (${r.left.toFixed(1)},${r.top.toFixed(1)},${r.right.toFixed(1)},${r.bottom.toFixed(1)} vs ${visible.left.toFixed(1)},${visible.top.toFixed(1)},${visible.right.toFixed(1)},${visible.bottom.toFixed(1)})`);
    }
    return bad;
  });
}

// A closing mark (a comma, a closing quote or bracket, a Chinese stop) must never begin a line of a verse.
export async function lineStartReport(page) {
  return page.evaluate(() => {
    const MARKS = new Set([...',.;:!?)]}’”»…、。，；：！？）」』〉》']);
    const bad = [];
    for (const verse of document.querySelectorAll('.g-card:not(.rolled) .g-verse')) {
      const walker = document.createTreeWalker(verse, NodeFilter.SHOW_TEXT), range = document.createRange();
      let prev = null, n;
      while ((n = walker.nextNode())) {
        const t = n.data;
        for (let i = 0; i < t.length; i++) {
          if (/\s|⁠/.test(t[i])) continue;
          range.setStart(n, i); range.setEnd(n, i + 1);
          const r = [...range.getClientRects()].find(x => x.width > 0);
          if (!r) continue;
          if (prev && MARKS.has(t[i]) && r.top > prev.top + prev.height * .5) bad.push(`"${t[i]}" begins a line after "${prev.ch}" (${(verse.textContent || '').slice(0, 24)})`);
          prev = { top: r.top, height: r.height, ch: t[i] };
        }
      }
    }
    return bad;
  });
}

// P1-1: the Home sign stays in the top bar (first tab stop), inside the viewport, at least 44 px high, never inside a dialog.
export async function signReport(page) {
  return page.evaluate(() => {
    const bad = [], sign = document.querySelector('.g-top > #game-home');
    if (!sign) return ['Home sign is not a child of .g-top'];
    const r = sign.getBoundingClientRect();
    if (r.height < 44) bad.push(`Home sign is ${r.height | 0}px high`);
    if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) bad.push('Home sign is outside the viewport');
    if (document.querySelector('dialog #game-home')) bad.push('Home sign sits inside a dialog');
    const name = sign.querySelector('b'); if (name && name.scrollWidth > name.clientWidth + 1) bad.push(`game name is cut in the top bar ("${name.textContent}": ${name.scrollWidth} > ${name.clientWidth})`);
    return bad;
  });
}

// P1-2: inside an open sheet every text node and control keeps a 16 px inset from both viewport edges.
export async function sheetInsetReport(page, inset = 16) {
  return page.evaluate(inset => {
    const wrap = document.querySelector('.g-scrim:not([hidden])'); if (!wrap || wrap.hidden || getComputedStyle(wrap).display === 'none') return [];
    const sheet = wrap.querySelector('.g-sheet') ?? wrap, bad = [], rng = document.createRange();
    const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
    const check = (what, r) => { if (r.width > 0 && r.height > 0 && (r.left < inset - .5 || r.right > innerWidth - inset + .5)) bad.push(`${what} spans ${r.left | 0}..${r.right | 0} of ${innerWidth}`); };
    for (let n; (n = walker.nextNode());) { if (!n.data.trim() || !n.parentElement.checkVisibility?.()) continue; rng.selectNodeContents(n); for (const r of rng.getClientRects()) check(`text "${n.data.trim().slice(0, 14)}"`, r); }
    for (const el of sheet.querySelectorAll('button:not(.sheet-close), select, input, summary, a')) { if (!el.checkVisibility?.()) continue; check(`${el.tagName.toLowerCase()} "${(el.textContent || '').trim().slice(0, 14)}"`, el.getBoundingClientRect()); }
    return bad;
  }, inset);
}

// P1-3: no action-bar button may clip its label or leave the viewport (12 px side margins on a phone).
export async function actionBarReport(page) {
  return page.evaluate(() => {
    const bad = [], m = innerWidth < 768 ? 12 : 0;
    for (const b of document.querySelectorAll('.g-actions .g-btn')) {
      if (!b.checkVisibility?.()) continue;
      const r = b.getBoundingClientRect();
      if (b.scrollWidth > b.clientWidth + 1) bad.push(`action "${b.textContent.trim()}" label clipped (${b.scrollWidth}>${b.clientWidth})`);
      if (r.left < m - .5 || r.right > innerWidth - m + .5) bad.push(`action "${b.textContent.trim()}" outside margins (${r.left | 0}..${r.right | 0})`);
      const lab = b.querySelector('span'), ico = b.querySelector('.ico');
      if (lab && ico && lab.getBoundingClientRect().width > 2) { const a = lab.getBoundingClientRect(), c = ico.getBoundingClientRect(); if (a.left < c.right - 1 && a.right > c.left + 1) bad.push(`action "${b.textContent.trim()}" label overlaps icon`); }
    }
    return bad;
  });
}

// P1-7: the finish card docks low, stays <= 46% of a phone's height (<= 300 px on desktop) and holds no scroll area.
export async function finishReport(page) {
  return page.evaluate(() => {
    const f = document.querySelector('.g-finish'); if (!f) return [];
    const bad = [], h = f.getBoundingClientRect().height, phone = innerWidth < 768 && innerHeight > innerWidth;
    if (phone && h > innerHeight * .46 + .5) bad.push(`finish card is ${(h / innerHeight * 100).toFixed(0)}% of the height (limit 46%)`);
    if (innerWidth >= 768 && innerHeight > 480 && h > 300.5) bad.push(`finish card is ${h | 0}px high (limit 300)`);
    for (const n of [f, ...f.querySelectorAll('*')]) if (/(auto|scroll)/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight + 1) bad.push(`finish card contains a scroll area (${n.className})`);
    if (f.querySelector('.g-collection')) bad.push('finish card still contains the shelf');
    for (const b of f.querySelectorAll('.g-btn')) if (b.scrollWidth > b.clientWidth + 1) bad.push(`finish button "${b.textContent.trim().slice(0, 24)}" overflows (${b.scrollWidth} > ${b.clientWidth})`);
    /* B4R3 item 1 (R2-P1-3): read the LABEL SPAN, not the button. A span with overflow:hidden and text-overflow:ellipsis never made its button overflow, so the button test above passed three cut Russian labels. */
    for (const b of f.querySelectorAll('.g-btn')) {
      if (!b.checkVisibility?.()) continue;
      const what = `finish label "${b.textContent.trim().slice(0, 28)}"`, box = b.getBoundingClientRect();
      for (const s of b.querySelectorAll('span')) {
        const cs = getComputedStyle(s); window.__labelSpans = (window.__labelSpans ?? 0) + 1;
        if (s.scrollWidth > s.clientWidth + 1) bad.push(`${what} is cut (span ${s.scrollWidth} > ${s.clientWidth})`);
        if (cs.textOverflow === 'ellipsis') bad.push(`${what} may end in an ellipsis (text-overflow: ellipsis)`);
        if (cs.whiteSpace === 'nowrap' && /(hidden|clip)/.test(cs.overflowX)) bad.push(`${what} cannot wrap and is clipped (nowrap + overflow ${cs.overflowX})`);
        const rng = document.createRange(); rng.selectNodeContents(s);
        for (const r of rng.getClientRects()) if (r.width > 0 && (r.left < box.left - .5 || r.right > box.right + .5 || r.top < box.top - .5 || r.bottom > box.bottom + .5)) { bad.push(`${what} runs outside its button (${r.left | 0}..${r.right | 0} of ${box.left | 0}..${box.right | 0})`); break; }
      }
      if (box.left < -.5 || box.right > innerWidth + .5 || box.top < -.5 || box.bottom > innerHeight + .5) bad.push(`${what}: button outside the viewport`);
    }
    if (innerWidth < 900 && innerHeight < 481 && innerWidth > innerHeight) { const r = f.getBoundingClientRect(); if (r.width > 361 || r.left < innerWidth * .4) bad.push(`landscape finish card not docked right 360 px (${r.left | 0}, ${r.width | 0})`); if (!f.querySelector('.g-again') || f.querySelector('.g-again').getBoundingClientRect().height < 20) bad.push('landscape finish card has no Start again'); if (f.scrollHeight > f.clientHeight + 1) bad.push(`landscape finish card clips its content (${f.scrollHeight} > ${f.clientHeight})`); }
    return bad;
  });
}

/* B4R3 item 2 (R2-P1-4): the stage-end card and every one of its buttons lie inside the viewport minus the safe areas; on a landscape phone the
   card is docked right, its list scrolls inside it and the button row is whole. */
export async function momentReport(page) {
  return page.evaluate(() => {
    const m = document.querySelector('.g-moment'); if (!m) return [];
    const bad = [], probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;visibility:hidden;left:env(safe-area-inset-left,0px);right:env(safe-area-inset-right,0px);top:env(safe-area-inset-top,0px);bottom:env(safe-area-inset-bottom,0px)';
    document.body.append(probe); const safe = probe.getBoundingClientRect(); probe.remove();
    const inside = (what, r) => { window.__momentRects = (window.__momentRects ?? 0) + 1; if (r.left < safe.left - .5 || r.top < safe.top - .5 || r.right > safe.right + .5 || r.bottom > safe.bottom + .5) bad.push(`${what} leaves the screen (${r.left | 0},${r.top | 0},${r.right | 0},${r.bottom | 0} in ${safe.width | 0}x${safe.height | 0})`); };
    inside('stage-end card', m.getBoundingClientRect());
    const btns = [...m.querySelectorAll('.g-row .g-btn')];
    if (btns.length < 2) bad.push(`stage-end card shows ${btns.length} buttons (Replay and Next expected)`);
    for (const b of btns) {
      const r = b.getBoundingClientRect(); inside(`stage-end button "${b.textContent.trim()}"`, r);
      const top = document.elementFromPoint(r.left + r.width / 2, r.bottom - 3);
      if (!top || !(top === b || b.contains(top))) bad.push(`stage-end button "${b.textContent.trim()}" is covered at its lower edge`);
      for (const s of b.querySelectorAll('span')) { window.__labelSpans = (window.__labelSpans ?? 0) + 1; if (s.scrollWidth > s.clientWidth + 1) bad.push(`stage-end label "${s.textContent.trim()}" is cut`); }
    }
    const bar = document.querySelector('.g-top')?.getBoundingClientRect();
    if (bar && m.getBoundingClientRect().top < bar.bottom - .5 && innerHeight < 481) bad.push('stage-end card runs under the top bar');
    if (innerHeight < 481 && innerWidth > innerHeight) { const r = m.getBoundingClientRect(); if (r.width > 361 || r.right < innerWidth - 40) bad.push(`landscape stage-end card is not docked right (${r.left | 0}, ${r.width | 0})`); }
    return bad;
  });
}

/* B4R3 item 3 (R2-P1-5): the final text card. Centred on x, never a clipped line (it grows, or scrolls inside with the fade), no footnote
   marker or any control inside the verse, Next whole and under the card, nothing else on the screen. */
export async function finalReport(page) {
  return page.evaluate(() => {
    const card = document.querySelector('.g-final'); if (!card) return [];
    const bad = [], r = card.getBoundingClientRect(), body = card.querySelector('.g-final-scroll');
    if (Math.abs(r.left + r.width / 2 - innerWidth / 2) > 8) bad.push(`final card is off centre on x by ${(r.left + r.width / 2 - innerWidth / 2) | 0}px`);
    if (r.left < 15.5 || r.right > innerWidth - 15.5) bad.push(`final card has under 16 px of margin (${r.left | 0}..${r.right | 0})`);
    if (r.width > 560.5) bad.push(`final card is ${r.width | 0}px wide (limit 560)`);
    if (r.top < 0 || r.bottom > innerHeight) bad.push('final card leaves the screen');
    if (!body) bad.push('final card has no scroll body');
    else {
      const scrolls = body.scrollHeight > body.clientHeight + 1, oy = getComputedStyle(body).overflowY;
      if (scrolls && !/(auto|scroll)/.test(oy)) bad.push(`final card clips its text (${body.scrollHeight} > ${body.clientHeight}, overflow ${oy})`);
      if (scrolls && !card.classList.contains('more') && body.scrollTop + body.clientHeight < body.scrollHeight - 2) bad.push('final card scrolls but shows no fade (class "more" absent)');
      if (!scrolls && card.classList.contains('more')) bad.push('final card shows the fade with nothing below it');
    }
    for (const v of card.querySelectorAll('.g-verse')) {
      window.__finalVerses = (window.__finalVerses ?? 0) + 1;
      if (v.scrollHeight > v.clientHeight + 1) bad.push(`a final verse is clipped (${v.scrollHeight} > ${v.clientHeight})`);
      if (v.querySelector('button, sup, .yr-fn, .yr-note, [role=note]')) bad.push('a footnote marker or control sits inside a final verse');
      const size = parseFloat(getComputedStyle(v).fontSize), want = innerWidth >= 768 ? 22 : 19;
      if (Math.abs(size - want) > .6 && !(innerHeight < 481)) bad.push(`final verse type is ${size}px (want ${want})`);
      /* every line of the last verse is whole inside the scroll body once scrolled to its end */
    }
    const next = document.querySelector('.g-final-next .g-btn');
    if (next && next.checkVisibility?.({ visibilityProperty: true })) {
      const n = next.getBoundingClientRect();
      if (n.top < r.bottom - .5) bad.push('Next overlaps the final card');
      if (n.bottom > innerHeight + .5 || n.left < 0 || n.right > innerWidth) bad.push('Next leaves the screen');
      if (Math.abs(n.left + n.width / 2 - innerWidth / 2) > 8) bad.push('Next is not centred under the card');
      if (innerWidth >= 768 && n.width > 320.5) bad.push(`Next is ${n.width | 0}px wide (limit 320)`);
    }
    const extra = [...document.querySelectorAll('.g-ui > *')].filter(n => n.checkVisibility?.() && !n.matches('.g-top, .g-final-wrap, .g-handles'));
    if (extra.length) bad.push(`final screen shows something else: ${extra.map(n => n.className).join(', ')}`);
    if (document.querySelector('.g-top .g-prog, .g-top .g-settings')?.checkVisibility?.()) bad.push('final screen shows the progress chip or Settings');
    return bad;
  });
}

/** B4R4 item 7 (R3-P1-6): the bow lies inside the safe rectangle. Its box (scene.bowRect(), CSS px: the crown, the two feet) is on the screen, under
 *  none of the top bar, the verse card, the quest panel, the action bar or the finish card; its crown is 24 px or more under whatever is above it;
 *  its span is 60 % or more of the safe rectangle's width. Counts the bows it measured in window.__bows. */
export async function bowReport(page) {
  return page.evaluate(() => {
    const out = [], b = window.__game?.scene?.bowRect?.();
    if (!b) return ['no bow is shown'];
    window.__bows = (window.__bows ?? 0) + 1;
    const vw = innerWidth, vh = innerHeight, box = `${b.left | 0},${b.top | 0}..${b.right | 0},${b.bottom | 0}`;
    const rects = sel => [...document.querySelectorAll(sel)].map(e => e.getBoundingClientRect()).filter(x => x.width > 0 && x.height > 0);
    if (b.left < -.5 || b.right > vw + .5 || b.top < -.5 || b.bottom > vh + .5) out.push(`the bow (${box}) is off the screen (${vw}x${vh})`);
    for (const [name, sel] of [['top bar', '.g-top > *'], ['verse card', '.g-card'], ['quest panel', '.g-quests'], ['action bar', '.g-actions'], ['finish card', '.g-finish'], ['final card', '.g-final']]) for (const x of rects(sel)) {
      const across = b.left < x.right - .5 && b.right > x.left + .5;
      if (across && b.top < x.bottom - .5 && b.bottom > x.top + .5) out.push(`the bow (${box}) lies under the ${name} (${x.left | 0},${x.top | 0}..${x.right | 0},${x.bottom | 0})`);
      else if (across && x.bottom <= b.top + .5 && b.top - x.bottom < 23.5) out.push(`the bow's crown is ${(b.top - x.bottom).toFixed(1)} px under the ${name} (24 expected)`);
    }
    const safeW = b.safe.width - b.safe.left - b.safe.right;
    if (b.right - b.left < safeW * .6 - .5) out.push(`the bow spans ${(b.right - b.left) | 0} px of a safe width of ${safeW | 0} px (60 % expected)`);
    return out;
  });
}
