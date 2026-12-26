import * as THREE from 'three';
import type { ArkAnimals } from '../../../src/walk/ark-animals.ts';
export function viewPopulation(animals: ArkAnimals, camera: THREE.PerspectiveCamera, C = .445) {
  animals.update(0,camera.position);
  const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const kinds=new Set();let count=0;
  for(const mesh of animals.group.children) {
    if(!mesh.userData.animalKind||!mesh.visible)continue;
    const matrix=new THREE.Matrix4();
    for(let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,matrix);
      const box=mesh.geometry.boundingBox!.clone().applyMatrix4(matrix);
      const centre=box.getCenter(new THREE.Vector3());
      // Floors and the hull are opaque: another deck or a kind behind the hull cannot satisfy this check.
      const eyeInside=Math.abs(camera.position.x)<150*C&&Math.abs(camera.position.z)<24.4*C&&camera.position.y<30*C;
      const animalInside=Math.abs(centre.z)<24.4*C;
      if(eyeInside && animalInside && Math.floor(centre.y/(10*C))!==Math.min(2,Math.floor((camera.position.y/C+3)/10)))continue;
      if(!eyeInside&&animalInside)continue;
      if(frustum.intersectsBox(box)) {kinds.add(mesh.userData.animalKind);count++;}
    }
  }
  return {kinds:kinds.size,animals:count};
}
