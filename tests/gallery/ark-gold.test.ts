import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/walk-builders.ts';
import * as THREE from 'three';

const { buildTabernacle } = await import('../../src/walk/tabernacle.ts');
const { buildTemple } = await import('../../src/walk/temple.ts');

for (const [name, build] of [['tabernacle', buildTabernacle], ['temple', buildTemple]] as const) {
  test(`${name}: the ark box, mercy seat and both cherubim share metallic gold`, async () => {
    const walk = build(.445);
    await walk.ready;
    // Identify the actual chest by its two nested cherubim, independently of material names.
    const chests: THREE.Object3D[] = [];
    walk.group.traverse(o => { if (o.children.filter(c => c.userData.shimmer).length === 2) chests.push(o); });
    assert.equal(chests.length, 1);
    const materials = new Set<THREE.MeshStandardMaterial>();
    let boxes = 0, cherubMeshes = 0;
    chests[0]!.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      if (o.geometry instanceof THREE.BoxGeometry) boxes++;
      else if (o.parent?.userData.shimmer) cherubMeshes++;
      assert.ok(o.material instanceof THREE.MeshStandardMaterial);
      const mat = o.material as THREE.MeshStandardMaterial;
      materials.add(mat);
      const hue = mat.color.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).h * 360;
      assert.ok(mat.name.startsWith('Interior Ark gold'), mat.name);
      assert.ok(mat.metalness >= .8, `metalness ${mat.metalness}`);
      assert.ok(hue >= 36 && hue <= 54, `gold hue ${hue} degrees`);
      assert.equal(mat.emissive.getHex(), 0);
      assert.equal(mat.blending, THREE.NormalBlending);
    });
    assert.ok(boxes >= 40, `the chest is crafted, not a box: plinth, feet, stiles, rails and beads (${boxes} blocks)`);
    assert.ok(cherubMeshes > 0, 'both cherubim were included in the scan');
    assert.ok(materials.size >= 3 && materials.size <= 4, `one gold family in ${materials.size} finishes: crown, body, recess, pole`);
    for (const mat of materials) console.info('ARK_GOLD_SCAN', name, mat.name, `metalness=${mat.metalness}`,
      `hue=${(mat.color.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).h * 360).toFixed(2)}`);
  });
}

// Round 6 A2c (F15): the mercy seat is one piece of pure gold with its cherubim (Ex 25:17-19): no sheet seam on it. The chest is overlaid (25:11).
for (const [name, build] of [['tabernacle', buildTabernacle], ['temple', buildTemple]] as const) {
  test(`${name}: the cover, its bead, both cherubim and the panels carry the no-seam define; the poles keep their sheets`, async () => {
    const walk = build(.445);
    const chests: THREE.Object3D[] = [];
    walk.group.traverse(o => { if (o.children.filter(c => c.userData.shimmer).length === 2) chests.push(o); });
    const chest = chests[0]!, C = .445;
    chest.updateWorldMatrix(true, true);
    const y0 = new THREE.Vector3().setFromMatrixPosition(chest.matrixWorld).y;
    let lid = 0, cherub = 0, panels = 0;
    chest.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      const d = (o.material as THREE.MeshStandardMaterial).defines ?? {}, one = 'WALK_ONE_PIECE' in d;
      const box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3());
      if (o.parent?.userData.shimmer) { cherub++; assert.ok(one, 'a cherub is of one piece with the cover'); }
      // the lid's plate: the flat part that lies on the crown, 1.5 cubits up (2.5 x 1.5 cubits and a little, 0.04 cubit thick; the beads are tubes)
      else if (!(o.geometry instanceof THREE.TubeGeometry) && size.y < 0.06 * C && Math.max(size.x, size.z) > 2.5 * C && Math.min(size.x, size.z) > 1.5 * C && box.min.y - y0 > 1.49 * C) { lid++; assert.ok(one, 'the mercy seat plate'); assert.equal(o.userData.arkPart, 'body'); const bead=chest.children.find(c => c.userData.arkPart === 'crown' && c instanceof THREE.Mesh) as THREE.Mesh;
        assert.deepEqual(o.material.color.toArray(), (bead.material as THREE.MeshStandardMaterial).color.toArray());
        assert.equal(o.material.metalness,1);
        assert.equal(o.material.roughness,.25);
        assert.equal(+d.WALK_LID_FLOOR,.70); }
      if (o.userData.arkPart === 'recess') { panels++; assert.ok(one, 'no sheet grid across the gold overlay'); }
      if (o.userData.arkPart === 'pole') assert.ok(!one, 'the poles are overlaid wood (Ex 25:13)');
    });
    assert.equal(lid, 1, 'exactly one plate is the cover'); assert.ok(cherub > 40 && panels >= 1);
  });
}
test('the no-seam define takes the seam and the per-sheet terms out of both the tone and the roughness', async () => {
  const { installChunks } = await import('../../src/walk/render/chunks.ts');
  installChunks();
  const CF = (THREE.ShaderChunk as Record<string, string>).color_fragment!, RF = (THREE.ShaderChunk as Record<string, string>).roughnessmap_fragment!;
  const at = CF.indexOf('#ifdef WALK_ONE_PIECE');
  assert.match(CF.slice(at, at + 80), /^#ifdef WALK_ONE_PIECE\s+leafSeam = 0\.0; leafSh = 0\.5;\s+#endif/);
  assert.ok(at > CF.indexOf('float leafSeam = '), 'after both are computed');
  assert.ok(at < CF.indexOf('diffuseColor.rgb *= ( 1.0 + 0.05 * ( leafSh - 0.5 ) )'), 'before the tone uses them');
  assert.match(RF, /WALK_SHEET_ROUGH \* \( leafSh - 0\.5 \) \+ 0\.2 \* leafSeam/, 'the roughness reads the same two values, so it follows');
});

// Round 6 B5 K8: a wing is seen at the wall's own level. Every wing vertex has featherRecess >= 0.02 (the body's is 0), and the even-room ceiling clamp
// takes 1.00 for those, WALK_OBJ_CEIL (1.10) for the body, before the clamp is applied.
test('the even-room ceiling clamp is 1.00 on wing vertices and WALK_OBJ_CEIL on the body', async () => {
  const { installChunks } = await import('../../src/walk/render/chunks.ts');
  installChunks();
  const L = (THREE.ShaderChunk as Record<string, string>).lights_fragment_end!;
  const at = L.indexOf('float walkCeil = WALK_OBJ_CEIL;');
  assert.ok(at > 0, 'the clamp starts from the body\'s ceiling');
  const rest = L.slice(at, at + 700);
  assert.match(rest, /#ifdef WALK_FEATHERS[\s\S]*?if \( vFeatherRecess > 0\.01 \) walkCeil = 1\.0;[\s\S]*?#endif[\s\S]*?min\( reflectedLight\.indirectSpecular, walkEvenLevel \* walkCeil \)/);
});
