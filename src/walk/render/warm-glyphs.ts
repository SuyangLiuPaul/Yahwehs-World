// The tour's buttons carry signs no shipped face has (❚❚ ▶). The first time one is drawn the system is searched for a
// face that does, inside the layout of the tour's first frame: 75 ms of it on a processor slowed four times, measured on
// macOS (2027-01-01). Laid out here once, unseen, while the loading screen is still up, in the button's own font.
export async function warmGlyphs(): Promise<void> {
  const button = typeof document === 'undefined' ? null : document.getElementById('tour-toggle');
  if (!button) return;
  const style = getComputedStyle(button), probe = document.createElement('span');
  for (const p of ['fontFamily', 'fontWeight', 'fontStyle', 'fontSize', 'fontStretch'] as const) probe.style[p] = style[p];
  probe.textContent = '❚❚▶‹›';
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText += ';position:absolute;left:0;top:0;visibility:hidden;pointer-events:none';
  // A face still on its way would be measured as its stand-in: wait for it, and never for long.
  await Promise.race([
    document.fonts.load(`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`, probe.textContent).catch(() => []),
    new Promise((done) => setTimeout(done, 1500)),
  ]);
  document.body.append(probe);
  void probe.offsetWidth;
  probe.remove();
}
