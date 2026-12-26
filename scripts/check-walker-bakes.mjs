// Compare world-position hashes of the real builders before/after this worker
// change. Git is read-only. Canvas/image stubs cannot alter architectural positions.
import { execFileSync, spawnSync } from 'node:child_process';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
const file=fileURLToPath(import.meta.url);
if(!process.argv.includes('--scan')) {
  const scans=[];
  for(const before of [true,false]) {
    const result=spawnSync(process.execPath,[file,'--scan',...(before?['--before']:[])],{encoding:'utf8'});
    if(result.status!==0) {process.stderr.write(result.stderr);process.exit(result.status??1);}
    const line=result.stdout.split('\n').find(l=>l.startsWith('BAKE_SCAN '));
    if(!line)throw Error('missing scan result');
    scans.push(JSON.parse(line.slice(10)));
  }
  const report={before:scans[0],after:scans[1],equal:JSON.stringify(scans[0])===JSON.stringify(scans[1])};
  writeFileSync('handoff/walkers/bake-guard.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
  if(!report.equal)process.exitCode=1;
} else {
  const {buildWalks}=await import('../tests/gallery/fixtures/walk-builders.ts');
  if(process.argv.includes('--before'))registerHooks({load(url,context,nextLoad){
    const path=['src/walk/ark.ts','src/walk/nehemiah-works.ts'].find(p=>url.endsWith('/'+p));
    if(path) {
      const original=execFileSync('git',['show','HEAD:'+path],{encoding:'utf8'});
      return {format:'module',source:stripTypeScriptTypes(original,{mode:'transform'}).replaceAll('import.meta.env.DEV','false'),shortCircuit:true};
    }
    return nextLoad(url,context);
  }});
  const walks=await buildWalks();
  const result={};
  const {lightmapTargets}=await import('../src/walk/render/lightmap.ts');
  const {Vector3}=await import('three');
  for(const [id,walk] of Object.entries(walks)) {
    // The image-free fixture falls back to procedural models. Emulate the
    // shipped loadFigure's per-descendant dynamic marking on those stand-ins.
    walk.group.traverse(o=>{if(o.parent?.userData.dynamic)o.userData.dynamic=true;});
    const meshes=lightmapTargets([walk.group]);
    const hash=createHash('sha256');let vertices=0;
    for(const mesh of meshes) {
      const position=mesh.geometry.attributes.position,p=new Vector3();
      const bytes=Buffer.alloc(position.count*12);
      for(let i=0;i<position.count;i++) {
        p.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
        bytes.writeInt32LE(Math.round(p.x*1000),i*12);bytes.writeInt32LE(Math.round(p.y*1000),i*12+4);bytes.writeInt32LE(Math.round(p.z*1000),i*12+8);
      }
      hash.update(bytes);vertices+=position.count;
    }
    result[id]={meshes:meshes.length,vertices,hash:hash.digest('hex')};
  }
  console.log('BAKE_SCAN '+JSON.stringify(result));
}
