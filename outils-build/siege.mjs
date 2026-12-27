import {lire,lirePrim} from './gltf.mjs';
const g=lire('jeu/modeles/voiture.glb');
const show=(n)=>{const m=g.meshes[n.mesh];m.primitives.forEach(p=>{const q=lirePrim(g,p),nm=g.materials[p.material]?.name;const T={};let lo=[9,9,9],hi=[-9,-9,-9];for(let i=0;i<q.pos.length;i+=3){for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],q.pos[i+a]);hi[a]=Math.max(hi[a],q.pos[i+a]);}if(Math.abs(q.pos[i])<.16){const k=(Math.round(q.pos[i+2]*10)/10).toFixed(1);(T[k]??=[9,-9]);T[k][0]=Math.min(T[k][0],q.pos[i+1]);T[k][1]=Math.max(T[k][1],q.pos[i+1]);}}
console.log(n.name,nm,'t',n.translation,'bb',lo.map(x=>x.toFixed(2)),hi.map(x=>x.toFixed(2)));if(/interieur|corps/.test(n.name))console.log('  ',Object.entries(T).sort((a,b)=>a[0]-b[0]).map(([k,v])=>k+':'+v.map(a=>a.toFixed(2)).join('-')).join(' '));});};
g.nodes.filter(n=>n.mesh!=null&&/interieur|corps|volant/.test(n.name)).forEach(show);
