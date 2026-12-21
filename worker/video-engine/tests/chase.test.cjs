const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const {buildSync}=require("esbuild");
const bundle=buildSync({stdin:{contents:'export * from "./src/avatar/chase";export * from "./src/avatar/logic";export * from "./src/avatar/mentor";',resolveDir:process.cwd(),loader:"ts"},bundle:true,platform:"node",format:"cjs",write:false}).outputFiles[0].text;
const mod={exports:{}};new Function("module","exports","require",bundle)(mod,mod.exports,require);
const {chaseLayout,chaseGait,chaseMentorPose,palmScreen,chaseBug,capturePoint,adventurePresenceWindows,defaultAvatar,mentorPose}=mod.exports;
const cfg={...defaultAvatar,style:"immersive",walking:true,gestures:true,presence:100};
const scene={scene_template:"floating_code_studio",durationInFrames:90,adventure_phase:"fix"};
test("chase traverses the office and exact same rig palm anchors the catch in four ratios and both directions",()=>{
 for(const [w,h] of [[1080,1920],[1920,1080],[1080,1080],[1080,1350]])for(const d of [-1,1]){
  const a=chaseLayout(w,h,"hunt",0,d),b=chaseLayout(w,h,"hunt",1,d);
  assert((b.rect.left-a.rect.left)*d>0);
  for(const phase of ["hook","investigate","hunt","fix","resolve"])for(const p of [0,.4,capturePoint,.8,1]){
   const {rect}=chaseLayout(w,h,phase,p,d),gait=chaseGait(phase,p,Math.round(p*89),30,true);
   const pose=chaseMentorPose(scene,Math.round(p*89),30,1,cfg,d,phase,p);
   const palm=palmScreen(rect,pose,gait,d),bug=chaseBug(w,h,phase,p,p*3,d,palm,true);
   assert(palm.x>0&&palm.x<w&&palm.y>0&&palm.y<h);
   assert(rect.left>=0&&rect.top>=0&&rect.left+rect.width<=w&&rect.top+rect.height<=h);
   assert(gait.left.lift===0||gait.right.lift===0);
   assert.deepEqual(pose.mouth,mentorPose(scene,Math.round(p*89),30,1,cfg,d===1?"left":"right").mouth);
   if(phase==="resolve"||phase==="fix"&&p>=capturePoint){
    assert(bug.captured);assert(Math.abs(bug.x-palm.x)<1e-6);assert(Math.abs(bug.y+bug.size*.44-palm.y)<1e-6);
   }else assert(!bug.captured);
   assert(!chaseBug(w,h,phase,p,p*3,d,palm,false).captured);
  }
  assert.equal(chaseLayout(w,h,"hunt",1,d,false).rect.left,chaseLayout(w,h,"hunt",0,d,false).rect.left);
 }
});
test("action planner preserves exact presence and prioritizes catch and chase",()=>{
 const scenes=["hook","investigate","hunt","fix","resolve"].map(adventure_phase=>({...scene,adventure_phase,universe_style:"detective-bug-hunter",durationInFrames:100}));
 const windows=adventurePresenceWindows(scenes,{...cfg,presence:40},()=>true);
 assert.equal(windows.reduce((n,w)=>n+w.end-w.start,0),200);
 assert.deepEqual(windows.map(w=>w.sceneIndex),[2,3]);
});
test("real office and eight unique alpha bug assets, correct native layout, camera controls",async()=>{
 const {OFFICE_IDS,officeFrame}=await import("../src/universe/office.mjs");
 const catalog=JSON.parse(fs.readFileSync("src/universe/catalog.json"));
 for(const id of [...OFFICE_IDS,"detective-bug-hunter"]){
  const spec=catalog.find(s=>s.id===id);assert(spec);
  for(const [width,height] of [[720,1280],[1280,720]]){
   const a=officeFrame(spec,{width,height,time:1});
   const data=fs.readFileSync("public/"+a.asset);
   assert.equal(data.readUInt32BE(16),width);assert.equal(data.readUInt32BE(20),height);
   assert.equal(officeFrame(spec,{width,height,time:1,config:{camera:false}}).transform,officeFrame(spec,{width,height,time:3,config:{camera:false}}).transform);
  }
 }
 const bugs=Array.from({length:8},(_,i)=>fs.readFileSync("public/universe/bug3d/bug-0"+i+".png"));
 assert.equal(new Set(bugs.map(b=>require("crypto").createHash("sha256").update(b).digest("hex"))).size,8);
 for(const b of bugs)assert.equal(b[25],6);
});
