// Seed a save so every quest before `quest` is done (uses the dev server's modules).
export async function seedSave(page, game, quest, settings = {}) {
  const value = await page.evaluate(async ({ game, quest, settings }) => {
    const st = await import('/src/games/core/state.ts'), g = (await import(`/src/games/data/${game}.json`)).default, all = st.quests(g);
    const i = quest === 'finish' ? all.length : all.findIndex(v => v.id === quest);
    const replay = all.slice(0, i).map(v => ({ quest: v.id, choice: st.correctChoice(v, g) }));
    // Merge with whatever an earlier seed left, so a three-game save can be built by three calls.
    let prev = null; try { prev = JSON.parse(localStorage.getItem('yw.games.v1') ?? 'null'); } catch {}
    const games = { ...(prev?.games ?? {}), [game]: { replay, cardsRead: [], hints: 0, playMs: 0 } };
    const achievements = { ...(prev?.achievements ?? {}) };
    const json = JSON.stringify({ v: 1, settings: { sound: false, assist: false, motion: 'full', grid: false, ...settings }, games, achievements });
    localStorage.setItem('yw.games.v1', json); return json;
  }, { game, quest, settings });
  // The page that is open saves its own in-memory state on pagehide, which overwrote this seed when the check then reloaded it (the cause of the
  // intermittent 'cannot tap Build' / 'cannot tap Start' in the layout check). An init script writes the seed again at the start of every later
  // document of this page, after the old document has gone and before the app reads its save.
  await page.addInitScript(v => { try { localStorage.setItem('yw.games.v1', v); } catch {} }, value);
}
