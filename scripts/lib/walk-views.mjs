// The walks' fixed review viewpoints (spec 2026-11-22 §6), shared by scripts/capture-walk-review.mjs and scripts/walk-qa.mjs.
// Cubits. Tour stops are 1-based as in the tour files; free views are positioned by the spec's own words.
export const EYE = 3.7;
export const VIEWS = {
  tabernacle: {
    page: 'tabernacle.html', handle: '__walk',
    stops: [1, 2, 3, 5, 7, 8, 11, 12],
    free: {
      // 2 cubits inside the south fence (z = −25), mid-length, looking east along it.
      'T-A': { x: 0, z: -23, at: { x: 50, z: -23 }, y: EYE },
      // from the court centre looking west over the tent to the massif
      'T-B': { x: 10, z: 0, at: { x: -200, z: 0 }, y: EYE, pitch: 0.05 },
    },
  },
  ark: {
    page: 'ark.html', handle: '__ark',
    stops: [1, 2, 3, 5, 10, 12, 15],   // 15 is the aerial (the old 16): the lookout stop was cut for 1.0
    storm: [2, 5],
    free: {
      // 1.5 cubits off the hull side (z = −25) at mid-length, looking along the planks
      'A-A': { x: 0, z: -26.5, at: { x: 150, z: -26.5 }, y: EYE },
      // the yard, 60 cubits off the bow quarter, toward the river (south-east)
      'A-B': { x: 190, z: -70, at: { x: 330, z: -330 }, y: EYE },
    },
  },
  // Part B's walks (viewpoints as in scripts/capture-walks-b-shots.mjs; pitch from the look-at height offset).
  temple: {
    page: 'temple.html', handle: '__temple',
    stops: [1, 3, 5, 6, 7, 11, 12],   // renumbered after the valley stop was cut for 1.0
    free: {
      // 2 cubits from the house's south wall at a window, looking up along it
      'S-A': { x: 3, z: -20.5, at: { x: -10, z: -17.5 }, y: EYE, lookUp: 4.5 },
      // from the court's south-east corner looking north-west across the whole court
      'S-B': { x: 68, z: -34, at: { x: -20, z: 18 }, y: EYE, lookUp: 3 },
    },
  },
  palace: {
    page: 'palace.html', handle: '__palace',
    stops: [1, 2, 3, 4, 6, 7, 10, 11, 13],
    free: {
      // 2 cubits from the foundation course beside the south gate
      'P-A': { x: -16, z: -125, at: { x: -9, z: -122.5 }, y: EYE, lookUp: 0.5 },
      // at the foot of the throne steps looking back down the hall to the door
      'P-B': { x: 0, z: 29.5, at: { x: 0, z: -40 }, y: EYE },
    },
  },
  bethlehem: {
    page: 'bethlehem.html', handle: '__bethlehem',   // metres
    stops: [1, 2, 3, 4, 5, 6, 7, 8],
    free: {},
  },
  egypt: {
    page: 'egypt.html', handle: '__egypt',   // metres
    stops: [1, 2, 3, 4, 5, 6, 7],
    free: {},
  },
  capernaum: {
    page: 'capernaum.html', handle: '__capernaum',
    stops: [1, 2, 3, 4, 5, 6, 7, 8],
    free: {},
  },
  voyage: {
    page: 'voyage.html', handle: '__voyage',   // metres
    stops: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    free: {},
  },
  crossing: {
    page: 'crossing.html', handle: '__crossing',   // metres
    stops: [1, 2, 3, 4, 5, 6, 7],
    free: {},
  },
  sinai: {
    page: 'sinai.html', handle: '__sinai',   // metres
    stops: [1, 2, 3, 4, 5, 6, 7, 8],
    free: {},
  },
  babylon: {
    page: 'babylon.html', handle: '__babylon',   // metres; +z is south
    stops: [1, 2, 3, 4, 5, 6, 7, 8],
    free: {},
  },
  nehemiah: {
    page: 'nehemiah.html', handle: '__nehemiah', states: true,
    stops: [1, 2, 3, 5, 7, 10, 12, 14],
    free: {
      // 2 cubits from the outer wall face west of the Fish Gate, the old/new join in frame
      'N-A': { x: -44, z: 348, at: { x: -24, z: 343.5 }, y: EYE, lookUp: 2 },
      // on the City of David stair looking north to the temple
      'N-B': { x: 34, z: -236, at: { x: 115, z: 250 }, y: EYE, lookUp: 4 },
      // stop 1's viewpoint in the other state
      'N-C': { stop: 0, state: 'dedication' },
    },
  },
  jericho: {
    page: 'jericho.html', handle: '__jericho',   // metres
    stops: [1, 2, 3, 4, 5, 6, 7],
    free: {},
  },
  ezekiel: {
    page: 'ezekiel.html', handle: '__ezekiel',   // +z is south in this walk (src/walk/herod-compass.ts)
    stops: [1, 2, 3, 5, 6, 8, 12, 16, 18],
    free: {
      // the inner court from its south-east, the altar before the house
      'Z-A': { x: 40, z: 40, at: { x: -50, z: 0 }, y: EYE + 2.1, lookUp: 12 },
    },
  },
  herod: {
    page: 'herod.html', handle: '__herod',   // +z is south in this walk (src/walk/herod-compass.ts)
    stops: [1, 2, 4, 6, 8, 10, 12, 13, 18],
    free: {
      // the court of the nations from its south-east, the whole house over the balustrade
      'H-A': { x: 250, z: 150, at: { x: 0, z: 0 }, y: EYE, lookUp: 12 },
      // the altar's ramp and the house front from the court of the priests
      'H-B': { x: 8, z: 46, at: { x: -51, z: 0 }, y: EYE + 7.55, lookUp: 24 },
    },
  },
};

