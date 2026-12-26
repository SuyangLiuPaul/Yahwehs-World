// Actual completed work, split into phases so a late-discovered asset cannot move the bar backwards.
export type LoadingPhase = 'assets' | 'bake' | 'shaders';
const progress = { assets: 0, bake: 0, shaders: 0 };
const completedWork = { assets: 0, bake: 0, shaders: 0 };

export function walkProgress(phase: LoadingPhase, completed: number, total: number, ceiling = 1) {
  if (typeof document === 'undefined') return;
  progress[phase] = Math.max(progress[phase], total > 0 ? Math.min(ceiling, completed / total) : 0);
  const bar = document.getElementById('loading-progress') as HTMLProgressElement | null;
  if (completed > completedWork[phase]) document.dispatchEvent(new Event('walk-load-progress'));
  completedWork[phase] = completed;
  if (bar) {
    bar.dataset.phased = 'true';
    bar.value = 0.35 * progress.assets + 0.40 * progress.bake + 0.24 * progress.shaders;
  }
}
