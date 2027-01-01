// Which way round a walk's finished picture is laid on the glass.
//
// Four walks (the tabernacle, Solomon's temple, his palace, Nehemiah's Jerusalem) have their whole plan written with +x east and +z NORTH: the
// walls, the routes, the sun's bearing, the baked light, the land (terrain/jerusalem.ts). In three.js, with +y up, +z lies to the SOUTH of +x,
// so drawn as it stands such a plan comes out as in a mirror: until 1 January 2027 a visitor going into the tabernacle saw the lampstand on his
// right, the north, and Exodus 26:35 puts it on the south.
//
// The plan stays as it is written. Its picture is turned once, left for right, where the finished frame goes to the screen (render/post.ts), and
// whatever joins the screen to the plan (a thumb, a mouse, a tap, a label, the two ears) asks this file for the sign. Every other walk is written
// with +z south and is not turned (Herod's and Ezekiel's temples are turned in the building: herod-compass.ts).
export const PLAN_Z_NORTH: ReadonlySet<string> = new Set(['tabernacle', 'temple', 'palace', 'nehemiah']);

/** -1 where the picture is turned, else 1: what the plan has on its right hand times this is what the visitor has on his. */
export const compass = { side: 1 as 1 | -1, set(walk: string) { compass.side = PLAN_Z_NORTH.has(walk) ? -1 : 1; } };
/** Across the screen, -1 at its left edge to 1 at its right, for a point projected by the walk's own camera. */
export const acrossScreen = (ndcX: number) => ndcX * compass.side;
