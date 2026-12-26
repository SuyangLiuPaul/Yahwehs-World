# Reference from the owner, 2026-12-07: a scene built entirely by script

Source: Instagram reel by @dodoships.ai, https://www.instagram.com/reel/Dgl5vBEgqTK/
Paul: 「你也可以参考这个，然后交给 Astra 去做」.

## What the reel shows

The scene is a Christmas-market stall in Blender. Every object comes from one Python script; nothing is modelled by hand or downloaded. It is built in seven passes, and each pass is visible on its own:

1. **Model.** Plain blocks for the stall, roof, counter, fence and trees.
2. **Colour.** Flat base colours on those blocks.
3. **Materials.** Wood grain, roughness and metal, all written as procedural shader nodes. No texture files.
4. **Light.** A warm string of bulbs, a lamp post and lit shelves, set against a cold blue night sky.
5. **Snow.** Snow cover on the roof, ground and fence.
6. **Weather.** Falling snow, atmosphere and depth.
7. **Camera.** A low, cinematic framing with shallow depth of field.

The "before" frame is flat coloured boxes. The "after" frame reads as a photo, and the big jumps come from passes 3, 4 and 6.

## What to take from it for Yahweh's World

This already matches our own policies:
- materials are written as code, not Higgsfield textures ([[yahwehs-globe-generation-policy]]);
- crowds and props come from local Blender.

What to copy is the **method**:
- **Build each scene in the same 7 passes**, and commit after each one. The tabernacle, the temple, the ark (game and walk-through) and the key walk scenes should each be one re-runnable script.
- **Keep a before/after strip per scene**: a screenshot of each pass, the same camera every time, saved as `handoff/previews/<scene>/pass-1..7.png`. That strip is how the main session reviews the work against the Fable spec.
- **Spend the effort where the reel's jumps came from**: materials, light, then atmosphere.
  - Light: warm fire or oil-lamp light against cool sky light; most scenes are desert day or night.
  - Atmosphere: dust, haze, smoke from the altar, incense, and Sinai's cloud and fire.
- **Camera last**: give each scene a cinematic framing (low angle, depth of field) for the store screenshots and the hero shots.

## Rules that still apply

- These are the standard and the review rules in AGENTS.md and handoff/05, 09 and 11. Measure first, and give before/after numbers.
- Scripture and church rules:
  - Biblical dimensions and materials only; the measurements come from the text.
  - Use the name Yahweh.
  - No Trinity imagery.
- No paid assets.
- Being "done" means the real screenshots pass the main session's review. Green scripts are not enough.
