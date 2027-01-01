// Build the real geometry/collider boxes without a GPU. Only image I/O and the
// canvas painting API are inert: neither determines the colliders or floorY.
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && context.parentURL?.includes('/src/')) {
      const url = new URL(specifier,context.parentURL);
      if (!/\.[a-z]+$/i.test(url.pathname) && existsSync(new URL(url.href+'.ts'))) return { url: url.href+'.ts', shortCircuit: true };
    }
    return nextResolve(specifier,context);
  },
  load(url,context,nextLoad) {
    if (url.includes('/src/') && url.endsWith('.ts')) return { format: 'module', source: stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'}).replaceAll('import.meta.env.DEV','false'), shortCircuit: true };
    return nextLoad(url,context);
  },
});
const noop = () => {};
function canvas() {
  const c: any = { width: 1, height: 1, addEventListener: noop, removeEventListener: noop, style: {} };
  const ctx = new Proxy({ canvas: c, getImageData: (_x:number,_y:number,w:number,h:number) => ({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),
    createImageData: (w:number,h:number) => ({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),
    measureText: () => ({width: 10}), createLinearGradient: () => ({addColorStop:noop}), createRadialGradient: () => ({addColorStop:noop}),
  } as any, { get: (o,k) => k in o ? o[k] : noop });
  c.getContext = () => ctx; return c;
}
Object.assign(globalThis,{ document: { createElement: canvas, createElementNS: canvas }, window: {devicePixelRatio:1}, devicePixelRatio:1 });
THREE.TextureLoader.prototype.load = function(_url:any,onLoad:any) { const t = new THREE.Texture({width:1,height:1}); queueMicrotask(() => onLoad?.(t)); return t; };
GLTFLoader.prototype.load = function(_url:any,_onLoad:any,_progress:any,onError:any) { queueMicrotask(() => onError?.(new Error('No model I/O in collider test'))); } as any;
export async function buildWalks() {
  const { buildTabernacle } = await import('../../../src/walk/tabernacle.ts');
  const { buildTemple } = await import('../../../src/walk/temple.ts');
  const { buildArk } = await import('../../../src/walk/ark.ts');
  const { buildPalace } = await import('../../../src/walk/palace.ts');
  const { buildNehemiah } = await import('../../../src/walk/nehemiah.ts');
  const { NEHEMIAH_TOUR } = await import('../../../src/walk/nehemiah-tour.ts');
  const avoid = NEHEMIAH_TOUR.map((s,i) => {
    const previous=NEHEMIAH_TOUR[Math.max(0,i-1)]!;
    return [{x:previous.x,z:previous.z},...(s.via??[]),{x:s.x,z:s.z}];
  });
  // Jericho is built in metres (one to one); the framing test scales every walk from a cubit of .445
  const { buildJericho } = await import('../../../src/walk/jericho.ts');
  const jericho = { colliders: buildJericho({ phone: true }).colliders.map((b) => new THREE.Box3(b.min.clone().multiplyScalar(.445), b.max.clone().multiplyScalar(.445))) };
  // Mount Sinai is built in metres (one to one); the framing test scales every walk from a cubit of .445
  const { buildMountain, mountainSolids } = await import('../../../src/walk/sinai-mountain.ts'), { clearFor } = await import('../../../src/walk/sinai-views.ts'), { SINAI_TOUR } = await import('../../../src/walk/sinai-tour.ts');
  const sinai = { colliders: mountainSolids(buildMountain({ phone: true, clear: clearFor(SINAI_TOUR, true) }).blocks).map((b) => new THREE.Box3(b.min.clone().multiplyScalar(.445), b.max.clone().multiplyScalar(.445))) };
  // the crossing is in metres too; its water is solid (the two walls: whole, the sea reaches no camera of the tour)
  const { waterSolids } = await import('../../../src/walk/crossing-plan.ts');
  const crossing = { colliders: waterSolids(true).map((b) => new THREE.Box3(b.min.clone().multiplyScalar(.445), b.max.clone().multiplyScalar(.445))) };
  // Babylon too is built in metres
  const { buildCity } = await import('../../../src/walk/babylon-city.ts');
  const babylon = { colliders: buildCity({ phone: true }).solids.map((b) => new THREE.Box3(b.min.clone().multiplyScalar(.445), b.max.clone().multiplyScalar(.445))) };
  // the voyage as well; its stops lie in different days, so only what stands in all of them is here: her sides, the house and the masts
  const { boardWalls } = await import('../../../src/walk/voyage-plan.ts');
  const voyage = { colliders: boardWalls({ boat: false, broken: false, yard: false }).map((b) => new THREE.Box3(b.min.clone().multiplyScalar(.445), b.max.clone().multiplyScalar(.445))) };
  return { voyage, crossing, babylon, jericho, sinai, tabernacle: buildTabernacle(.445), temple: buildTemple(.445), ark: buildArk(.445), palace: buildPalace(.445,{phone:true}), nehemiah: buildNehemiah(.445,{phone:true,avoid}) };
}
export async function buildHerodWalk(phone = true) {
  const { buildHerod } = await import('../../../src/walk/herod.ts');
  const { HEROD_TOUR } = await import('../../../src/walk/herod-tour.ts');
  return buildHerod({ phone, cameras: HEROD_TOUR.map((s) => ({ x: s.x, z: s.z })) });
}
export async function buildEzekielWalk(phone = true) {
  const { buildEzekiel } = await import('../../../src/walk/ezekiel.ts');
  const { EZEKIEL_TOUR } = await import('../../../src/walk/ezekiel-tour.ts');
  return buildEzekiel({ phone, cameras: EZEKIEL_TOUR.map((s) => ({ x: s.x, z: s.z })) });
}
export async function buildNewJerusalemWalk(phone = true) {
  const { buildCity } = await import('../../../src/walk/new-jerusalem-city.ts');
  const { CUBIT, footing } = await import('../../../src/walk/new-jerusalem-plan.ts');
  const city = buildCity(phone), ground = (x: number, z: number) => city.top(x, z) ?? footing(x, z);
  return { ...city, ground, floorY: (x: number, z: number) => footing(x / CUBIT, z / CUBIT) * CUBIT, standY: (x: number, z: number) => ground(x / CUBIT, z / CUBIT) * CUBIT };
}
