import * as THREE from "three";
import type {Scene} from "./CloudWalkthroughTemplate";
export type Vec=[number,number,number];
type Marker={position:Vec;label:string;color:string;sub?:string};
export type Shot={world:THREE.Scene;camera:THREE.PerspectiveCamera;markers:Marker[]};
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=(x:number)=>1-Math.pow(1-clamp(x),3);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const col=(s:string|undefined,d:string)=>s&&/^#[0-9a-f]{6}$/i.test(s)?s:d;
const v=(a:Vec)=>new THREE.Vector3(...a);
const rand=(i:number)=>((Math.sin(i*91.17+15.42)*43159.37)%1+1)%1;
export function disposeShot(shot:Shot){shot.world.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line){o.geometry.dispose();const m=Array.isArray(o.material)?o.material:[o.material];m.forEach(x=>x.dispose())}})}

export function buildStoryboardWorld(scene:Scene, t:number,p:number,width:number,height:number,accent:string,secondary:string):Shot{
 const world=new THREE.Scene(),markers:Marker[]=[];
 const aspect=width/Math.max(1,height),m=scene.scene_template;
 const fov=43,camera=new THREE.PerspectiveCamera(fov,aspect,.1,80);
 const distance=Math.max(7.1,6.5/Math.max(.76,aspect))+(m==="exploded_architecture"?1:0)+(m==="data_flow_journey"?1:0);
 const motion=scene.camera||"orbit";
 const yaw=motion==="static"?0:motion==="macro"?mix(.39,.05,ease(p)):motion==="impact"?Math.sin(p*10)*.065*(1-p):motion==="track"?mix(-.28,.28,ease(p)):motion==="reveal"?mix(.40,.13,ease(p)):.28*Math.sin(t*.8-.7);
 const radius=distance+(motion==="dolly"?1.0*(1-ease(p)):motion==="macro"?-.75*ease(p):motion==="impact"?-.3*Math.sin(p*Math.PI):0);
 camera.position.set(Math.sin(yaw)*radius, motion==="static"?2.05:motion==="reveal"?mix(4.0,2.1,ease(p)):2.05+Math.sin(t*.4)*.16,Math.cos(yaw)*radius);
 camera.lookAt(0,0,0);camera.updateMatrixWorld();
 world.add(new THREE.AmbientLight(0x92a7c5,.72));
 const l=new THREE.DirectionalLight(0xe3f5ff,1.03);l.position.set(4,7,6);world.add(l);
 const rim=new THREE.DirectionalLight(0x9bb8ff,.62);rim.position.set(-3,2,-4);world.add(rim);
 const material=(c:string,bright=false)=>bright?new THREE.MeshBasicMaterial({color:c}):new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.07,flatShading:true});
 const solid=(geo:THREE.BufferGeometry,c:string,pos:Vec=[0,0,0],rot:Vec=[0,0,0],parent:THREE.Object3D=world,bright=false)=>{
   const mesh=new THREE.Mesh(geo,material(c,bright));mesh.position.set(...pos);mesh.rotation.set(...rot);parent.add(mesh);return mesh;
 };
 const box=(w:number,h:number,d:number,c:string,pos:Vec=[0,0,0],parent:THREE.Object3D=world,bright=false)=>solid(new THREE.BoxGeometry(w,h,d),c,pos,[0,0,0],parent,bright);
 const ring=(r:number,c:string,pos:Vec=[0,0,0],rot:Vec=[Math.PI/2,0,0],parent:THREE.Object3D=world,thick=.018)=>solid(new THREE.TorusGeometry(r,thick,4,40),c,pos,rot,parent,true);
 const line=(from:Vec,to:Vec,c:string,opacity=.7)=>{const geo=new THREE.BufferGeometry().setFromPoints([v(from),v(to)]);world.add(new THREE.Line(geo,new THREE.LineBasicMaterial({color:c,transparent:true,opacity})))};
 const group=(pos:Vec=[0,0,0],rotation:Vec=[0,0,0])=>{const g=new THREE.Group();g.position.set(...pos);g.rotation.set(...rotation);world.add(g);return g};
 const marker=(pos:Vec,label:string,c:string,sub?:string)=>{if(label)markers.push({position:pos,label,color:c,sub})};
 const link=(from:Vec,to:Vec,c:string,i:number,bidirectional=false)=>{
    const a=v(from),b=v(to),d=b.clone().sub(a),len=d.length();if(len<.05)return;
    const shaft=solid(new THREE.CylinderGeometry(.035,.035,len,6),c,a.clone().lerp(b,.5).toArray() as Vec,[0,0,0],world,true);
    shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());
    for(let k=0;k<2;k++){const q=((t*.68+i*.19+k*.5)%1+1)%1;const pos=a.clone().lerp(b,bidirectional&&k===1?1-q:q).toArray() as Vec;solid(new THREE.OctahedronGeometry(.105),k?secondary:"#F9FFFF",pos,[0,t,0],world,true)}
    const arrow=solid(new THREE.ConeGeometry(.12,.25,6),c,a.clone().lerp(b,.77).toArray() as Vec,[0,0,0],world,true);
    arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
 };
 const terminal=(pos:Vec,scale=1,rot:Vec=[0,0,0],c=accent,lines=5)=>{
    const g=group(pos,rot);g.scale.setScalar(scale);
    box(3.20,2.12,.24,"#29425B",[0,0,0],g);
    box(3.07,1.96,.04,"#081625",[0,0,.145],g);
    box(3.03,.22,.04,"#294159",[0,.85,.18],g);
    for(let k=0;k<3;k++)box(.075,.075,.04,[ "#FF637A","#FFCB73","#5CF0A9"][k],[-1.39+k*.14,.855,.21],g,true);
    for(let i=0;i<lines;i++){const y=.56-i*.24;box(.13,.046,.025,"#4B6C83",[-1.35,y,.18],g,true);
      const progress=clamp(p*3-i*.16);const w=(.68+rand(i+2)*1.28)*progress;
      if(w>.01)box(w,.073,.026,i%3===0?secondary:i%3===1?c:"#ACC3DC",[-1.10+w/2,y,.205],g,true)}
    return g;
 };
 const chip=(pos:Vec,scale=1,c=accent,rot:Vec=[0,0,0])=>{
    const g=group(pos,rot);g.scale.setScalar(scale);
    box(1.74,1.74,.34,"#2B4561",[0,0,0],g);
    box(1.36,1.36,.12,"#13283C",[0,0,.22],g);
    box(.95,.95,.11,c,[0,0,.30],g,true);
    for(let i=0;i<6;i++){let z=-.70+i*.28;box(.13,.30,.12,"#A4B5CB",[z,1.02,0],g);box(.13,.30,.12,"#A4B5CB",[z,-1.02,0],g);box(.30,.13,.12,"#A4B5CB",[1.02,z,0],g);box(.30,.13,.12,"#A4B5CB",[-1.02,z,0],g)}
    box(.48,.48,.03,"#E2F7FF",[0,0,.37],g,true);return g;
 };
 const server=(pos:Vec,c:string,scale=1,rot:Vec=[0,0,0])=>{
    const g=group(pos,rot);g.scale.setScalar(scale);
    box(1.24,1.62,.78,"#283D5A",[0,0,0],g);
    for(let i=0;i<3;i++){box(1.02,.38,.045,"#0E233B",[0,.48-i*.49,.417],g);box(.54,.045,.03,c,[-.15,.48-i*.49,.45],g,true);box(.10,.10,.03,i===2?secondary:c,[.40,.48-i*.49,.45],g,true)}return g;
 };
 const db=(pos:Vec,c:string,scale=1)=>{
    const g=group(pos);g.scale.setScalar(scale);
    for(let i=0;i<3;i++){solid(new THREE.CylinderGeometry(.68,.68,.38,20),"#28455C",[0,-.42+i*.43,0],[0,0,0],g);solid(new THREE.CylinderGeometry(.69,.69,.055,20),c,[0,-.20+i*.43,0],[0,0,0],g,true);}
    solid(new THREE.CylinderGeometry(.57,.57,.09,20),"#A4B9D0",[0,.70,0],[0,0,0],g);return g;
 };
 const tick=(pos:Vec,c:string,yes:boolean)=>{
   const g=group(pos);
   const rod=(a:Vec,b:Vec)=>{const d=v(b).sub(v(a)),n=solid(new THREE.CylinderGeometry(.105,.105,d.length(),8),c,v(a).lerp(v(b),.5).toArray() as Vec,[0,0,0],g,true);n.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize())};
   if(yes){rod([-.42,0,0],[-.12,-.3,0]);rod([-.12,-.3,0],[.50,.36,0]);}
   else{rod([-.33,-.33,0],[.33,.33,0]);rod([-.33,.33,0],[.33,-.33,0]);}return g;
 };
 const nodeList=(scene.nodes||[]).slice(0,4);
 const supplied=(i:number)=>nodeList[i];
 // Ground plane and orbit lines use a sparse grid so the visual fills, rather than crowds, the stage.
 for(let i=-7;i<=7;i++){line([i,-2.05,-7],[i,-2.05,7],"#34536B",.20);line([-7,-2.05,i],[7,-2.05,i],"#34536B",.20)}
 ring(2.75,"#28455B",[0,-2,0]);ring(2.48,"#213D54",[0,-1.99,0]);
 switch(m){
 case "bug_explosion":{
   terminal([0,.16,-.25],1.36,[.04,-.18,.035],"#FF637A",4);
   tick([.36,.12,1.12],"#FF637A",false).scale.setScalar(1.4);
   const burst=ease(p*2.6);
   for(let i=0;i<22;i++){let a=i*2.399,r=.33+burst*(1.35+rand(i)*1.4);solid(new THREE.TetrahedronGeometry(.065+rand(i+1)*.16),i%4===0?"#FFE7CB":i%2?accent:secondary,[Math.cos(a)*r,Math.sin(a)*r*.76,.35+rand(i+4)*.7],[t*2+i,t+i,i],world,true)}
   ring(.65+burst*1.8,"#FB6076",[0,.1,.55],[0,0,0],world,.025);
   break;}
 case "floating_code_studio":{
   terminal([-.40,.27,-.45],1.24,[.10,-.35,-.04],accent,5);
   terminal([.65,-.23,.45],1.05,[.02,.15,.035],accent,6);
   const y=.10+Math.sin(t*2)*.08;solid(new THREE.BoxGeometry(2.65,.08,.05),accent,[.35,y,1.03],[0,0,0],world,true);
   for(let i=0;i<7;i++)solid(new THREE.OctahedronGeometry(.075),i%2?accent:secondary,[2.0+Math.sin(t+i)*.18,-1.3+i*.39,-.3],[t,i,0],world,true);break;}
 case "exploded_architecture":{
   const n=(nodeList.length||3),gap=mix(.40,.98,ease(p*1.45));
   for(let i=0;i<n;i++){let y=(i-(n-1)/2)*gap;const c=col(supplied(i)?.color,i%2?secondary:accent);
      const g=group([0,y,0],[.05,.25+Math.sin(t*.5)*.10,0]);box(3.4,.28,2.1,"#2B4864",[0,0,0],g);box(3.16,.06,1.9,c,[0,.18,0],g,true);
      for(let j=0;j<4;j++)box(.36,.08,.30,"#0D2037",[-1.12+j*.72,.25,.18],g);
      if(supplied(i))marker([1.79,y,.2],supplied(i).label,c);
      
   }
   (scene.edges||[]).forEach((e,i)=>{const a=nodeList.findIndex(x=>x.id===e.from_id),b=nodeList.findIndex(x=>x.id===e.to_id);if(a>=0&&b>=0&&a!==b){const y=(j:number)=>(j-(n-1)/2)*gap;const dir=Math.sign(b-a);link([-.85,y(a)+dir*.17,0],[-.85,y(b)-dir*.17,0],accent,i)}});break;}
 case "data_flow_journey":{
   const n=(nodeList.length||3),positions:Vec[]=Array.from({length:n},(_,i)=>[(i-(n-1)/2)*1.52,i%2?.55:-.55,i%2?-.40:.25]);
   const edges=scene.edges||[];
   if(edges.length)edges.forEach((e,i)=>{const a=nodeList.findIndex(x=>x.id===e.from_id),b=nodeList.findIndex(x=>x.id===e.to_id);if(a>=0&&b>=0)link(positions[a],positions[b],accent,i);});
   positions.forEach((pos,i)=>{const c=col(supplied(i)?.color,i%2?secondary:accent);const label=supplied(i)?.label||"";if(/database|storage|sql|table/i.test(label))db(pos,c,.83);else if(/client|agent|processor/i.test(label))chip(pos,.61,c);else server(pos,c,.83);if(supplied(i))marker([pos[0],pos[1]-1.0,pos[2]],supplied(i).label,c);});break;}
 case "chaos_to_clarity":{
   const q=ease((p-.1)*1.65);
   for(let i=0;i<24;i++){const angle=i*2.399;const a:Vec=[Math.cos(angle)*(1.1+rand(i)*1.65),Math.sin(angle)*(1+rand(i+3)*1.25),rand(i+4)*2-1];const b:Vec=[(i%6-2.5)*.51,(Math.floor(i/6)-1.5)*.53,0];const pos=a.map((z,j)=>mix(z,b[j],q)) as Vec;const cube=box(.39,.38,.42,q>.65?accent:i%2?secondary:"#B378A3",pos);cube.rotation.set((1-q)*i*.77,(1-q)*i*.31+t*.045,(1-q)*i*.14);}
   ring(2.35,"#59F0B3",[0,0,-.4],[0,0,0]);break;}
 case "live_execution":{
   terminal([0,.30,-.35],1.25,[.025,-.14,0],accent,6);
   const q=ease(p*1.6),output=(scene.terminal_output||[]).join(" "),failed=/\b(fail(?:ed|ure)?|error|exception)\b/i.test(output),passed=/\b(pass(?:ed)?|success(?:ful)?)\b/i.test(output)&&!failed;
   for(let i=0;i<3;i++){const pos:Vec=[(i-1)*1.38,-1.27,.65];solid(new THREE.CylinderGeometry(.38,.38,.16,20),"#203B4B",pos,[Math.PI/2,0,0]);if(q>(i+1)*.22&&(passed||failed&&i===2))tick([pos[0],pos[1],pos[2]+.18],failed?"#FF637A":accent,passed).scale.setScalar(.58);else ring(.23,q>(i+1)*.22?accent:"#8198A8",[pos[0],pos[1],pos[2]+.18],[0,0,0]);}
   break;}
 case "ai_agent_universe":{
   chip([0,0,0],.88,accent,[.05,t*.22,0]);ring(2.43,secondary,[0,0,0],[Math.PI/2.6,.05,0]);ring(2.08,accent,[0,0,0],[.4,.25,.5]);
   const n=(nodeList.length||3);
   const positions:Vec[]=Array.from({length:n},(_,i)=>{const a=i*Math.PI*2/n+t*.30;return [Math.cos(a)*2.2,Math.sin(a)*1.48,Math.sin(a)*.68]});
   positions.forEach((pos,i)=>{const c=col(supplied(i)?.color,i%2?accent:secondary);const label=supplied(i)?.label||"";if(/database|storage|sql|table/i.test(label))db(pos,c,.55);else if(/agent|processor/i.test(label))chip(pos,.40,c);else server(pos,c,.53);if(supplied(i))marker([pos[0],pos[1]-.67,pos[2]],supplied(i).label,c)});
   // Only draw supplied actual graph edges; orbital rings communicate association, not authorization.
   (scene.edges||[]).forEach((e,i)=>{const a=nodeList.findIndex(x=>x.id===e.from_id),b=nodeList.findIndex(x=>x.id===e.to_id);if(a>=0&&b>=0)link(positions[a],positions[b],secondary,i)});break;}
 case "technical_showdown":{
   const a:Vec=[-1.55,.05,.1],b:Vec=[1.55,.05,.1];server(a,secondary,1.1,[0,-.15,0]);server(b,accent,1.1,[0,.15,0]);tick([-1.55,-1.25,.5],secondary,false).scale.setScalar(.72);tick([1.55,-1.25,.5],accent,true).scale.setScalar(.72);
   for(let i=0;i<6;i++){const q=((p*2+i*.17)%1);solid(new THREE.OctahedronGeometry(.09),secondary,[-1.55+Math.sin(i*3)*.82,1.0+q*.60,.3],[0,t,0],world,true)}
   ring(.77+ease(p)*.12,accent,[1.55,1.26,.10],[0,0,0]);break;}
 case "macro_discovery":{
   chip([0,.06,0],1.58,accent,[.18,-.22+Math.sin(t)*.10,.06]);ring(1.44,secondary,[0,.06,1.04],[0,0,0],world,.028);ring(1.17+Math.sin(t*2)*.025,accent,[0,.06,1.06],[0,0,0]);
   for(let i=0;i<5;i++){let y=-1.2+i*.6;line([-2.35,y,-.2],[-1.50,y,0],secondary,.6);line([1.50,y,0],[2.35,y,-.2],accent,.6)}
   break;}
 case "database_universe":{
   const n=(nodeList.length||2),positions:Vec[]=Array.from({length:n},(_,i)=>[(i%2===0?-1.45:1.45),n>2?(i<2?.76:-.80):.06,i<2?-.2:.55]);
   (scene.edges||[]).forEach((e,i)=>{const a=nodeList.findIndex(x=>x.id===e.from_id),b=nodeList.findIndex(x=>x.id===e.to_id);if(a>=0&&b>=0)link(positions[a],positions[b],accent,i)});
   positions.forEach((pos,i)=>{const c=col(supplied(i)?.color,i%2?secondary:accent);db(pos,c,n>2?.78:1.25);if(supplied(i))marker([pos[0],pos[1]-.73,pos[2]],supplied(i).label,c)});
   break;}
 case "performance_analytics":{
   const bars=(scene.chart_bars||[]).slice(0,4);const max=Math.max(1,...bars.map(b=>Math.max(0,b.value)));
   bars.forEach((b,i)=>{const c=col(b.color,i%2?secondary:accent);const h=Math.max(.07,3.3*Math.max(0,b.value)/max*ease(p*2.5-i*.15));const x=(i-(bars.length-1)/2)*1.35;box(.91,h,.97,c,[x,-1.66+h/2,0]);box(.93,.045,.99,"#D9FCFF",[x,-1.66+h,0],world,true);marker([x,-1.56+h,.30],String(b.value)+" "+b.unit,c);marker([x,-1.90,.58],b.label,c);});
   for(let i=0;i<4;i++)line([-2.8,-1.63+i*1.05,-.65],[2.8,-1.63+i*1.05,-.65],"#6A8DA3",.33);break;}
 case "developer_walkthrough":{
   terminal([-.36,.54,-.25],1.12,[.04,-.19,0],accent,5);box(3.9,.20,1.78,"#263D56",[0,-.83,.11]);box(2.43,.09,.97,"#091A2A",[0,-.66,.69]);
   for(let row=0;row<3;row++)for(let j=0;j<9;j++)box(.18,.035,.17,"#6F98B3",[-1.0+j*.24,-.60,.37+row*.22],world,true);
   server([1.85,.11,-.50],secondary,.65,[0,.15,0]);link([.95,.25,0],[1.65,.1,-.5],accent,0);
   break;}
 }
 world.updateMatrixWorld(true);
 return {world,camera,markers};
}
