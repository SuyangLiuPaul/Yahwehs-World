import './fixtures/walk-builders.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

const { CAPERNAUM_TOUR: stops } = await import('../../src/walk/capernaum-tour.ts');
const { CAPERNAUM_PHONE, CAPERNAUM_SUBJECTS, CAPERNAUM_WIDE } = await import('../../src/walk/capernaum-views.ts');
const { bringFraming, settledCamera } = await import('../../src/walk/tour-framing.ts');
const { buildVillage } = await import('../../src/walk/capernaum-village.ts');
const { buildLand } = await import('../../src/walk/capernaum-land.ts');
const { shipStuffs } = await import('../../src/walk/voyage-kit.ts');
const { harbour, LENGTH, BEAM } = await import('../../src/walk/capernaum-boats.ts');
const { VILLAGERS, ROOF, walkFloor } = await import('../../src/walk/capernaum-plan.ts');
const { Walker } = await import('../../src/walk/controls.ts');
const { TourPlayer } = await import('../../src/walk/tour-player.ts');
const { isOpenWalk } = await import('../../src/gallery/walks.ts');
const read = (file: string) => readFileSync(new URL('../../'+file, import.meta.url), 'utf8');
const materials = shipStuffs(true);
const village = buildVillage(materials,true), land = buildLand(materials,true), port = harbour(materials,true);
land.land.add((await import('../../src/walk/capernaum-plants.ts')).plants(true));
const colliders = [...village.solids,...land.solids,...port.solids];
bringFraming('capernaum', CAPERNAUM_SUBJECTS, CAPERNAUM_PHONE, CAPERNAUM_WIDE);

test('Capernaum is open, with the small faces last and no named figure', () => {
  assert.equal(isOpenWalk('capernaum'),true);
  assert.match(read('capernaum.html'), /fonts\/fonts\.css"[\s\S]+fonts\/fonts-first\.css"/);
  assert.deepEqual([LENGTH,BEAM],[8.2,2.3]);
  for (const [,,,job] of VILLAGERS) assert.match(job,/^(mend|count|basket|sort|jar|lay)$/);
  for (const file of ['people','hands','sitters','village','mill','stone','plan','boats','land','plants','lake','hills']) {
    assert.doesNotMatch(read('src/walk/capernaum-'+file+'.ts'),/Jesus|耶[稣穌]|Иисус/i);
  }
});

test('every quotation, including both net passages, matches the local edition verbatim', () => {
  const refs = [[[40,4,13]], [[42,5,2]], [[42,5,2],[41,1,19]], [[41,2,14]], [[41,2,4]], [[42,7,5]], [[40,18,6]], [[41,4,35]]] as const;
  assert.equal(stops.length,refs.length);
  const { phrases, chars } = JSON.parse(read('public/data/zh-hant.json'));
  const hant = (s: string) => phrases[s] ?? s.replace(/[\u3000-\u303f\u4e00-\u9fff\uff01-\uff65]+/g,
    run => phrases[run] ?? [...run].map(c => chars[c] ?? c).join(''));
  for (const [i,stop] of stops.entries()) {
    for (const [edition,text,notice] of [
      ['web-yhwh',stop.note.en,'We do not draw Jesus.'], ['rst-yhwh',stop.note.ru,'Иисуса мы не изображаем.'],
      ['cuvs-yhwh',stop.note.zh,'这里不画耶稣。'], ['cuvs-yhwh-tr',hant(stop.note.zh),'這裡不畫耶穌。'],
    ] as const) {
      assert.ok(text.endsWith(notice),text);
      const quotes = [...text.matchAll(/[“«]([^”»]+)[”»]/g)];
      assert.equal(quotes.length,refs[i]!.length);
      for (const [j,[book,c,v]] of refs[i]!.entries()) {
        const verse = JSON.parse(read('public/data/reader/text/'+edition+'/'+book+'.json'))[c-1][v-1];
        assert.ok(verse.includes(quotes[j]![1]),edition+' '+text+' in '+verse);
      }
    }
  }
});

test('workers clear the walls, tools and railings, with a floor or deck at their feet', () => {
  const scenery = [...village.solids.slice(0,-VILLAGERS.length),...land.solids,...port.solids];
  for (const [x,z] of VILLAGERS) {
    const y = z>13 ? .09 : 0;
    const body = new THREE.Box3(new THREE.Vector3(x-.16,y+.01,z-.16),new THREE.Vector3(x+.16,y+1.72,z+.16));
    assert.ok(!scenery.some(b => b.intersectsBox(body)), 'blocked at '+[x,z]);
    assert.ok(walkFloor(x,z)===y || scenery.some(b=>b.containsPoint(new THREE.Vector3(x,y-.001,z)) && Math.abs(b.max.y-y)<.001));
  }
});

test('settled views keep the workers in sight and the evening boat inside both phone widths', () => {
  const subjects = [[],[],[0,1],[2,3],[4],[5],[6,7],[]];
  const scenery = [village.buildings,land.land,port.pier];
  for (const o of [...scenery,...port.boats]) o.updateMatrixWorld(true);
  for (const [w,h] of [[375,667],[375,812],[768,1024],[1280,800],[1440,900]] as const) {
    for (const [i,stop] of stops.entries()) {
      const camera = settledCamera('capernaum',i,stop,w/h,1,colliders);
      camera.updateMatrixWorld();
      for (const index of subjects[i]!) {
        const [x,z] = VILLAGERS[index]!, head = new THREE.Vector3(x,1.6,z);
        const ray = new THREE.Raycaster(camera.position,head.clone().sub(camera.position).normalize(),0,camera.position.distanceTo(head)-.28);
        assert.equal(ray.intersectObjects(scenery,true).length,0,'hidden worker '+index);
        const foot = new THREE.Vector3(x,0,z).project(camera);
        head.project(camera);
        assert.ok(head.z<1 && Math.abs(head.x)<1 && Math.abs(head.y)<1 && Math.abs(foot.x)<1, 'offscreen '+[w,h,index]);
        assert.ok((1-foot.y)/2 < (w===375 ? .56 : .74), 'low worker '+[w,h,index]);
      }
      if (i===7 && w===375) port.boats[2]!.traverse(o=>{
        if (!(o instanceof THREE.Mesh)) return;
        const p = o.geometry.getAttribute('position'), point = new THREE.Vector3();
        for(let k=0;k<p.count;k++) {
          point.fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld).project(camera);
          assert.ok(Math.abs(point.x)<.94 && point.y<1 && point.y>-.12);
        }
      });
    }
  }
});

test('a single thumb route through the door, up and down, to the pier, nets, press, tolls and into the hall', () => {
  Object.assign(globalThis,{addEventListener(){},innerWidth:375});
  Object.assign(document,{addEventListener(){}});
  const dom = new EventTarget();
  const walker = new Walker(new THREE.PerspectiveCamera(),dom as HTMLElement,colliders,{floorY:walkFloor});
  const thumb = (type:string,dx=0,dz=0) => dom.dispatchEvent(Object.assign(new Event(type),{
    changedTouches:[{identifier:1,clientX:88+dx*60,clientY:300+dz*60}],
  }));
  function go(axis:'x'|'z',goal:number,blocked=false) {
    const dir = Math.sign(goal-walker.position[axis]);
    thumb('touchstart');
    thumb('touchmove',axis==='x'?dir:0,axis==='z'?dir:0);
    for(let i=0;i<600 && (goal-walker.position[axis])*dir>.32;i++) walker.update(1/60);
    thumb('touchend');
    for(let i=0;i<55;i++) walker.update(1/60);
    if(!blocked) assert.ok(Math.abs(walker.position[axis]-goal)<.35, 'stopped short of '+axis+goal);
  }
  walker.moveTo(-1.25,4.8,0,.25);
  go('z',-7); go('z',3); go('x',2.9); go('z',-5.5);
  assert.ok(Math.abs(walker.position.y-ROOF-1.65)<.001);
  go('z',3); go('x',1); go('z',13.6);
  assert.ok(Math.abs(walker.position.y-1.74)<.001);
  go('z',7); go('x',-6); go('z',8.6); go('z',6.8); go('x',-10); go('z',2.3);
  go('z',7.1); go('x',6); go('x',9.12); go('z',-4.2); go('x',15); go('z',-12);
  assert.equal(walker.inputMode,'touch');
  for (const x of [.7,5]) {
    walker.moveTo(x,-2,0,.25); go('x',2.9,true);
    assert.ok(x<2 ? walker.position.x<2.1 : walker.position.x>3.7);
  }
  walker.moveTo(.4,1,0,.25); go('z',-7,true);
  assert.ok(walker.position.z> -4);
});

test('the running player visits all eight stops and finishes in light', () => {
  const player = new TourPlayer(1,stops), seen: number[] = [];
  let ended = 0;
  player.onStop = (_,i) => seen.push(i);
  player.onEnd = () => ended++;
  player.start(player.poseOf(stops[0]!));
  for(let frame=0;frame<150*60 && player.running;frame++) player.update(1/60);
  assert.deepEqual(seen,[0,1,2,3,4,5,6,7]);
  assert.equal(ended,1);
  assert.equal(player.fade,0);
});

test('every trunk a walker can come to stops him; beyond 48 m and up the slope the floor itself ends the walk', async () => {
  const { groveOf } = await import('../../src/walk/capernaum-land.ts'); let met = 0;
  for (const phone of [true,false]) { const own = phone ? land.solids : buildLand(materials,false).solids;
    for (const [x,z] of groveOf(phone)) { if (walkFloor(x,z) > 50) continue; met++; assert.ok(own.some(b=>x>b.min.x&&x<b.max.x&&z>b.min.z&&z<b.max.z&&b.max.y>walkFloor(x,z)+1.5),`open trunk at ${x.toFixed(1)}, ${z.toFixed(1)}`); } }
  assert.ok(met > 8); assert.ok(walkFloor(49,0) > 50 && walkFloor(0,-51) > 50);
});
