// Giving the main thread back while a walk loads.
//
// WebKit (iOS, and the Mac app's WKWebView) has no KHR_parallel_shader_compile, decodes images on upload and runs all of
// a walk's set-up on the one thread that also has to answer a tap. A loading step that holds that thread for seconds
// makes the loading screen's Cancel and Home look dead: the tap is queued behind the work, and a reader taps again.
// Every heavy loading step awaits one of these between pieces, so input is handled within a frame or two.

type Scheduler = { yield?: () => Promise<void> };

/** Let pending input, rendering and timers run before continuing. */
export function yieldToUI(): Promise<void> {
  const scheduler = (globalThis as { scheduler?: Scheduler }).scheduler;
  if (scheduler?.yield) return scheduler.yield();
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * A time slicer for a loop of small synchronous steps: `await slice()` after each step yields only once `budgetMs` of
 * work has gone by since the last yield, so a thousand cheap steps do not pay for a thousand yields.
 */
export function slicer(budgetMs = 12): () => Promise<void> | void {
  let since = performance.now();
  return () => {
    if (performance.now() - since < budgetMs) return;
    return yieldToUI().then(() => { since = performance.now(); });
  };
}
