# The five walks — final art review before the 1.0 build

2026-11-23 · reviewed against `walks-world-class-spec-2026-11-22.md` (rulings in §8) · shots in
`cl-world-walks-shots/int2/after/`.

What I looked at: every `mac-*-clean` and `phone-*-clean` shot (57 + 57) at roughly half size, full-size crops of
the suspect ones, a sample of `hud` / `hud8`, and ten iPad shots (both orientations). I read `robed-figures.ts` for
the figure section. I did not run the app, so every number below is a starting value to tune by eye, and causes
are inferred from pictures.

Scope: about 4–6 hours of work. Section 1 (blockers, ~2 h) comes first, then section 3 (figures, ~1–1.5 h), then
section 2 from the top of each walk until time runs out. Section 5 lists what to hide instead of fix.

---

## 1 · Blockers — do not ship with these

| # | Shot(s) | What is wrong | Fix | Effort |
|---|---|---|---|---|
| B1 | temple s07, s12 (mac, phone, iPad) | **A light beam inside the house.** At s07 a diagonal shaft runs from the upper right of the hekhal and lands on the veil. At s12, inside the Most Holy Place, the same grey shaft plane is visible top centre. This breaks the owner's rule (no beam or presence effect, in the Holy of Holies or anywhere) and spec 3.2 item 8 (no added light or effect in the oracle). | Remove the hekhal shaft volume completely; keep only the sun patch on the porch floor. Then re-shoot s12 and confirm nothing translucent is left in the debir. | 15 min |
| B2 | palace s10, s11, P-B | **Crosses on the throne.** The gold bands on the ivory form a plain cross on the back, on the seat front, on each armrest front and on the footstool. Spec 2.8 says no crosses, and this is the hero object of the walk. | Change the banding to a frame: a gold border round each face plus two vertical stiles at the thirds, with no centred horizontal crossing a centred vertical. Same on the armrests and footstool. | 20–30 min |
| B3 | nehemiah s14 (phone; check iPad) | **Dark red blotches on the temple court paving**, in a grid, offset from the priests. They read as blood stains in the court (spec 2.8: no blood). They look like contact decals with a wrong colour and wrong positions. | Make contact decals neutral (`#2a2622`, 30–35 % opacity, 0.5 m), parent them to the figure instances so they cannot drift, or turn them off for this crowd. | 20 min |
| B4 | palace s02 (phone bottom third; mac lower left; iPad) | **Stretched stripe glitch on the court paving**: two wide bands of horizontally smeared texture, and smeared dark streaks on the gate steps. Looks like a wear-path decal with degenerate UVs. | Fix the decal UVs or remove the wear-path decal for 1.0. | 20 min |
| B5 | tabernacle s07, T-B, s02 (all devices) | **A dark flat slab hangs in the tent doorway** below the screen, and a hard-edged brown square sits on the ground before the door. Both read as rendering errors at the walk's most important exterior. | Hide the slab (probably a shadow or occluder proxy that is visible). Give the trampled-earth decal a radial alpha falloff and an irregular outline, opacity ≤ 35 %, or remove it. | 20 min |
| B6 | nehemiah s03 (all) | **Two brown slabs stick out of the tower corner** (the unhung door leaves, intersecting the masonry), and the soot at the tower feet is drawn as hard black spikes. | Move the leaves 1.5 m clear of the tower and lean them 12–15° on the wall, or lay them flat on trestles. Soot: blur the mask (soft gradient, max 45 % darkening) or drop it at towers and keep it at gates. | 30 min |
| B7 | nehemiah s14 (phone, iPad) | **Black voids on the temple front**: the vertical recesses render pure black on phone and dark maroon on mac. | Give the recess a lit stone material (same ashlar, AO-darkened to about 45 %), never below sRGB 30. | 15 min |

Content rules otherwise: I saw no depiction of God, no figure in either Most Holy Place, no inscriptions or
banners, no rainbow, the Sheep Gate frieze and the throne-hall runner are gone, and the throne is empty. I cannot
judge licences, cubit accuracy or texture provenance from screenshots.

Two things to check, not blockers:

- **Temple s12:** the ark's two cherubim overlap into what looks like one small winged statuette on a stand. The
  camera is fixed by spec; just confirm on device that it reads as the ark.
- **Throne-hall and cedar-hall shafts:** they come from real windows and the spec allows them. The owner's rule
  says "or anywhere". I recommend turning the shaft volumes off for 1.0 and keeping the sun patches (see palace
  fix 2), which also settles the question.

---

## 2 · Top fixes per walk, ranked by visible gain per hour

### Tabernacle

1. **s08, s11 — gold reads as grey-blue metal, and a white bloom ball sits on the wall.** Gold base colour to
   linear (1.00, 0.77, 0.34), roughness 0.38–0.45 on the boards. Lampstand point light intensity ×0.5, bloom
   threshold up to 1.3 and strength 0.08 in this zone. The room should be amber. 25 min.
2. **s11 — translucent hard-edged polygon on the left wall and grey blobs before the veil.** Turn off the
   door-edge shaft volume inside the tent. Incense wisps: either 3× larger and 40 % of the current opacity, or off.
   The silver sockets render black: raise the room env intensity on silver or set its colour to `#b9b6ae`. 20 min.
3. **T-A, s02, s07 — teal shadows and a blown sun.** Shadow tint is far too saturated cyan-green. Cut the shadow
   tint saturation by half (target about `#8fa3b8` on linen in shade). Clamp the sun disc and aureole so T-A does
   not burn out a third of the frame (aureole intensity ×0.4). 20 min.
4. **s07 — laver water shows a blue checker texture.** Replace the albedo with a flat dark tint `#2f4a55`,
   roughness 0.08, and scale the ripple normal ×4 smaller. 10 min.
5. **s01, s03 — far-range cards have a pale sticker edge**, and the altar smoke is a string of dots. Fade the top
   10 % of each card's alpha; smoke sprites 2× size and 50 % opacity with overlap. 20 min.
6. **T-B, s07 — the tent front top bows like a curved wall.** If this is the sag applied to the whole front beam,
   limit the sag to the cloth between pillars (≤ 8 cm). 15 min if it is one parameter; otherwise leave it.

### Temple

1. **s04 — half the frame is a blank olive-drab block** (altar side or ramp) with white figures against it, and
   the pillars are cut off. Move the camera to stand 14 cubits off the porch as the spec says, pillars at the left
   third and centre, the block out of frame, pitch ≤ 8°, vertical FOV 50°. Figures per section 3. 30 min.
2. **Sky — deep ultramarine on mac and phone** (S-A, S-B, s01, s04, s06). Sky dome saturation ×0.7, zenith value
   ×1.25, horizon warmer. The tabernacle sky is the reference. 10 min.
3. **s08, s07 — gold reads olive green**, the floor reads as green marble, and lamp highlights bloom into balls.
   Same gold colour as tabernacle fix 1. Check the room cube is not tinting green; if it is, desaturate the cube
   by 50 %. Lamp light intensity ×0.6, floor roughness 0.5. 30 min.
4. **s06 — the twelve oxen are chrome-silver.** They must use the sea's bronze (`#b07a45`, roughness 0.4). Move
   the pink figure at the left from about 3 m to ≥ 8 m. 10 min.
5. **s01 — confusing frame.** The temple is a few pixels behind a sand slope, with faceted olives and floating
   block stacks. On phone it is only slope and sky. Raise the eye by 6–8 cubits and move 20 cubits back so the
   house sits on the skyline in the upper third. Remove the two loose ashlar stacks in the foreground. If that
   takes more than 30 min, cut the stop (section 5).
6. **s02, s13 — terrain is a blurred beige sheet and the palace massing is bare white boxes.** Terrain detail
   texture tiling ×3 with macro variation ± 8 %. Tint the palace boxes to `#d8cdb6` and push fog on them to about
   25 %. 20 min.

### Ark

1. **s15 — the "looking out" stop is 60 % black roof and a flat plank wall**; the view is a thin strip. Move the
   camera to within 1.5 cubits of the opening, pitch 0, so the landscape fills at least 45 % of frame height.
   20 min.
2. **s01, s16, A-A — milky wash and a burned-out sun.** Fog density from 0.0016 to about 0.0011 at these aerial
   stops, sun aureole ×0.4, exposure −0.3 EV. The hull should be clearly darker than the ground; at s01 it is the
   same pale beige. Darken the far-LOD hull colour to about `#5a4a3c`. 25 min.
3. **s02 (dawn and storm) — the near ground is crushed to black**, and storm puddles render as a flat white oval
   far off and a navy disc underfoot. Lift the yard earth in shade to at least sRGB 45. Puddles: irregular alpha
   mask, roughness 0.1, colour from the sky at 60 %, or off for 1.0. 25 min.
4. **s05, s10 — pale grey band along the upper hull wall and pure black posts.** Both look like surfaces missing
   from the lightmap. Give the wall band the plank material at the stall value, and the posts the cedar value
   (not below sRGB 30). Floor: less pink, toward `#7b6753`. 30 min.
5. **s03 — the interior through the door is a bright cream box**, and the animal by the ramp is untextured white.
   Darken the visible interior (exposure stays outdoor; lightmap intensity ×0.4 in view from outside). Tint the
   animal to `#7b6753` or remove it. 15 min.
6. **A-B — grass tufts are identical clumps on bare earth.** Random scale 0.6–1.4, random yaw, tint jitter
   ± 10 %, and blend the ground under them toward meadow green. 15 min.

### Palace

1. **s04, s07, s06 — the cedar hall is near-black with glowing white column bases and black blotches on the
   floor.** Zone exposure +0.8 EV. Column base colour from pure white to paving limestone `#cfc3a8`. Columns from
   near-black to cedar `#8f5a36` (they are being lit only by the lightmap; raise lightmap intensity ×1.6 or add
   a warm fill of 0.25). Floor: if the blotches are the lightmap, blur it or clamp its minimum to 0.25; floor
   roughness 0.55. This single fix moves the walk most. 45 min.
2. **s06, s10, s11 — shafts read as hard-edged glass planes.** Turn the volumes off in both halls and keep the
   window sun patches on wall, floor and columns. 10 min.
3. **s10, s11 — the throne is grey concrete, not ivory.** Ivory to `#efe4c8`, roughness 0.45, and a warm fill so
   it is the brightest thing in the room. Zone exposure +0.6 EV. Do this together with B2. 15 min.
4. **s03 — a dark, tilted frame crossed by a slanted pillar.** Per spec this stop should show the hall's long
   south wall from the court at a 30° oblique, pitch ≤ 8°. Re-aim, or cut (section 5). 20 min.
5. **s02 — the best frame in the walk.** After B4, only: guards and servants per section 3, and sky saturation
   ×0.8. 5 min.
6. **s01, s13 — blurred sand terrain, saturated sky, no figure at s13.** Same terrain detail fix as temple 6.
   Add two or three figures on the stair at s13, at ≥ 12 m. 20 min.
7. **P-B — murky blotched walls and yellow floor stripes** (the stripes are the gold step nosings seen end-on).
   This is a free viewpoint, not a stop: leave it after fixes 1–3.

### Nehemiah

1. **Dedication is not golden.** s07, s10, s12, s14 look like blue midday. Sun colour to `#ffd9a0`, grade
   highlights +5 % warm, sky saturation ×0.7, exposure +0.2 EV. Check the sun elevation is really 24°; shadows
   look much shorter than that. 20 min.
2. **Building: cold mint-green stone in shade** (N-A, s02, s03, N-B, s05 paving). Shadow tint saturation ×0.4
   and shift toward neutral warm grey. New stone in shade should sit near `#a79a84`, not blue-green. 15 min.
3. **s14 — tilted up at a cropped wall, with a pixelated glow ball at the altar.** Step back 25–30 cubits and
   raise the eye to 6 cubits so the whole front and both choirs are in frame, pitch ≤ 8°. Altar fire: small
   flame sprites, bloom strength 0.1; the square halo must go. 30 min.
4. **s02 — two blank grey slabs fill 60 % of the frame.** Move back to the spec's position (about 40 cubits
   out, 20° oblique) so the gate sits in the middle third with scaffold and builders. Sheep from pure white to
   `#cfc6b2`. 20 min.
5. **s03 — sun glare whites out the far tower.** Turn the camera 15° away from the sun or cut aureole ×0.4.
   Do with B6. 10 min.
6. **s12 — the crowd stands in an even grid at one height.** Position jitter ± 0.35 m, yaw ± 20°, see section 3.
   Front row to ≥ 8 m. 15 min.
7. **N-A, N-B — white dashed lines in the old-work joints, and a pixelated tower and saw-tooth shadow along the
   far wall.** Joint colour to `#8d806c` at 60 %. The pixelation looks like a nearest-filtered lightmap or shadow
   map: set linear filtering. 20 min.

---

## 3 · Figures — making them stop reading as cones

Why they read as bowling pins: the robe is a smooth lathe with a round cross-section, and the head-cloth is a
second bell that widens to the shoulders, so there is no neck, no face plane and no shoulder line. They are also
near-white in full sun, evenly spaced, the same height, and several stand 3–5 m from the camera. The file's own
rule is 8 m.

Do these in order; stop when time is up.

1. **Distance and swap (biggest gain, 45–60 min).** At every stop, no procedural figure nearer than 10 m.
   Offenders: temple s04 (about 5 m), s06 (about 3 m), S-B; palace P-A; Nehemiah s05 (about 3 m), s12 front row.
   Where a stop needs people close for scale (temple s04, s06; palace s02; Nehemiah s02, s05), place 3–5 of the
   CC0 lite figures the tabernacle and ark already use, at 6–9 m, backs or three-quarter backs to the camera.
   They hold up well at tabernacle s03.
2. **Colour (10 min).** `LINEN` from `#ece5d4` to `#cfc6b2`; multiply the `CLOTH` and `HEADCLOTH` values by 0.82.
   Nothing on a figure should render above sRGB 235 in sun. Raise the accent share to the allowed 1 in 6.
3. **Silhouette in `robeGeometry` and `headclothGeometry` (30 min).**
   - Flatten the body: lathe `zScale` 0.78 → 0.60, so the torso is a slab with a front and a back.
   - Shoulders: widen x only above y = 1.25 by ×1.25, then drop sharply to the neck (radius 0.06 at y = 1.47).
   - Hem: radius 0.255 → 0.21, and end it at y = 0.08 with two dark foot wedges showing 8 cm in front.
   - Men's head-cloth: stop it at y = 1.50 with radius 0.14 (not 0.215 at 1.32) so a neck gap shows. Give half
     the men a short wound band instead.
   - Open the head-cloth at the front: build the lathe with `phiLength` of about 250° so a skin-coloured face
     oval shows. No features are drawn, so the no-faces rule holds.
   - Mantle: a second half-lathe (about 200° arc, scale 1.04) over one shoulder in a darker cloth shade.
   - Sash: 25 % darker than the robe so the waist reads.
4. **Variation (15 min).** Height ± 8 % (now about ± 5 %); one in eight at 0.75 scale as a youth; forward lean
   2–6° by seed; head turn ± 25°; position jitter ± 0.35 m and yaw ± 20° in every block formation (s12, s14,
   the choirs at s07).
5. **Grounding (10 min).** A soft neutral contact blob under each (see B3), and real shadows for anything inside
   15 m.
6. **Animals.** Sheep at Nehemiah s02 and the goat or deer at ark s03 are untextured white. Tint to the walk's
   palette. Keep all animals beyond 12 m. The chrome oxen are temple fix 4.

---

## 4 · Verdicts

Bar: would not embarrass us next to a good indie game.

| Walk | Mine | Dev | Verdict |
|---|---|---|---|
| Tabernacle | 5.5 | 5 | Exteriors pass today (s01, s03, s05 are the best frames in the set); the interiors and the doorway slab do not. Passes after B5 and fixes 1–3. |
| Temple | 4.5 | 5 | Does not pass: a beam on the veil, green gold, chrome oxen, cone figures at 3–5 m, two unreadable stops. The sea and the masonry close-ups are good. |
| Ark | 5 | 5.5 | Borderline. The interior decks carry it; the exterior is washed out from above and crushed black at ground level, and s15 is a broken frame. |
| Palace | 4 | 4.5 | Does not pass. Only s02 is a good picture. The cedar hall is black with glowing white bases, and the throne is grey with crosses on it. |
| Nehemiah | 4 | 4.5 | Does not pass. The wide views and the scaffolds are honest work, but the stone is mint green, Dedication is not golden, and every close stop is cone figures or a blank slab. |

None of them is near a AAA look. With sections 1 and 3 done and the top two or three fixes per walk, I would
expect tabernacle about 6.5, ark 6, temple 5.5–6, palace 5.5, Nehemiah 5.

---

## 5 · Cut or hide for 1.0

- **Temple s01** — remove from the guided tour unless the recompose lands in 30 minutes. Start at s02.
- **Palace s03 and s06** — remove both; s04 and s07 tell the cedar hall better once fix 1 is in.
- **Ark s15** — cut if the camera move does not work.
- **Nehemiah s03** — cut if B6 is not done; it is the weakest Building stop.
- **Shaft volumes** — off in the temple (B1), the tabernacle interior, the cedar hall and the throne hall.
- **Incense wisps** in the tabernacle and **storm puddles** at the ark — off unless fixed.
- **Wear-path and trample decals** (palace court, tabernacle door) — off unless fixed.
- **Soot spikes** at Nehemiah's towers — off.

## 6 · Tour UI, seen in the `hud` shots

Not art, but visible in every screenshot a tester will take:

- The title card uses the long sentence at some stops (Nehemiah s12 runs to five lines over the crowd; palace
  s11 covers the throne). Spec 2.12 asks for the short place line.
- The English UI shows Chinese references beside the English ones ("王上 7:15", "创 6:15").
- The `1c=0.445m` line is still under the caption; spec 2.12 says it goes.
- On phone the control panel takes about 28 % of the height while the chrome is up.

## 7 · On the developer's own list

Agreed: cone figures, the moody cedar hall, glassy shafts, glare at ark A-A and s16, cold shade at Nehemiah,
lamp highlights in the temple. The frame-rate hitch I cannot judge from stills.

Not on the list and worse than anything on it: B1 (beam on the veil and in the oracle), B2 (crosses on the
throne), B3 (red blotches in the court), and the artifacts B4–B7.
