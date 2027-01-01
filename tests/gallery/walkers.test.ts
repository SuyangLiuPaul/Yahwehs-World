import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PATROLS, WALKER_VERSES } from '../../src/walk/walkers-data.ts';
import { angleDelta, blocked, cornerLead, headYaw, newVisit, patrolHits, stepRound, turnToward, visitStep } from '../../src/walk/walker-state.ts';
import { copyLines, EDITIONS } from '../../scripts/build-walker-lines.mjs';

test('walker lines are byte-identical copies of all 15 references in all four shipped editions', () => {
  const shipped = JSON.parse(readFileSync(new URL('../../public/data/walker-lines.json',import.meta.url),'utf8'));
  assert.deepEqual(shipped,copyLines());
  for (const [id,[book,ch,verse]] of Object.entries(WALKER_VERSES)) for (const [lang,edition] of Object.entries(EDITIONS)) {
    const original = JSON.parse(readFileSync(new URL(`../../public/data/reader/text/${edition}/${book}.json`,import.meta.url),'utf8'))[ch-1][verse-1];
    assert.ok(Buffer.from(original).equals(Buffer.from(shipped[id][lang].text)),`${id} ${edition}`);
  }
});

test('proximity holds through the hysteresis band, speaks once, and respects cooldown on re-entry', () => {
  const v=newVisit();
  assert.deepEqual(visitStep(v,3.6,.1,true,true),{stopped:false,speak:false});
  assert.deepEqual(visitStep(v,3.5,.1,true,true),{stopped:true,speak:true});
  for (let i=0;i<500;i++) assert.equal(visitStep(v,4.9,.1,true,true).speak,false);
  assert.equal(visitStep(v,5.01,.1,true,true).stopped,false);
  assert.equal(visitStep(v,3,.1,true,true).speak,true);
  visitStep(v,6,.1,true,true);
  assert.equal(visitStep(v,3,.1,true,true).speak,false);
  assert.equal(visitStep(v,3,24,true,true).speak,true);
});

test('tour suppression keeps feet moving, pause allows a bubble, and another visitor cannot steal it', () => {
  const a=newVisit(),b=newVisit();
  assert.deepEqual(visitStep(a,2,1,false,true),{stopped:false,speak:false});
  assert.equal(visitStep(a,2,1,true,true).speak,true);
  assert.equal(visitStep(b,2,1,true,false).speak,false);
  assert.equal(visitStep(b,2,1,true,true).speak,true);
});

test('body turns ease across ±pi, and the head remains within ±60 degrees', () => {
  assert.ok(Math.abs(angleDelta(Math.PI-.01,-Math.PI+.01)-.02)<1e-8);
  assert.ok(turnToward(0,Math.PI/2,.016)>0 && turnToward(0,Math.PI/2,.016)<.2);
  for (let i=-100;i<=100;i++) assert.ok(Math.abs(headYaw(0,i))<=Math.PI/3);
});

test('nobody swings round on standing feet: the body turns only while he steps, and he ends facing what he turned to', () => {
  for (const from of [-3,-1.5,-.4,.4,1.5,3]) {
    const g={yaw:from,spin:0,stride:0}; let x=0,z=0,seconds=0;
    for (let i=0;i<600;i++) {
      const was=g.yaw, stride=stepRound(g,0,false,1/60), turned=Math.abs(g.yaw-was)*60;
      if (stride<.02) assert.ok(turned<.1,`turned ${turned} rad/s with both feet still`);
      assert.ok(turned<1.6); x+=Math.sin(g.yaw)*.62*stride/60; z+=Math.cos(g.yaw)*.62*stride/60; if (stride>0) seconds=i/60;
    }
    assert.ok(Math.abs(angleDelta(g.yaw,0))<.2 && g.stride===0,`from ${from}: ends at ${g.yaw}, still stepping ${g.stride}`);
    assert.ok(seconds<4.5 && Math.hypot(x,z)<.6,`from ${from}: ${seconds} s and ${Math.hypot(x,z)} m`);
  }
});

test('3–6 patrols in every walk clear its actual collider boxes, including closing segments', async () => {
  const { buildWalks } = await import('./fixtures/walk-builders.ts');
  const walks = await buildWalks();
  const results: Record<string,number> = {};
  for (const [id,walk] of Object.entries(walks)) {
    if (id==="sinai"||id==="crossing"||id==="babylon"||id==="voyage") continue; // no one is on patrol: they stand, or go the one way (sinai-people.ts, crossing-people.ts, babylon-people.ts, voyage-people.ts)
    assert.ok(PATROLS[id]!.length>=3 && PATROLS[id]!.length<=6);
    const cubits = 'rescale' in walk ? [.445,.4,.6] : [.445];
    for (const cubit of cubits) {
      if ('rescale' in walk) walk.rescale(cubit);
      for (const p of PATROLS[id]!) {
        const ground = (x:number,z:number) => p.deck===undefined ? ('floorY' in walk ? walk.floorY(x,z) : 0) : p.deck*cubit;
        const hits=patrolHits(p.loop,cubit,ground,walk.colliders);
        results[id+'/'+p.id+'/'+cubit]=hits;
        // and as they are walked: corners taken as bends, two rounds of it
        { const g={yaw:Math.atan2(p.loop[1]![0]-p.loop[0]![0],p.loop[1]![1]-p.loop[0]![1]),spin:0,stride:0}; let x=p.loop[0]![0]*cubit,z=p.loop[0]![1]*cubit,next=1,corners=0,off=0;
          for (let i=0;i<60*400&&corners<2*p.loop.length;i++) {
            const to=p.loop[next]!,after=p.loop[(next+1)%p.loop.length]!,dx=to[0]*cubit-x,dz=to[1]*cubit-z,want=Math.atan2(dx,dz);
            if (Math.hypot(dx,dz)<cornerLead(.62,angleDelta(want,Math.atan2(after[0]-to[0],after[1]-to[1])))) { next=(next+1)%p.loop.length; corners++; }
            const way=.62*stepRound(g,want,true,1/60)/60; x+=Math.sin(g.yaw)*way; z+=Math.cos(g.yaw)*way;
            assert.ok(!blocked(x,ground(x,z),z,walk.colliders),`${id}/${p.id} walks into something at ${x.toFixed(2)}, ${z.toFixed(2)}`);
            const xs=p.loop.map(q=>q[0]*cubit),zs=p.loop.map(q=>q[1]*cubit); off=Math.max(off,Math.min(...xs)-x,x-Math.max(...xs),Math.min(...zs)-z,z-Math.max(...zs));
          }
          assert.equal(corners,2*p.loop.length,`${id}/${p.id} never comes round`); assert.ok(off<.12,`${id}/${p.id} swings ${off.toFixed(2)} m wide of his round`);
        }
        if (id==='ark') {
          p.loop.forEach((a,i)=>{
            const b=p.loop[(i+1)%p.loop.length]!;
            for(let step=0;step<=40;step++) {
              const x=(a[0]+(b[0]-a[0])*step/40)*cubit,z=(a[1]+(b[1]-a[1])*step/40)*cubit;
              assert.ok(walks.ark.platforms.some(box=>Math.abs(box.max.y-ground(x,z))<.01 && x>=box.min.x && x<=box.max.x && z>=box.min.z && z<=box.max.z),'ark patrol stays on an actual deck, outside stair openings');
            }
          });
        }
      }
    }
  }
  console.log('patrol collider samples:',JSON.stringify(results));
  assert.equal(Object.values(results).reduce((a,b)=>a+b,0),0);
});

test('packed rigs preserve four clips, all vertices and skin transforms within quantization tolerance', async () => {
  const { walkerModel } = await import('./fixtures/walker-models.ts');
  const THREE = await import('three');
  for (const name of ['man','woman','priest']) {
    const [packed, original] = await Promise.all([walkerModel(name), walkerModel(name,true)]);
    assert.deepEqual(packed.animations.map(c=>c.name),['idle','walk','look','speak']);
    let pm:any,om:any;
    packed.scene.traverse(o=>{if ((o as any).isSkinnedMesh) pm=o;});
    original.scene.traverse(o=>{if ((o as any).isSkinnedMesh) om=o;});
    assert.equal(pm.geometry.attributes.position.count,om.geometry.attributes.position.count);
    const pmixer=new THREE.AnimationMixer(packed.scene), omixer=new THREE.AnimationMixer(original.scene);
    let maxError=0;
    for (const clip of packed.animations) {
      const pa=pmixer.clipAction(clip),oa=omixer.clipAction(original.animations.find(c=>c.name===clip.name)!);
      pa.play();oa.play();
      for (const time of [0,.3,.7,1.2]) {
        pmixer.setTime(time);omixer.setTime(time);
        packed.scene.updateMatrixWorld(true);original.scene.updateMatrixWorld(true);
        pm.skeleton.update();om.skeleton.update();
        for(let i=0;i<pm.geometry.attributes.position.count;i+=13) {
          const a=pm.getVertexPosition(i,new THREE.Vector3()),b=om.getVertexPosition(i,new THREE.Vector3());
          maxError=Math.max(maxError,a.distanceTo(b));
        }
      }
      pmixer.stopAllAction();omixer.stopAllAction();
    }
    console.log(`${name}: max sampled skinned position error ${maxError.toFixed(6)} m (source units)`);
    assert.ok(maxError<.004,`${name}: quantized rig deformation matches source`);
  }
});

test('real mixers: proximity, reduced motion, capture freeze, dynamic flags, and distance/frustum culling', async () => {
  const { registerHooks } = await import('node:module');
  const THREE=await import('three');
  const { walkerModel } = await import('./fixtures/walker-models.ts');
  const sources=Object.fromEntries(await Promise.all(['man','woman','priest','cast-young','cast-elder','cast-woman'].map(async k=>[k,await walkerModel(k)])));
  const globals=globalThis as any;
  globals.__walkerSources=sources;
  let reduced=false;
  const elements:any[]=[];
  function element() {
    const e:any={ className:'',hidden:false,style:{},children:[],offsetWidth:240,offsetHeight:160,textContent:'',
      setAttribute(){},append(...children:any[]){this.children.push(...children);},getBoundingClientRect(){return {left:12,top:72,width:351,height:608};} };
    elements.push(e);return e;
  }
  const hud:any={hidden:false};
  Object.assign(globals,{ document:{createElement:element,body:element(),getElementById:(id:string)=>id==='hud'?hud:null},location:{search:''},innerWidth:375,innerHeight:812,
    matchMedia:()=>({get matches(){return reduced;}}),fetch:async()=>({ok:true,json:async()=>JSON.parse(readFileSync(new URL('../../public/data/walker-lines.json',import.meta.url),'utf8'))}) });
  const walkerUrl=new URL('../../src/walk/render/walkers.ts',import.meta.url).href;
  const moduleUrl=(source:string)=>'data:text/javascript,'+encodeURIComponent(source);
  registerHooks({resolve(specifier,context,nextResolve){
    if(context.parentURL===walkerUrl) {
      if(specifier==='./walkers.css')return {url:moduleUrl('export {};'),shortCircuit:true};
      if(specifier==='../../locale.ts')return {url:moduleUrl("export const fullLocale=()=> 'en'; export const onLocale=()=>{};"),shortCircuit:true};
      if(specifier==='../capture.ts')return {url:moduleUrl('export const CAPTURE=false;'),shortCircuit:true};
      if(specifier==='./life.ts')return {url:moduleUrl("export const conformModel=()=>{};export const loadModel=async url=>globalThis.__walkerSources[url.split('/').pop().split('.')[0]];"),shortCircuit:true};
    }
    return nextResolve(specifier,context);
  }});
  const {addWalkers}=await import(walkerUrl);
  let touring=true;
  const setup=async(shot=false)=>{
    let frame:(dt:number)=>void=()=>{};
    const stage:any={scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(50,375/812,.04,200),walk:'tabernacle',shot,bakeExport:false,
      waitFor(){},addDynamic(){},markShadowsDirty(){},onFrame(fn:any){frame=fn;}};
    const walkers=addWalkers(stage,{cubit:()=>.445,ground:()=>0,colliders:()=>[],touring:()=>touring});
    await walkers.ready;
    const tick=(dt=.016)=>{stage.camera.updateMatrixWorld(true);frame(dt);};
    const approach=(actor:any)=>{stage.camera.position.copy(actor.root.position).add(new THREE.Vector3(0,1.6,2.5));stage.camera.lookAt(actor.root.position.clone().add(new THREE.Vector3(0,1.3,0)));};
    return {stage,walkers,tick,approach};
  };
  const {stage,walkers,tick,approach}=await setup();
  assert.equal(walkers.stats.mixers,4);
  walkers.root.traverse((o:any)=>assert.equal(o.userData.dynamic,true));
  const a=walkers.actors[0];
  approach(a);tick();assert.equal(elements.filter(e=>e.className==='walker-bubble'&&!e.hidden).length,0,'guided tour suppresses speech');
  touring=false;hud.hidden=true;approach(a);tick();
  assert.equal(elements.filter(e=>e.className==='walker-bubble'&&!e.hidden).length,0,'no bubble over the intro card (walk HUD hidden)');
  assert.notEqual(a.action,'speak','no speaking while the HUD is hidden');
  assert.equal(elements.find(e=>e.className==='walker-announcement').textContent,'','nothing announced behind the intro card');
  hud.hidden=false;approach(a);tick();
  assert.equal(a.action,'speak');
  const announcement=elements.find(e=>e.className==='walker-announcement');
  const announced=announcement.textContent;assert.ok(announced.includes('Exodus 30:19'));
  // he comes round to the visitor in a few short steps, and then stands
  const met=a.root.position.clone();
  for(let i=0;i<280;i++)tick();
  assert.ok(a.root.position.distanceTo(met)<.6,'comes round where he is');
  const anchor=a.root.position.clone();
  for(let i=0;i<40;i++)tick();
  assert.equal(a.root.position.distanceTo(anchor),0,'stopped throughout visit');
  assert.ok(Math.abs(angleDelta(a.root.rotation.y,Math.atan2(stage.camera.position.x-anchor.x,stage.camera.position.z-anchor.z)))<.25,'facing the visitor');
  assert.equal(announcement.textContent,announced,'announcement is stable during visit');
  assert.ok(Math.abs(a.headTurn)<=Math.PI/3);
  stage.camera.position.set(100,1.6,100);stage.camera.lookAt(110,1.6,110);tick();
  assert.equal(walkers.stats.updatedMixers,0);assert.equal(walkers.stats.culledMixers,4);
  stage.camera.position.copy(a.root.position).add(new THREE.Vector3(0,1.6,8));stage.camera.lookAt(stage.camera.position.clone().add(new THREE.Vector3(0,0,10)));tick();
  assert.equal(walkers.stats.updatedMixers,0,'off-screen rigs within 30 m are culled');
  reduced=true;const still=a.root.position.clone();for(let i=0;i<30;i++)tick();
  assert.equal(a.root.position.distanceTo(still),0);assert.equal(a.action,'idle');
  approach(walkers.actors[2]);tick();assert.equal(walkers.actors[2].action,'speak','reduced motion still turns and speaks');
  reduced=false;
  const frozen=await setup(true);const poses=frozen.walkers.actors.map((a:any)=>a.root.position.clone());
  frozen.approach(frozen.walkers.actors[0]);
  for(let i=0;i<60;i++)frozen.tick();
  for(const [i,a] of frozen.walkers.actors.entries()) {assert.equal(a.root.position.distanceTo(poses[i]),0);assert.equal(a.action,'idle');}
  assert.equal(frozen.walkers.stats.updatedMixers,0);
  for (const actor of walkers.actors) {
    actor.root.updateMatrixWorld(true);
    actor.model.traverse((o:any)=>{if(o.isSkinnedMesh)o.computeBoundingBox();});
    const actual=new THREE.Box3().setFromObject(actor.model).getSize(new THREE.Vector3()).y;
    assert.ok(actual>1.5 && actual<1.9,`real skinned height ${actual}`);
    assert.ok(actor.speed>.6 && actor.speed<.9,`clip-derived pace ${actor.speed}`);
  }
  console.log('derived paces (m/s)',JSON.stringify(Object.fromEntries(walkers.actors.map((a:any)=>[a.spec.kind,+a.speed.toFixed(4)]))));
});

test('people blink: shut for a fifth of a second, open nearly always', async () => {
  const { blink } = await import('../../src/walk/render/cast.ts');
  for (const who of [0, 1, 5]) {
    let shut = 0, most = 0; for (let i = 0; i < 6000; i++) { const v = blink(i / 100, who); assert.ok(v >= 0 && v <= 1); most = Math.max(most, v); if (v > .5) shut++; }
    assert.ok(most > .9 && shut > 60 && shut < 400, `${who}: ${most} ${shut}`);
  }
});

test('no one on patrol in Nehemiah comes up to the visitor at any stop of the tour, wide or upright', async () => {
  await import('./fixtures/walk-builders.ts');
  const { NEHEMIAH_TOUR } = await import('../../src/walk/nehemiah-tour.ts');
  const from = (x: number, z: number, a: readonly [number, number], b: readonly [number, number]) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) * .445;
  };
  NEHEMIAH_TOUR.forEach((s, i) => {
    for (const eye of [s, s.portrait]) {
      if (!eye) continue;
      for (const p of PATROLS.nehemiah!) p.loop.forEach((a, k) => {
        const m = from(eye.x, eye.z, a, p.loop[(k + 1) % p.loop.length]!);
        assert.ok(m > 7, `stop ${i + 1}: ${p.id} passes ${m.toFixed(1)} m from the camera`);
      });
    }
  });
});
