import {lire,lirePrim,acc,Ecrivain,compacter} from './gltf.mjs'; import fs from 'node:fs'; import path from 'node:path'; import {execFileSync} from 'node:child_process';
const D='/private/tmp/claude-501/s/119144558386/scratchpad/dl/',sous=d=>path.join(D,d,'x',fs.readdirSync(D+d+'/x').find(x=>!x.startsWith('.')));
//const T=sous('tenues')+'/Exports/glTF (Godot-Unreal)/Outfits/',C=sous('corps')+'/Base Characters/Godot - UE/',H=sous('corps')+'/Hairstyles/',TX=sous('tenues')+'/Textures/';
// animations retenues
{const g=lire(sous('anims')+'/Unreal-Godot/UAL1_Standard.glb'),w=new Ecrivain(),map={};const cp=i=>{const n=g.nodes[i],k=w.j.nodes.push({name:n.name,translation:n.translation,rotation:n.rotation,scale:n.scale})-1;map[i]=k;const ch=(n.children||[]).filter(c=>g.nodes[c].mesh===undefined).map(cp);if(ch.length)w.j.nodes[k].children=ch;return k;};
 w.j.scenes[0].nodes=g.scenes[0].nodes.map(cp);w.j.animations=[];const veut=/^(Crouch_Fwd_Loop|Crouch_Idle_Loop|Death01|Driving_Loop|Fixing_Kneeling|Hit_Chest|Idle_Loop|Idle_Talking_Loop|Interact|Jog_Fwd_Loop|Jump_Land|Jump_Loop|Jump_Start|PickUp_Table|Pistol_Aim_Neutral|Pistol_Shoot|Roll|Sitting_Enter|Sitting_Exit|Sitting_Idle_Loop|Sprint_Loop|Swim_Fwd_Loop|Swim_Idle_Loop|Walk_Loop|Dance_Loop|Sword_Attack|Spell_Simple_Shoot|Spell_Simple_Idle_Loop|Punch_Cross)$/;
 const temps=new Map();
 for(const a of g.animations)if(veut.test(a.name)){const s=[],c=[];for(const ch of a.channels){const nn=g.nodes[ch.target.node].name;if(map[ch.target.node]===undefined||ch.target.path==='scale'||/leaf/.test(nn))continue;if(ch.target.path==='translation'&&!/^(root|pelvis)$/.test(nn))continue;
   const sa=a.samplers[ch.sampler];let t=acc(g,sa.input),v=acc(g,sa.output);const n=ch.target.path==='rotation'?4:3;
   let cst=true;for(let k=n;k<v.length&&cst;k++)if(Math.abs(v[k]-v[k%n])>2e-4)cst=false;if(cst){t=t.slice(0,1);v=v.slice(0,n);}
   const cle=t.length+':'+t[0]+':'+t.at(-1);if(!temps.has(cle))temps.set(cle,w.acc(Float32Array.from(t),'SCALAR',{minmax:true}));
   let out;if(n===4){const q=Int16Array.from(v,x=>Math.round(Math.max(-1,Math.min(1,x))*32767));out=w.acc(q,'VEC4',{norm:true});}else out=w.acc(Float32Array.from(v),'VEC3');
   s.push({input:temps.get(cle),output:out,interpolation:sa.interpolation==='STEP'?'STEP':'LINEAR'});c.push({sampler:s.length-1,target:{node:map[ch.target.node],path:ch.target.path}});}
   w.j.animations.push({name:a.name,samplers:s,channels:c});}
 console.log(w.j.animations.length,'animations');w.ecrire('jeu/modeles/animations.glb');}
