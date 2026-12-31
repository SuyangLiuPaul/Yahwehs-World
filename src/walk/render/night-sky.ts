// A sky without a sun: night, or the grey before dawn (Look.dome, looks.ts). The visible dome is a gradient with stars, slow cloud and, if asked for, the moon as a
// small plain disc; the light copy is the same gradient, so the shade under it has the sky's own colour. Radiances are scene-linear and written by hand:
// a night's exposure (Look.ev) is part of the same choice. Only the walks that ask for it load this file (crossing-look.ts).
import * as THREE from 'three';
import type { Sky } from 'three/addons/objects/Sky.js';
import { type Look, sunVector } from './looks.ts';
import { EQ_H, EQ_W, horizon, renderEquirect, type SkyResult } from './sky.ts';

export interface NightSky {
  /** scene-linear radiance straight up and at the horizon */
  zenith: [number, number, number];
  horizon: [number, number, number];
  /** a lighter band low in one quarter: where day is coming, or where it has gone (compass bearing, degrees) */
  glow?: { azimuth: number; color: [number, number, number]; height?: number; width?: number };
  moon?: { azimuth: number; elevation: number; radius?: number; color?: [number, number, number] };
  /** 0..1 */
  stars?: number;
  /** 0..1 cover, and the colour of the cloud's lit and dark parts */
  clouds?: number; cloudLit?: [number, number, number]; cloudDark?: [number, number, number];
  /** moonlight on the shaded side: a broad soft lobe round the moon, in the copy that lights the scene and nowhere to be seen */
  moonlight?: [number, number, number];
  /** multiply on the copy that lights the scene (default 1) */
  light?: number;
}
const bearing = (az: number, el: number) => { const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el); return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); };

export const nightSky = (o: NightSky) => (renderer: THREE.WebGLRenderer, look: Look, envSize: number): SkyResult => {
  const v3 = (c: readonly number[] | undefined, d: number[]) => new THREE.Vector3(...(c ?? d) as [number, number, number]);
  const material = new THREE.ShaderMaterial({
    name: 'NightSky', side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
    defines: envSize <= 64 ? { SMALL: 1 } : {},
    uniforms: {
      uZenith: { value: v3(o.zenith, []) }, uHorizon: { value: v3(o.horizon, []) }, uTime: { value: 0 },
      uGlowDir: { value: bearing(o.glow?.azimuth ?? 90, 0) }, uGlow: { value: v3(o.glow?.color, [0, 0, 0]) }, uGlowShape: { value: new THREE.Vector2(o.glow?.height ?? .22, o.glow?.width ?? 3) },
      uMoonDir: { value: bearing(o.moon?.azimuth ?? 0, o.moon?.elevation ?? 45) }, uMoon: { value: v3(o.moon ? o.moon.color ?? [1.5, 1.45, 1.3] : undefined, [0, 0, 0]) }, uMoonCos: { value: Math.cos(THREE.MathUtils.degToRad(o.moon?.radius ?? .55)) },
      uStars: { value: o.stars ?? 0 }, uClouds: { value: o.clouds ?? 0 }, uCloudLit: { value: v3(o.cloudLit, o.horizon) }, uCloudDark: { value: v3(o.cloudDark, o.zenith) },
      uLobe: { value: new THREE.Vector3() }, uGround: { value: new THREE.Vector4(0, 0, 0, 0) }, uScale: { value: 1 },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */`
      varying vec3 vDir; uniform vec3 uZenith,uHorizon,uGlowDir,uGlow,uMoonDir,uMoon,uCloudLit,uCloudDark,uLobe; uniform vec2 uGlowShape; uniform vec4 uGround;
      uniform float uTime,uMoonCos,uStars,uClouds,uScale;
      float h1(vec2 p){ vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); h+=dot(h,h.yzx+33.33); return fract((h.x+h.y)*h.z); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y); }
      void main(){
        vec3 d=normalize(vDir); float up=max(d.y,0.);
        vec3 c=mix(uHorizon,uZenith,pow(smoothstep(0.,.85,up),.55));
        vec2 flat2=normalize(d.xz+vec2(1e-5));
        c+=uGlow*pow(max(dot(flat2,uGlowDir.xz),0.),uGlowShape.y)*exp(-up/uGlowShape.x);
        float cover=0.;
        if(uClouds>0.){ vec2 q=d.xz/(.22+up)*1.35+vec2(uTime*.0016,uTime*.0007);
          float m=.56*n2(q)+.28*n2(q*2.3+7.)
          #ifndef SMALL
            +.11*n2(q*5.1+3.)+.05*n2(q*11.)
          #else
            +.16*n2(q*5.1+3.)
          #endif
          ; float edge=.80-.62*uClouds; cover=smoothstep(edge,edge+.24,m)*smoothstep(.0,.16,up);
          float lit=clamp((m-edge)*2.2,0.,1.); c=mix(c,mix(uCloudLit,uCloudDark,lit),cover*.92); }
        if(uStars>0.&&d.y>.02){ // a star is a round point in one cell of a grid laid on the cube's faces, so it neither swims nor stretches
          vec3 a=abs(d); vec2 g=a.x>a.y&&a.x>a.z?d.yz/a.x+vec2(5.,sign(d.x)*9.):a.y>a.z?d.xz/a.y+vec2(17.,3.):d.xy/a.z+vec2(29.,sign(d.z)*13.);
          g*=70.; vec2 cell=floor(g),f=fract(g)-.5; float r=h1(cell+3.7);
          if(r>.915){ vec2 at=vec2(h1(cell),h1(cell+19.))-.5; float size=.025+.075*pow(h1(cell+7.),7.), px=min(length(fwidth(d))*70./max(a.x,max(a.y,a.z)),.5); float dot_=(1.-smoothstep(size,size+max(px*.75,.03),length(f-at*.6)))*min(1.,.35+size/max(px,.02));
            c+=uStars*dot_*(.25+.75*pow(h1(cell+41.),3.))*mix(vec3(1.,.86,.72),vec3(.78,.88,1.),h1(cell+5.))*(1.-cover)*smoothstep(.02,.28,up); } }
        float md=dot(d,uMoonDir); c=mix(c,uMoon,step(1e-4,uMoon.x)*smoothstep(uMoonCos,mix(uMoonCos,1.,.18),md)*(1.-cover*.8));
        c+=uLobe*pow(max(md,0.),2.5);
        c*=uScale; c=mix(c,uGround.rgb,uGround.a*(1.-smoothstep(-.05,0.,d.y)));
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), material) as unknown as Sky;
  dome.name = 'Sky (night)'; dome.scale.setScalar(10); dome.frustumCulled = false; dome.renderOrder = -1000;
  const u = material.uniforms, moon = u.uMoon!.value as THREE.Vector3, disc = moon.clone(), stars = u.uStars!.value as number;
  // the light copy: no stars, no disc; below the horizon, the ground giving back what falls on it
  moon.set(0, 0, 0); u.uStars!.value = 0; const lobe = u.uLobe!.value as THREE.Vector3; if (o.moonlight) lobe.set(...o.moonlight);
  const first = renderEquirect(renderer, dome, 32); first.cube.dispose();
  const up = (() => { let s = [0, 0, 0]; for (let j = EQ_H / 2; j < EQ_H; j++) { const th = ((j + .5) / EQ_H - .5) * Math.PI, w = Math.cos(th) * Math.sin(th) * (Math.PI / EQ_H) * (2 * Math.PI / EQ_W);
    for (let i = 0; i < EQ_W; i++) { const k = (j * EQ_W + i) * 4; s = s.map((x, n) => x + first.data[k + n]! * w); } } return s; })();
  const albedo = new THREE.Color(look.sky.ground), sun = look.sun.on === false ? 0 : look.sun.intensity * Math.sin(THREE.MathUtils.degToRad(Math.max(0, look.sun.elevation))), tint = new THREE.Color(look.sun.color), light = o.light ?? 1;
  (u.uGround!.value as THREE.Vector4).set(albedo.r * (up[0]! * light + sun * tint.r) / Math.PI / light, albedo.g * (up[1]! * light + sun * tint.g) / Math.PI / light, albedo.b * (up[2]! * light + sun * tint.b) / Math.PI / light, 1);
  u.uScale!.value = light;
  const second = renderEquirect(renderer, dome, envSize), pmrem = new THREE.PMREMGenerator(renderer), env = pmrem.fromCubemap(second.cube.texture).texture;
  pmrem.dispose(); second.cube.dispose();
  u.uScale!.value = 1; (u.uGround!.value as THREE.Vector4).set(0, 0, 0, 0); lobe.set(0, 0, 0); moon.copy(disc); u.uStars!.value = stars;
  const s = sunVector(look), cool = horizon(first.data, new THREE.Vector3(-s.z, 0, s.x), 1), warm = horizon(first.data, s, 1);
  return { dome, env, horizonCool: cool, horizonWarm: warm, scale: 1, equirect: { width: EQ_W, height: EQ_H, data: second.data },
    updateWeather: (t) => { u.uTime!.value = t; }, dispose() { env.dispose(); dome.geometry.dispose(); material.dispose(); } };
};
