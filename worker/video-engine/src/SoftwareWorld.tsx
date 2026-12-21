import React,{useMemo} from "react";
import * as THREE from "three";
import {SVGRenderer} from "three/addons/renderers/SVGRenderer.js";
import type {Scene} from "./CloudWalkthroughTemplate";
type V=[number,number,number];
const color=(v:string|undefined,d:string)=>v&&/^#[a-f\d]{6}$/i.test(v)?v:d;
export const SoftwareWorld:React.FC<{scene:Scene;time:number;progress:number;width:number;height:number;accent:string;secondary:string}> = ({scene,time:t,progress:p,width,height,accent,secondary})=>{
 const markup=useMemo(()=>{
   const world=new THREE.Scene(),camera=new THREE.PerspectiveCamera(43,width/height,.1,100);
   const r=8.0+(scene.camera==="dolly"?1.4*(1-p):0),a=scene.camera==="static"?0:scene.camera==="track"?.32*Math.sin(p*Math.PI):.24*Math.sin(t*.9);
   camera.position.set(Math.sin(a)*r,2.7,Math.cos(a)*r);camera.lookAt(0,0,0);
   const fill=new THREE.AmbientLight(0xffffff,.65);world.add(fill);
   const key=new THREE.DirectionalLight(0xcceaff,1.1);key.position.set(3,5,5);world.add(key);
   const side=new THREE.DirectionalLight(0xff9966,.55);side.position.set(-3,1,2);world.add(side);
   const material=(c:string)=>new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.1,flatShading:true});
   const solid=(g:THREE.BufferGeometry,c:string,pos:V,rot:V=[0,0,0],parent:THREE.Object3D=world)=>{
       const m=new THREE.Mesh(g,material(c));m.position.set(...pos);m.rotation.set(...rot);parent.add(m);return m;
   };
   const line=(a:V,b:V,c:string,opacity=1)=>{const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a),new THREE.Vector3(...b)]);world.add(new THREE.Line(g,new THREE.LineBasicMaterial({color:c,transparent:true,opacity})));};
   for(let i=-9;i<=9;i++) {line([i,-1.8,-9],[i,-1.8,9],"#29465b",.40);line([-9,-1.8,i],[9,-1.8,i],"#29465b",.40)}
   const node=(pos:V,c:string,db=false)=>{const g=new THREE.Group();g.position.set(...pos);g.rotation.y=.18*Math.sin(t);world.add(g);
      solid(db?new THREE.CylinderGeometry(.63,.63,1.0,12):new THREE.BoxGeometry(1.26,1.03,.78),"#27435e",[0,0,0],[0,0,0],g);
      solid(new THREE.BoxGeometry(1.08,.78,.045),c,[0,0,.405],[0,0,0],g);
      for(let j=0;j<3;j++)solid(new THREE.BoxGeometry(.16,.09,.7),c,[-.35+j*.35,-.58,0],[0,0,0],g);
   };
   const connector=(a:V,b:V,c:string,i:number)=>{
      const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),d=bv.clone().sub(av);
      if(d.length()<.001)return;
      const shaft=solid(new THREE.CylinderGeometry(.025,.025,d.length(),5),c,av.clone().lerp(bv,.5).toArray() as V);
      shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
      solid(new THREE.OctahedronGeometry(.13),c,av.clone().lerp(bv,(t*.65+i*.21)%1).toArray() as V);
   };
   const mode=scene.scene_template, nodes=(scene.nodes||[]).slice(0,4), bars=(scene.chart_bars||[]).slice(0,5);
   if(["connected_arch","er_diagram","test_pipeline","cinematic_flow","orbital"].includes(mode)&&nodes.length){
      const poses:V[]=nodes.map((_,i)=>[(i-(nodes.length-1)/2)*1.65,.15+Math.sin(i*1.7)*.5,i%2?.3:-.3]);
      (scene.edges||[]).forEach((e,i)=>{let a=nodes.findIndex(n=>n.id===e.from_id),b=nodes.findIndex(n=>n.id===e.to_id);if(a>=0&&b>=0&&a!==b)connector(poses[a],poses[b],accent,i)});
      nodes.forEach((n,i)=>node(poses[i],color(n.color,accent),/database|storage/i.test(n.label)));
   }else if(mode==="bar_chart"&&bars.length){
      const max=Math.max(1,...bars.map(b=>b.value));bars.forEach((b,i)=>{const h=Math.max(.07,2.8*Math.max(0,b.value)/max*Math.min(p*3,1));solid(new THREE.BoxGeometry(.83,h,.85),color(b.color,accent),[(i-(bars.length-1)/2)*1.15,-1.65+h/2,0]);});
   }else if(mode==="floating_code"||mode==="code_diff"){
      const g=new THREE.Group();g.rotation.y=.12*Math.sin(t);world.add(g);
      for(let i=2;i>=0;i--){const x=(i-1)*.36,y=(i-1)*.32,z=-i*.56;
        solid(new THREE.BoxGeometry(4.35,2.35,.13),"#203c5b",[x,y,z],[0,0,0],g);
        solid(new THREE.BoxGeometry(4.1,2.11,.03),"#102039",[x,y,z+.08],[0,0,0],g);
        for(let j=0;j<6;j++)solid(new THREE.BoxGeometry(1.4+(j%3)*.46,.075,.04),j===2&&mode==="code_diff"?"#5df0a9":j%2?secondary:accent,[x-.7+(j%2)*.2,y+.7-j*.26,z+.11],[0,0,0],g);
      }
   }else if(mode==="dynamic_compare"){connector([-1.65,0,0],[1.65,0,0],accent,1);node([-1.65,0,0],"#FF526B");node([1.65,0,0],"#52EBA5");}
   else{
      const g=new THREE.Group();g.rotation.y=t*.45;world.add(g);
      solid(new THREE.IcosahedronGeometry(1.18,1),accent,[0,0,0],[t*.14,0,.3],g);
      for(let i=0;i<3;i++)solid(new THREE.TorusGeometry(1.7+i*.32,.023,4,48),i%2?secondary:accent,[0,0,0],[Math.PI/2+i*.38,.2,i*.52],g);
      for(let i=0;i<8;i++){const a=i*Math.PI/4+t*.55,r=mode==="exploded_view"?1.8+p*.65:2.0;solid(new THREE.BoxGeometry(.25,.25,.25),secondary,[Math.cos(a)*r,Math.sin(a*2)*.45,Math.sin(a)*r],[a,0,a],g);}
   }
   const renderer=new SVGRenderer();renderer.setSize(width,height);renderer.setQuality("low");renderer.render(world,camera);
   renderer.domElement.style.backgroundColor="transparent";
   // No user-provided text is interpolated into SVG; only validated colors/geometry.
   return renderer.domElement.outerHTML;
 },[scene,t,p,width,height,accent,secondary]);
 return <div style={{width,height}} dangerouslySetInnerHTML={{__html:markup}}/>;
};
