import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
// Retain every vertex, skin, bone and animation byte; remove image references
// only so Node can exercise the shipped rig through the actual GLTFLoader.
export async function walkerModel(name: string, original = false) {
  const path = original ? `../../../handoff/walkers/${name}.glb` : `../../../public/models/walkers/${name}.glb`;
  const b = readFileSync(new URL(path,import.meta.url));
  const length=b.readUInt32LE(12), json=JSON.parse(b.subarray(20,20+length).toString());
  delete json.images; delete json.textures; json.materials=json.materials.map(()=>({pbrMetallicRoughness:{}}));
  const raw=JSON.stringify(json), chunk=Buffer.from(raw+' '.repeat((4-Buffer.byteLength(raw)%4)%4));
  const data=Buffer.concat([Buffer.alloc(20),chunk,b.subarray(20+length)]);
  data.write('glTF');data.writeUInt32LE(2,4);data.writeUInt32LE(data.length,8);data.writeUInt32LE(chunk.length,12);data.writeUInt32LE(0x4e4f534a,16);
  const g=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),''), jobs: Promise<unknown>[]=[];
  // the lighter triangle lists, as render/life.ts loadModel resolves them
  g.scene.traverse((o: any)=>{if(o.userData.lods?.length)jobs.push(Promise.all(o.userData.lods.map((i: number)=>g.parser.getDependency('accessor',i))).then(l=>{o.geometry.userData.lodIndex=l;}));});
  await Promise.all(jobs); return g;
}
