// The finish shared by the beasts, their fittings and the ark's jars and sacks. Small, so that the ark's first load does not wait for the beasts' coats.
import * as THREE from 'three';

/** the parts of the shader only a living beast has (ark-animals-coat.ts); without them it is a fitting, whose `grain` names its stuff */
export interface Hide { breathe: string; pattern: string; eyes: string }
/** A shared material: vertex colours carry the whole palette. The decks light a beast almost evenly from every side, so a form with one colour to it read
 *  as a paper cut-out; the shader gives back what such a room really leaves on a body: the belly and the inside of the legs darker than the back, contact
 *  shade near the floor, and the grain of the thing itself (coat, wood, straw, sackcloth, clay). No texture, no light of its own. `fitting` geometries
 *  carry `grain`: 0 wood, 1 straw, 2 sackcloth, 3 clay. */
export const animalMaterial = (hide?: Hide, clock = { value: 0 }) => {
  const fitting = !hide, { breathe, pattern, eyes } = hide ?? { breathe: '', pattern: '', eyes: '' };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    if (!fitting) sh.uniforms.arkClock = clock;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vBe;\nvarying float vBeUp;\n${fitting ? 'attribute float grain;\nvarying float vBeG;' : 'attribute vec4 habit, eyeAt; uniform float arkClock; varying float vPattern, vEyeR; varying vec3 vEyeP, vEye;'}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
	vec3 beS = vec3( 1.0 );
	#ifdef USE_INSTANCING
	beS = vec3( length( instanceMatrix[ 0 ].xyz ), length( instanceMatrix[ 1 ].xyz ), length( instanceMatrix[ 2 ].xyz ) );
	#endif
	vBe = position * beS; vBeUp = normalize( objectNormal ).y;${fitting ? ' vBeG = grain;' : breathe}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vBe; varying float vBeUp; ${fitting ? 'varying float vBeG;' : 'varying float vPattern, vEyeR; varying vec3 vEyeP, vEye;'}
float beH( vec3 p ) { p = fract( p * 0.3183 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float beN( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( mix( beH( i ), beH( i + vec3( 1, 0, 0 ) ), f.x ), mix( beH( i + vec3( 0, 1, 0 ) ), beH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( beH( i + vec3( 0, 0, 1 ) ), beH( i + vec3( 1, 0, 1 ) ), f.x ), mix( beH( i + vec3( 0, 1, 1 ) ), beH( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
	{
		float near = 1.0 - smoothstep( 8.0, 26.0, length( vViewPosition ) );
		float shade = mix( 0.50, 1.10, smoothstep( -0.85, 0.75, vBeUp ) ) * mix( 0.72, 1.0, smoothstep( 0.0, 0.38, vBe.y ) );
${fitting ? `		float g;
		if ( vBeG < 0.5 ) g = 0.80 + 0.40 * beN( vBe * vec3( 5.0, 46.0, 46.0 ) );
		else if ( vBeG < 1.5 ) { float s1 = beN( vBe * vec3( 9.0, 95.0, 70.0 ) ), s2 = beN( vBe * vec3( 24.0, 60.0, 130.0 ) + 7.0 ); g = 0.56 + 0.52 * s1 + 0.40 * s2 * s2; }
		else if ( vBeG < 2.5 ) { vec3 w = vBe * 210.0; g = 0.93 + 0.11 * near * sin( w.x + w.z ) * sin( w.y ); g *= 0.80 + 0.36 * beN( vBe * 9.0 ); }
		else { g = 0.78 + 0.30 * beN( vBe * vec3( 4.0, 13.0, 4.0 ) ) + 0.10 * beN( vBe * 60.0 ); g *= 1.0 - 0.10 * smoothstep( 0.85, 1.0, sin( vBe.y * 55.0 ) ); }` : `		float coat = beN( vBe * vec3( 26.0, 34.0, 11.0 ) ) * 0.6 + beN( vBe * vec3( 85.0, 100.0, 34.0 ) ) * 0.4;
		float g = 0.90 + 0.20 * beN( vBe * 3.2 + 5.0 ); g *= 1.0 + near * 0.48 * ( coat - 0.5 );
		${pattern}`}
		diffuseColor.rgb *= g * shade;${fitting ? '' : eyes}
	}`);
  };
  m.customProgramCacheKey = () => `ark-beast-3${fitting ? 'f' : ''}`;
  return m;
};
