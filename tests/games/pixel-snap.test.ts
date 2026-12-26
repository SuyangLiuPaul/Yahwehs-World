import test from 'node:test';
import assert from 'node:assert/strict';
import { snapAxis, pixelSize, CameraRig, lookFrame } from '../../src/games/engine/camera.ts';
for (const k of [2, 4, 5, 7])
    test(`k=${k}: 1,000-step pan has whole-texel geometry shifts, positive remainder and device-pixel slide`, () => { let last = 0; for (let i = 0; i < 1000; i++) {
        const s = snapAxis(-20 + i * .037, 3, k, 3);
        assert.ok(s.remainder >= 0 && s.remainder < 1);
        assert.equal(s.whole - last, Math.round(s.whole - last));
        assert.ok(Math.abs(s.slide * 3 - Math.round(s.slide * 3)) < 1e-10);
        assert.ok(Math.abs(s.snapped * 3 + s.remainder - (-20 + i * .037) * 3) < 1e-10);
        last = s.whole;
    } });
for (const [w, h, dpr] of [[375, 812, 3], [768, 1024, 2], [1440, 900, 2], [844, 390, 3]])
    test(`${w}×${h}@${dpr} pipeline meets internal pixel budget including border`, () => { const phone = Math.min(w!, h!) < 768, s = pixelSize(w!, h!, dpr!, phone); assert.ok((s.w + 4) * (s.h + 4) <= (phone ? 200000 : 250000)); assert.ok(s.w * s.k >= w! * dpr!); assert.ok(s.w * s.k - w! * dpr! < s.k); });
test('four yaws frame the same target with finite matrices and integer zooms', () => { const rig = new CameraRig([-172, -44, 172, 65]); for (let i = 0; i < 4; i++) {
    rig.frame([0, 0], 1, Math.PI / 4 + i * Math.PI / 2);
    rig.update(300, 250, 4, 2);
    assert.ok(rig.camera.projectionMatrix.elements.every(Number.isFinite));
} rig.stepZoom(1); assert.equal(rig.zoom, 1.25); });

test('Pixel and dev Smooth have identical camera matrices at the same viewport/quest', () => {
    for (const [w,h,dpr] of [[375,812,3],[768,1024,2],[1440,900,2]]) {
        const p=lookFrame(w!,h!,dpr!,false),s=lookFrame(w!,h!,dpr!,true);
        assert.deepEqual([p.viewW,p.viewH],[s.viewW,s.viewH]);
        const pixel=new CameraRig([-172,-44,172,65]),smooth=new CameraRig([-172,-44,172,65]);
        pixel.frame([0,0],1,Math.PI/4);smooth.frame([0,0],1,Math.PI/4);
        pixel.update(p.viewW,p.viewH,p.snapK,p.dpr);smooth.update(s.viewW,s.viewH,s.snapK,s.dpr);
        assert.deepEqual(pixel.camera.projectionMatrix.elements,smooth.camera.projectionMatrix.elements);
        assert.deepEqual(pixel.camera.matrixWorld.elements,smooth.camera.matrixWorld.elements);
    }
});
