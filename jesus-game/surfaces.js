import * as T from './vendor/three/three.module.min.js';
const cache=new Map(),loader=new T.TextureLoader();
export function photoSurface(name,rx=1,ry=1){
 const key=name+':'+rx+':'+ry;if(cache.has(key))return cache.get(key);
 const map=loader.load(new URL('./textures/'+name+'.jpg',import.meta.url).href);
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.MirroredRepeatWrapping;map.repeat.set(rx,ry);map.anisotropy=8;
 const bump=map.clone();bump.colorSpace=T.NoColorSpace;bump.needsUpdate=true;
 const result={map,bump};cache.set(key,result);return result;
}
