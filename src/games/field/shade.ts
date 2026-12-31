import type { Box } from '../core/contracts.ts';
/** Boxes that throw no shadow (the walls of an opened store: their own shade would darken the grain they are opened to show). */
export const UNSHADED = new WeakSet<Box>();
