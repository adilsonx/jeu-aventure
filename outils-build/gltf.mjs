// Petite boîte à outils glTF sans dépendance : lire, filtrer, fusionner, écrire des GLB.
import fs from 'node:fs'; import path from 'node:path';
const COMP={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}, NB={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
export function lire(p){
  const b=fs.readFileSync(p); let g,bufs;
  if(b.toString('latin1',0,4)==='glTF'){const n=b.readUInt32LE(12); g=JSON.parse(b.toString('utf8',20,20+n)); bufs=[b.subarray(20+n+8)];}
  else {g=JSON.parse(b.toString('utf8')); bufs=g.buffers.map(x=>x.uri.startsWith('data:')?Buffer.from(x.uri.split(',')[1],'base64'):fs.readFileSync(path.join(path.dirname(p),decodeURIComponent(x.uri))));}
  g.bufs=bufs; g.dir=path.dirname(p); return g;
}
export function acc(g,i){
  const a=g.accessors[i],v=g.bufferViews[a.bufferView],T=COMP[a.componentType],n=NB[a.type],sz=T.BYTES_PER_ELEMENT,st=v.byteStride||n*sz,b=g.bufs[v.buffer],o=(v.byteOffset||0)+(a.byteOffset||0),out=new T(a.count*n);
  const dv=new DataView(b.buffer,b.byteOffset,b.byteLength),get={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType];
  for(let k=0;k<a.count;k++)for(let j=0;j<n;j++)out[k*n+j]=dv[get](o+k*st+j*sz,true);
  if(a.normalized){const d={5120:127,5121:255,5122:32767,5123:65535}[a.componentType];return Float32Array.from(out,x=>Math.max(x/d,-1));}
  return out;
}
export const image=(g,i)=>{const im=g.images[i]; if(im.uri)return fs.readFileSync(path.join(g.dir,decodeURIComponent(im.uri))); const v=g.bufferViews[im.bufferView];return g.bufs[0].subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);};
export class Ecrivain{
  constructor(){this.j={asset:{version:'2.0'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[]};this.p=[];this.o=0;}
  vue(buf,target){while(this.o%4){this.p.push(Buffer.alloc(1));this.o++;}const v={buffer:0,byteOffset:this.o,byteLength:buf.length};if(target)v.target=target;this.p.push(buf);this.o+=buf.length;return this.j.bufferViews.push(v)-1;}
  acc(arr,type,{target,minmax,norm}={}){const ct=+Object.keys(COMP).find(k=>arr instanceof COMP[k]),n=NB[type],a={bufferView:this.vue(Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength),target),componentType:ct,count:arr.length/n,type};
    if(norm)a.normalized=true;
    if(minmax){a.min=Array(n).fill(1/0);a.max=Array(n).fill(-1/0);for(let i=0;i<arr.length;i++){const k=i%n;if(arr[i]<a.min[k])a.min[k]=arr[i];if(arr[i]>a.max[k])a.max[k]=arr[i];}}
    return this.j.accessors.push(a)-1;}
  prim({pos,nor,uv,joints,weights,idx},material){const at={POSITION:this.acc(pos,'VEC3',{target:34962,minmax:true})};
    // normales sur 8 bits, uv en flottants, poids sur 8 bits : bien plus léger
    if(nor){const q=new Int8Array(nor.length/3*4);for(let i=0;i<nor.length/3;i++)for(let k=0;k<3;k++)q[i*4+k]=Math.round(Math.max(-1,Math.min(1,nor[i*3+k]))*127);const a=this.acc(q,'VEC4',{});const A=this.j.accessors[a];A.type='VEC3';A.normalized=true;const v=this.j.bufferViews[A.bufferView];v.byteStride=4;v.target=34962;(this.j.extensionsUsed??=['KHR_mesh_quantization']);(this.j.extensionsRequired??=['KHR_mesh_quantization']);at.NORMAL=a;}
    if(uv)at.TEXCOORD_0=this.acc(uv,'VEC2',{target:34962});
    if(joints){at.JOINTS_0=this.acc(Uint8Array.from(joints),'VEC4',{target:34962});const w=new Uint8Array(weights.length);for(let i=0;i<weights.length;i+=4){let s=0,m=0;for(let k=0;k<4;k++){w[i+k]=Math.round(weights[i+k]*255);s+=w[i+k];if(w[i+k]>w[i+m])m=k;}w[i+m]+=255-s;}at.WEIGHTS_0=this.acc(w,'VEC4',{target:34962,norm:true});}
    const n=pos.length/3;return{attributes:at,indices:this.acc(n<65536?Uint16Array.from(idx):Uint32Array.from(idx),'SCALAR',{target:34963}),material};}
  ecrire(p){const bin=Buffer.concat(this.p);this.j.buffers=[{byteLength:Math.ceil(bin.length/4)*4}];for(const k of['materials','meshes','skins','animations'])if(this.j[k]&&!this.j[k].length)delete this.j[k];
    let js=Buffer.from(JSON.stringify(this.j));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);const b2=Buffer.concat([bin,Buffer.alloc((4-bin.length%4)%4)]);
    const h=Buffer.alloc(20);h.write('glTF',0,'latin1');h.writeUInt32LE(2,4);h.writeUInt32LE(28+js.length+b2.length,8);h.writeUInt32LE(js.length,12);h.write('JSON',16,'latin1');const c=Buffer.alloc(8);c.writeUInt32LE(b2.length,0);c.write('BIN\0',4,'latin1');
    fs.writeFileSync(p,Buffer.concat([h,js,c,b2]));console.log(path.basename(p),((28+js.length+b2.length)/1024|0)+' Ko');}
}
export function compacter(m){ // retire les sommets inutilisés
  const map=new Map(),n={pos:[],nor:[],uv:[],joints:[],weights:[]};const idx=Array.from(m.idx,i=>{let k=map.get(i);if(k===undefined){k=map.size;map.set(i,k);for(const[a,c]of[['pos',3],['nor',3],['uv',2],['joints',4],['weights',4]])if(m[a])for(let q=0;q<c;q++)n[a].push(m[a][i*c+q]);}return k;});
  return{pos:Float32Array.from(n.pos),nor:m.nor&&Float32Array.from(n.nor),uv:m.uv&&Float32Array.from(n.uv),joints:m.joints&&n.joints,weights:m.weights&&n.weights,idx};
}
export const lirePrim=(g,p)=>{const a=p.attributes,f=k=>a[k]===undefined?undefined:acc(g,a[k]);return{pos:f('POSITION'),nor:f('NORMAL'),uv:f('TEXCOORD_0'),joints:f('JOINTS_0'),weights:f('WEIGHTS_0'),idx:p.indices!==undefined?acc(g,p.indices):Uint32Array.from({length:f('POSITION').length/3},(_,i)=>i)};};
export function mat(n){if(n.matrix)return n.matrix;const[x,y,z,w]=n.rotation||[0,0,0,1],[a,b,c]=n.scale||[1,1,1],t=n.translation||[0,0,0];
  return[(1-2*(y*y+z*z))*a,2*(x*y+z*w)*a,2*(x*z-y*w)*a,0,2*(x*y-z*w)*b,(1-2*(x*x+z*z))*b,2*(y*z+x*w)*b,0,2*(x*z+y*w)*c,2*(y*z-x*w)*c,(1-2*(x*x+y*y))*c,0,...t,1];}
export function mul(a,b){const o=Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o;}
