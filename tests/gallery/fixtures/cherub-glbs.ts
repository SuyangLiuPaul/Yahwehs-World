// File-backed transport for the real GLTFLoader and its meshopt decoder in Node.
import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function installCherubFiles() {
  const previous = GLTFLoader.prototype.load;
  GLTFLoader.prototype.load = function(url, onLoad, progress, onError) {
    if (!['/models/man.glb','/models/cherubim/cherub-oracle.glb','/models/cherubim/cherub-standing.glb','/models/cherubim/cherub-kneeling.glb'].includes(url))
      return previous.call(this,url,onLoad,progress,onError);
    const bytes = readFileSync(new URL('../../../public'+url,import.meta.url));
    if (url === '/models/man.glb') {
      // The fallback needs just the hands. Node has no image decoder.
      const length = bytes.readUInt32LE(12);
      const json = JSON.parse(bytes.subarray(20,20+length).toString());
      delete json.textures; delete json.images;
      json.materials = (json.materials ?? []).map(()=>({}));
      bytes.fill(32,20,20+length);
      bytes.write(JSON.stringify(json),20,length);
    }
    this.parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer,'',onLoad,onError);
  };
}
