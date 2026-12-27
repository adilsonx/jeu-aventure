import {lire,lirePrim,mat,mul,Ecrivain,compacter} from './gltf.mjs';
const S='/private/tmp/claude-501/s/119144558386/scratchpad/dl/voiture/CarConcept.glb', g=lire(S), I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
// Simplification par contraction d'arêtes (erreur quadrique), bords et coutures protégés.
export function simplifier(m,ratio){
  const nv=m.pos.length/3, cible=Math.floor(m.idx.length/3*ratio)*3; let F=Array.from(m.idx); if(m.idx.length<300||ratio>=1)return m;
  const P=m.pos,Q=new Float64Array(nv*10),bord=new Uint8Array(nv),ar=new Map();
  for(let f=0;f<F.length;f+=3)for(let k=0;k<3;k++){const a=F[f+k],b=F[f+(k+1)%3],c=a<b?a*nv+b:b*nv+a;ar.set(c,(ar.get(c)||0)+1);}
  for(const[c,n]of ar)if(n!==2){bord[Math.floor(c/nv)]=1;bord[c%nv]=1;}
  const plan=(a,b,c)=>{const ux=P[b*3]-P[a*3],uy=P[b*3+1]-P[a*3+1],uz=P[b*3+2]-P[a*3+2],vx=P[c*3]-P[a*3],vy=P[c*3+1]-P[a*3+1],vz=P[c*3+2]-P[a*3+2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1e-12;return[x/l,y/l,z/l,l];};
  for(let f=0;f<F.length;f+=3){const[a,b,c]=[F[f],F[f+1],F[f+2]],[x,y,z,l]=plan(a,b,c),d=-(x*P[a*3]+y*P[a*3+1]+z*P[a*3+2]);const q=[x*x,x*y,x*z,x*d,y*y,y*z,y*d,z*z,z*d,d*d];for(const v of[a,b,c])for(let k=0;k<10;k++)Q[v*10+k]+=q[k]*l;}
  const cout=(a,b)=>{const x=P[b*3],y=P[b*3+1],z=P[b*3+2],q=k=>Q[a*10+k]+Q[b*10+k];const n=m.nor?1-(m.nor[a*3]*m.nor[b*3]+m.nor[a*3+1]*m.nor[b*3+1]+m.nor[a*3+2]*m.nor[b*3+2]):0;
    return q(0)*x*x+2*q(1)*x*y+2*q(2)*x*z+2*q(3)*x+q(4)*y*y+2*q(5)*y*z+2*q(6)*y+q(7)*z*z+2*q(8)*z+q(9)+n*1e-7;};
  for(let tour=0;tour<40&&F.length>cible;tour++){
    const vois=Array.from({length:nv},()=>[]);for(let f=0;f<F.length;f+=3)for(let k=0;k<3;k++)vois[F[f+k]].push(f);
    const E=[],vu=new Set();for(let f=0;f<F.length;f+=3)for(let k=0;k<3;k++){const a=F[f+k],b=F[f+(k+1)%3];for(const[u,v]of[[a,b],[b,a]])if(!bord[u]){const c=u*nv+v;if(!vu.has(c)){vu.add(c);E.push([cout(u,v),u,v]);}}}
    E.sort((a,b)=>a[0]-b[0]);const pris=new Uint8Array(nv),vers=new Int32Array(nv).fill(-1);let reste=F.length;
    for(const[,u,v]of E){if(reste<=cible)break;if(pris[u]||pris[v])continue;let ok=true,sup=0;
      for(const f of vois[u]){const t=[F[f],F[f+1],F[f+2]];if(t.includes(v)){sup++;continue;}const A=plan(...t),B=plan(...t.map(x=>x===u?v:x));if(A[0]*B[0]+A[1]*B[1]+A[2]*B[2]<.35||B[3]<1e-10){ok=false;break;}}
      if(!ok)continue;vers[u]=v;for(let k=0;k<10;k++)Q[v*10+k]+=Q[u*10+k];for(const f of vois[u])for(let k=0;k<3;k++)pris[F[f+k]]=1;reste-=sup*3;}
    const N=[];for(let f=0;f<F.length;f+=3){const t=[0,1,2].map(k=>vers[F[f+k]]>=0?vers[F[f+k]]:F[f+k]);if(t[0]!==t[1]&&t[1]!==t[2]&&t[0]!==t[2])N.push(...t);}
    if(N.length===F.length)break;F=N;}
  return compacter({...m,idx:F});
}
const jeter=/WipersBase|Engine|HoodInterior|Emblem|HandleL$|HandleR$|License|RearHatch|Floormats|PedalAccel|PedalBrake|DoorL06|DoorR06/;
const teinte=n=>({'Paint 1 Carmine':'peinture1','Paint 2 Carmine':'peinture2',Glass:'vitre',Mechanical:'mecanique','Interior 3 Carmine':'cuir',Headlight:'phare',Brakelight:'feu',Signallight:'clignotant',Hardware:'metal',Mirror:'miroir',Brake:'frein',Disc:'disque',Rim2:'jante',Rim1:'noir',Tireside:'pneu',Tiretread:'pneu',Dashboard:'cadran'}[n]||'noir');
function construire(niveau){
  const lots={};
  const reduire=(nom,t)=>niveau===0?(/Wipers$/.test(nom)?.08:/Rim/.test(nom)?.3:/BrakePad/.test(nom)?.12:/Pillars|PanelsColor|RearPanelsColor1|BodyHood$/.test(nom)?.45:/Seats|Interior/.test(nom)?.45:t>1000?.6:1):(/Rim/.test(nom)?.1:t>400?.2:.6);
  const visite=(i,M,grp,pivot)=>{
    const n=g.nodes[i]; let m=mul(M,mat(n)); const nom=n.name||'pneu';
    if(jeter.test(nom))return; if(niveau&&/^Interior(?!Seats|Cage|DashMid|Door)|Wipers|BrakePad|Disc|Gasket/.test(nom))return;
    let r; if(r=nom.match(/^Wheel(Front|Rear)([LR])$/)){grp='roue'+(r[1]==='Front'?'Av':'Ar')+(r[2]==='L'?'G':'D');
      const ar=mul(M,mat(g.nodes.find(x=>x.name==='WheelRear'+r[2]))); m=[...ar.slice(0,12),...m.slice(12)];}
    else if(/^BodyDoorLColor1$/.test(nom))grp='porteG'; else if(/^BodyDoorRColor1$/.test(nom))grp='porteD'; else if(/SteeringCylinder/.test(nom))grp='volant'; else if(grp==='corps'&&/^Interior/.test(nom))grp='interieur';
    if(grp==='interieur'&&!/^Interior/.test(nom))grp='corps';
    if(n.mesh!==undefined)for(const p of g.meshes[n.mesh].primitives){
      let q=lirePrim(g,p);delete q.uv; q=simplifier(q,reduire(nom,q.idx.length/3));
      const po=new Float32Array(q.pos.length),no=new Float32Array(q.pos.length);
      for(let k=0;k<po.length;k+=3)for(let a=0;a<3;a++){po[k+a]=m[a]*q.pos[k]+m[4+a]*q.pos[k+1]+m[8+a]*q.pos[k+2]+m[12+a];no[k+a]=m[a]*q.nor[k]+m[4+a]*q.nor[k+1]+m[8+a]*q.nor[k+2];}
      const c=grp+'|'+teinte(g.materials[p.material]?.name),l=lots[c]??={pos:[],nor:[],idx:[]},o=l.pos.length/3;for(const x of po)l.pos.push(x);for(const x of no)l.nor.push(x);for(const x of q.idx)l.idx.push(x+o);
    }
    for(const c of n.children||[])visite(c,m,grp);
  };
  for(const r of g.scenes[0].nodes)visite(r,I,'corps');
  const w=new Ecrivain(),mats={},grs={};let tris=0;
  for(const[c,l]of Object.entries(lots)){const[gr,ma]=c.split('|');(grs[gr]??=[]).push([ma,l]);tris+=l.idx.length/3;}
  for(const[gr,ls]of Object.entries(grs)){
    let P=[0,0,0]; const bb=()=>{const a=[9,9,9],b=[-9,-9,-9];for(const[ma,l]of ls)if(!/^roue/.test(gr)||ma==='pneu')for(let k=0;k<l.pos.length;k++){a[k%3]=Math.min(a[k%3],l.pos[k]);b[k%3]=Math.max(b[k%3],l.pos[k]);}return[a,b];};
    const[a,b]=bb(); if(/^roue|volant/.test(gr))P=a.map((x,k)=>(x+b[k])/2); if(gr==='porteG')P=[1,.6,.95]; if(gr==='porteD')P=[-1,.6,.95];
    const prims=ls.map(([ma,l])=>{const pos=Float32Array.from(l.pos,(x,k)=>x-P[k%3]);mats[ma]??=w.j.materials.push({name:ma})-1;return w.prim({pos,nor:Float32Array.from(l.nor),idx:l.idx},mats[ma]);});
    w.j.meshes.push({name:gr,primitives:prims});w.j.scenes[0].nodes.push(w.j.nodes.push({name:gr,mesh:w.j.meshes.length-1,translation:P})-1);
    console.log(gr,ls.reduce((s,x)=>s+x[1].idx.length/3,0),'pivot',P.map(x=>+x.toFixed(2)),'taille',a.map((x,k)=>+(b[k]-x).toFixed(2)));
  }
  console.log('triangles',tris);w.ecrire('jeu/modeles/voiture'+(niveau?'-loin':'')+'.glb');
}
if(process.argv[1].endsWith('voiture.mjs')){construire(0);construire(1);}
