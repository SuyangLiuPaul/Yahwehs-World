import type { WalkState } from './nehemiah-works';

// Nehemiah's two states (walks spec §3.5, §4.1; ruling 8): BUILDING for tour stops 1–6 (Neh 3–4; 6:1), DEDICATION for
// stops 7–14 (Neh 8; 12:27–43), switched by stop with a 1.2 s dissolve and by a toggle in free walk.
//
// The light of each state is the shared stage's: LOOKS.nehemiah (Building: sun 34° from 120°, dust) and its
// `dedication` variant (sun 24° from 250°, golden), switched with stage.setVariant() in nehemiah-main.ts.

export type { WalkState };

export const STATE_OF_STOP = (index: number): WalkState => (index < 6 ? 'building' : 'dedication');
