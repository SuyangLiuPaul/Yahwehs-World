// What a visitor's own input does to a running tour. A tap (or the mouse with no walk in it) only PAUSES it, where the camera is.
// Walking — a key, a stick, a drag — hands over, but only from a place a person could stand: from an overhead stop or a place
// the walk only looks into, the tour pauses instead, so nobody is ever set back at the start for touching the screen.
import type { Stop, Tour } from './tour.ts';

export interface Takeover {
  walker: { onTap?: () => void; onManualInput?: () => void; pose: { x: number; z: number; y?: number; yaw: number; pitch: number } };
  tour: Pick<Tour, 'running' | 'paused' | 'currentIndex' | 'hold'>;
  stops: readonly Stop[];
  /** The tour is over but still holds its last stop. */
  holding?: () => boolean;
  canStand: () => boolean;
  endTour: () => void;
}

export function installTakeover({ walker, tour, stops, holding, canStand, endTour }: Takeover) {
  const pause = () => {
    if (!tour.running) return;
    const pose = { ...walker.pose, y: walker.pose.y ?? 1.65 };
    document.getElementById('tour-toggle')!.click();   // the page's own pause, with its label
    tour.hold(stops[tour.currentIndex]!, pose);        // stay where the camera is, not where it was going
  };
  walker.onTap = pause;
  walker.onManualInput = () => {
    if (!tour.running && !tour.paused && !holding?.()) return;
    // On the phone site only an explicit action can leave a guided walk.
    if (document.documentElement?.dataset?.walk || !canStand()) pause(); else endTour();
  };
}
