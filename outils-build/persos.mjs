import {lire,lirePrim,acc,Ecrivain,compacter} from './gltf.mjs'; import fs from 'node:fs'; import path from 'node:path'; import {execFileSync} from 'node:child_process';
const D='/private/tmp/claude-501/s/119144558386/scratchpad/dl/',sous=d=>path.join(D,d,'x',fs.readdirSync(D+d+'/x').find(x=>!x.startsWith('.')));
const T=sous('tenues')+'/Exports/glTF (Godot-Unreal)/Outfits/',C=sous('corps')+'/Base Characters/Godot - UE/',H=sous('corps')+'/Hairstyles/',TX=sous('tenues')+'/Textures/';
const jpg=(src,nom,taille,q=80)=>execFileSync('sips',['-s','format','jpeg','-s','formatOptions',String(q),'-Z',String(taille),src,'--out','jeu/modeles/'+nom+'.jpg'],{stdio:'ignore'});
function perso(nom,tenue,corps,coiffures){
  const o=lire(T+tenue+'.gltf'),b=lire(C+corps+'.gltf'),w=new Ecrivain(),sk=o.skins[0],noms=sk.joints.map(i=>o.nodes[i].name);
  // squelette recopié tel quel
  const old=o.nodes.findIndex(n=>n.name==='root'),map={};const cp=i=>{const n=o.nodes[i],k=w.j.nodes.push({name:n.name,translation:n.translation,rotation:n.rotation,scale:n.scale})-1;map[i]=k;const ch=(n.children||[]).map(cp);if(ch.length)w.j.nodes[k].children=ch;return k;};
  const racine=cp(old);w.j.skins=[{joints:sk.joints.map(i=>map[i]),inverseBindMatrices:w.acc(Float32Array.from(acc(o,sk.inverseBindMatrices)),'MAT4'),skeleton:racine}];
  const enfants=[racine],mats={};const ajoute=(n,m,ma)=>{mats[ma]??=w.j.materials.push({name:ma})-1;w.j.meshes.push({name:n,primitives:[w.prim(m,mats[ma])]});enfants.push(w.j.nodes.push({name:n,mesh:w.j.meshes.length-1,skin:0})-1);console.log('  ',n,m.idx.length/3);};
  const colle=l=>{const r={pos:[],nor:[],uv:[],joints:[],weights:[],idx:[]};for(const m of l){const d=r.pos.length/3;for(const k of['pos','nor','uv','joints','weights'])for(const x of m[k])r[k].push(x);for(const i of m.idx)r.idx.push(i+d);}return{...r,pos:Float32Array.from(r.pos),nor:Float32Array.from(r.nor),uv:Float32Array.from(r.uv)};};
  const lit=(g,filtre)=>{const out=[];for(const n of g.nodes)if(n.mesh!==undefined&&filtre(n)){const s=g.skins?.[n.skin??0];for(const p of g.meshes[n.mesh].primitives){const m=lirePrim(g,p);if(s){const j=s.joints.map(i=>noms.indexOf(g.nodes[i].name));m.joints=Array.from(m.joints,x=>j[x]);}m.mat=g.materials[p.material]?.name;out.push(m);}}return out;};
  const bras=lit(o,n=>/_Arms$/.test(n.name)),reste=lit(o,n=>!/_Arms$/.test(n.name)&&!/Hood/.test(n.name)),capuche=lit(o,n=>/Hood/.test(n.name));
  ajoute('tenue',colle(reste),'tenue');if(bras.length)ajoute('bras',colle(bras),'tenue');if(capuche.length)ajoute('capuche',colle(capuche),'tenue');
  const tete=noms.indexOf('Head'),cou=noms.indexOf('neck_01');
  for(const m of lit(b,()=>true)){let q=m;if(/Superhero/.test(m.mat)){const haut=i=>{let s=0;for(let k=0;k<4;k++){const j=m.joints[i*4+k];if(j===tete||j===cou)s+=m.weights[i*4+k];}return s>.45;};const F=[];for(let f=0;f<m.idx.length;f+=3)if(haut(m.idx[f])||haut(m.idx[f+1])||haut(m.idx[f+2]))F.push(m.idx[f],m.idx[f+1],m.idx[f+2]);q=compacter({...m,idx:F});}
    ajoute(/Superhero/.test(m.mat)?'tete':/Eye/.test(m.mat)?'yeux':'sourcils',q,/Superhero/.test(m.mat)?'peau':/Eye/.test(m.mat)?'yeux':'poils');}
  for(const c of coiffures){const dir=H+'Origin at 0/glTF (Godot)/',g=lire(dir+c+'.gltf');for(const n of g.nodes)if(n.mesh!==undefined)for(const p of g.meshes[n.mesh].primitives){const m=lirePrim(g,p),t=n.translation||[0,0,0];const N=m.pos.length/3;
      if(n.scale)for(const T of[m.pos,m.nor])for(let k=0;k<T.length;k+=3){const y=T[k+1],e=T===m.pos?n.scale[0]:1;T[k]*=e;T[k+1]=-T[k+2]*e;T[k+2]=y*e;}const a=[9,9,9],z=[-9,-9,-9];for(let k=0;k<m.pos.length;k++){m.pos[k]+=t[k%3];a[k%3]=Math.min(a[k%3],m.pos[k]);z[k%3]=Math.max(z[k%3],m.pos[k]);}console.log('  ',c,a.map(x=>x.toFixed(2)),z.map(x=>x.toFixed(2)),n.rotation,n.scale,g.materials[p.material]?.name);
      m.joints=Array.from({length:N*4},(_,i)=>i%4?0:tete);m.weights=Array.from({length:N*4},(_,i)=>i%4?0:1);ajoute('cheveux_'+c,m,/2/.test(g.materials[p.material]?.name)?'poils2':'poils');}}
  w.j.scenes[0].nodes=[w.j.nodes.push({name:'Armature',children:enfants})-1];w.ecrire('jeu/modeles/'+nom+'.glb');
}
console.log('coiffures',fs.readdirSync(H),fs.readdirSync(H+'Origin at 0/glTF (Godot)').filter(x=>x.endsWith('.gltf')));
perso('heros','Male_Ranger','Superhero_Male_FullBody',[]);
perso('homme','Male_Peasant','Superhero_Male_FullBody',['Hair_SimpleParted','Hair_Buzzed']);
perso('femme','Female_Peasant','Superhero_Female_FullBody',['Hair_Long','Hair_Buns']);
// animations retenues
{const g=lire(sous('anims')+'/Unreal-Godot/UAL1_Standard.glb'),w=new Ecrivain(),map={};const cp=i=>{const n=g.nodes[i],k=w.j.nodes.push({name:n.name,translation:n.translation,rotation:n.rotation,scale:n.scale})-1;map[i]=k;const ch=(n.children||[]).filter(c=>g.nodes[c].mesh===undefined).map(cp);if(ch.length)w.j.nodes[k].children=ch;return k;};
 w.j.scenes[0].nodes=g.scenes[0].nodes.map(cp);w.j.animations=[];const veut=/^(Crouch_Fwd_Loop|Crouch_Idle_Loop|Death01|Driving_Loop|Fixing_Kneeling|Hit_Chest|Idle_Loop|Idle_Talking_Loop|Interact|Jog_Fwd_Loop|Jump_Land|Jump_Loop|Jump_Start|PickUp_Table|Pistol_Aim_Neutral|Pistol_Shoot|Roll|Sitting_Enter|Sitting_Exit|Sitting_Idle_Loop|Sprint_Loop|Swim_Fwd_Loop|Swim_Idle_Loop|Walk_Loop|Dance_Loop)$/;
 const temps=new Map();
 for(const a of g.animations)if(veut.test(a.name)){const s=[],c=[];for(const ch of a.channels){const nn=g.nodes[ch.target.node].name;if(map[ch.target.node]===undefined||ch.target.path==='scale'||/leaf/.test(nn))continue;if(ch.target.path==='translation'&&!/^(root|pelvis)$/.test(nn))continue;
   const sa=a.samplers[ch.sampler];let t=acc(g,sa.input),v=acc(g,sa.output);const n=ch.target.path==='rotation'?4:3;
   let cst=true;for(let k=n;k<v.length&&cst;k++)if(Math.abs(v[k]-v[k%n])>2e-4)cst=false;if(cst){t=t.slice(0,1);v=v.slice(0,n);}
   const cle=t.length+':'+t[0]+':'+t.at(-1);if(!temps.has(cle))temps.set(cle,w.acc(Float32Array.from(t),'SCALAR',{minmax:true}));
   let out;if(n===4){const q=Int16Array.from(v,x=>Math.round(Math.max(-1,Math.min(1,x))*32767));out=w.acc(q,'VEC4',{norm:true});}else out=w.acc(Float32Array.from(v),'VEC3');
   s.push({input:temps.get(cle),output:out,interpolation:sa.interpolation==='STEP'?'STEP':'LINEAR'});c.push({sampler:s.length-1,target:{node:map[ch.target.node],path:ch.target.path}});}
   w.j.animations.push({name:a.name,samplers:s,channels:c});}
 console.log(w.j.animations.length,'animations');w.ecrire('jeu/modeles/animations.glb');}
for(const[s,n,t]of[[TX+'Ranger/T_Ranger_BaseColor.png','ranger',1024],[TX+'Ranger/T_Ranger_3_BaseColor.png','ranger3',1024],[TX+'Peasant/T_Peasant_BaseColor.png','paysan',1024],[TX+'Peasant/T_Peasant_2_BaseColor.png','paysan2',1024],[TX+'Peasant/T_Peasant_3_BaseColor.png','paysan3',1024],[TX+'Ranger/T_Ranger_Normal.png','ranger-n',1024],[TX+'Peasant/T_Peasant_Normal.png','paysan-n',1024],[TX+'Ranger/T_Ranger_ORM.png','ranger-orm',512],[TX+'Peasant/T_Peasant_ORM.png','paysan-orm',512],[C+'T_Superhero_Male_Dark.png','peau-h',1024],[C+'T_Superhero_Male_Normal.png','peau-h-n',1024],[C+'T_Superhero_Female_Dark_BaseColor.png','peau-f',1024],[C+'T_Superhero_Female_Normal.png','peau-f-n',1024],[C+'../Textures/T_Superhero_Male_Ligh.png','peau-h2',1024],[C+'../Textures/T_Superhero_Female_Light_BaseColor.png','peau-f2',1024],[C+'T_Eye_Brown.png','oeil',128],[C+'T_Hair_1_BaseColor.png','cheveux1',512],[C+'T_Hair_2_BaseColor.png','cheveux2',512],[C+'T_Hair_1_Normal.png','cheveux1-n',512],[C+'T_Hair_2_Normal.png','cheveux2-n',512]])jpg(s,n,t);
