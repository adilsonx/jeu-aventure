import {lire,lirePrim,mat,mul} from './gltf.mjs'; import fs from 'node:fs'; import path from 'node:path';
const D='/private/tmp/claude-501/s/119144558386/scratchpad/dl/';
const g=lire(D+'voiture/CarConcept.glb'); console.log('racine',JSON.stringify(g.scenes),g.nodes[0].rotation,g.nodes[0].matrix,g.nodes[0].scale);
const V=(i,M,l)=>{const n=g.nodes[i],m=mul(M,mat(n));if(n.mesh!==undefined){let t=0,b=[9,9,9,-9,-9,-9],ms=[];for(const p of g.meshes[n.mesh].primitives){const q=lirePrim(g,p);t+=q.idx.length/3;ms.push(g.materials[p.material]?.name??p.material);for(let k=0;k<q.pos.length;k+=3){for(let r=0;r<3;r++){const v=m[r]*q.pos[k]+m[4+r]*q.pos[k+1]+m[8+r]*q.pos[k+2]+m[12+r];b[r]=Math.min(b[r],v);b[r+3]=Math.max(b[r+3],v);}}}console.log(i,n.name,t,ms.join('/'),b.map(x=>x.toFixed(2)).join(' '));}for(const c of n.children||[])V(c,m);};
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]; for(const r of g.scenes[0].nodes)V(r,I);
for(const m of g.materials)console.log(JSON.stringify({n:m.name,c:m.pbrMetallicRoughness,e:m.emissiveFactor,a:m.alphaMode,x:Object.keys(m.extensions||{}),nt:m.normalTexture}));
const base=path.join(D,'tenues/x',fs.readdirSync(D+'tenues/x')[0],'Exports/glTF (Godot-Unreal)/Outfits'); const r=lire(base+'/Male_Ranger.gltf');
for(const k of ['root','pelvis','spine_01','spine_03','neck_01','Head','clavicle_l','upperarm_l','lowerarm_l','hand_l','thigh_l','calf_l','foot_l']){const n=r.nodes.find(x=>x.name===k);console.log(k,n.translation?.map(v=>+v.toFixed(3)),n.rotation?.map(v=>+v.toFixed(3)),n.scale);}
console.log(r.nodes.at(-1),r.nodes[65],JSON.stringify(r.materials));
