const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const {buildSync}=require("esbuild");
const bundle=buildSync({stdin:{contents:'export * from "./src/avatar/logic";export * from "./src/avatar/immersive";export * from "./src/avatar/mentor";',resolveDir:process.cwd(),loader:"ts"},bundle:true,platform:"node",format:"cjs",external:["three"],write:false}).outputFiles[0].text;
const mod={exports:{}};new Function("module","exports","require",bundle)(mod,mod.exports,require);
const {WARDROBES,wardrobeFor,walkPose,interaction,immersiveMentorPose,immersiveLayout,cinematicFrame,cameraRect,avatarWindows,mentorPose,defaultAvatar}=mod.exports;
const scene={scene_template:"exploded_architecture",durationInFrames:120},win={start:5,end:115},cfg={...defaultAvatar,style:"immersive"};
test("all twelve colorful worlds have individual wardrobe selections and available leg artwork",()=>{
 const ids=["cloud-candy-city","tropical-tech-island","rainbow-data-factory","solar-circuit-desert","crystal-code-cavern","holographic-aquarium","neon-arcade-lab","pixel-adventure-world","startup-sky-garden","retro-computer-museum","origami-data-planet","space-carnival"];
 assert.equal(new Set(ids.map(id=>wardrobeFor(id).jacket)).size,12);
 for(const id of ids){assert(WARDROBES[id]);assert(fs.existsSync("public/avatar/immersive/"+wardrobeFor(id).trousers+".png"))}
 assert.deepEqual(wardrobeFor(ids[0],"signature"),wardrobeFor(ids[1],"signature"));
});
test("walking begins and settles with planted feet; during motion one foot is planted",()=>{
 for(const pos of ["left","right","hook","ending"]){
  const a=walkPose(5,30,win,pos),b=walkPose(114,30,win,pos);
  assert.notEqual(a.root,0);assert.equal(b.root,0);assert.equal(b.left.lift,0);assert.equal(b.right.lift,0);
  for(let f=5;f<115;f++){const g=walkPose(f,30,win,pos);assert(g.left.lift===0||g.right.lift===0);assert(g.left.lift>=0&&g.right.lift>=0)}
  const planted=Array.from({length:10},(_,i)=>{const g=walkPose(i+5,30,win,pos);return g.root+(pos==="right"?g.right.x:g.left.x)});
  assert(planted.every(n=>Math.abs(n-planted[0])<1e-7));
 }
 assert.equal(walkPose(5,30,win,"right",false).root,0);
});
test("gesture is directed at technical stage, vanishes at edges and obeys controls",()=>{
 const f=78;assert(interaction(scene,f,30,win,"left",true).amount>.8);assert.equal(interaction(scene,f,30,win,"right",false).amount,0);
 assert.equal(interaction(scene,5,30,win,"left",true).amount,0);
 const a=immersiveMentorPose(scene,f,30,1,cfg,"left",win),b=mentorPose(scene,f,30,1,cfg,"left");
 assert(a.rotations[7][2]<b.rotations[7][2]);assert.deepEqual(a.mouth,b.mouth);
 assert.deepEqual(immersiveMentorPose(scene,f,30,1,{...cfg,gestures:false},"left",win),mentorPose(scene,f,30,1,{...cfg,gestures:false},"left"));
});
test("camera eases in and out continuously, respects off, layouts stay in frame for all ratios",()=>{
 for(const [w,h] of [[1080,1920],[1920,1080],[1080,1080],[1080,1350]])for(const pos of ["left","right","hook","corner","ending"]){
  const l=immersiveLayout(w,h,pos);
  for(const f of [0,30,60,90,119]){
   const c=cinematicFrame(f,120,w,h,pos);
   if(f===0||f===119)assert(Math.abs(c.scale-1)<1e-9);
   for(const r of [l.avatar,l.stage]){const q=cameraRect(r,w,h,c);assert(q.left>=0&&q.top>=0&&q.left+q.width<=w&&q.top+q.height<=h)}
  }
  assert.deepEqual(cinematicFrame(60,120,w,h,pos,false),{scale:1,x:0,y:0});
 }
});
test("immersive mode preserves exact presence budget and old defaults",()=>{
 assert.equal(defaultAvatar.style,"rigged");
 const windows=avatarWindows(Array(4).fill(scene),{...cfg,presence:65});
 assert.equal(windows.reduce((s,w)=>s+w.end-w.start,0),312);
});

test("adventure outfits, phase-directed gestures and mouth rig remain compatible",()=>{
 const ids=["tech-detective","bug-hunter","detective-bug-hunter"];
 assert.equal(new Set(ids.map(id=>wardrobeFor(id).jacket)).size,3);
 for(const id of ids)assert(fs.existsSync("public/avatar/immersive/"+wardrobeFor(id).trousers+".png"));
 const source={...scene,phase:"EXPLAIN",adventure_phase:"investigate"};
 assert.equal(interaction(source,78,30,win,"left",true).kind,"inspect");
 assert.equal(interaction({...source,adventure_phase:"hunt"},78,30,win,"left",true).kind,"track");
 assert.equal(interaction({...source,adventure_phase:"fix"},78,30,win,"left",true).kind,"contain");
 assert.equal(interaction({...source,adventure_phase:"resolve"},78,30,win,"left",true).kind,"celebrate");
 assert.deepEqual(immersiveMentorPose(source,78,30,1,cfg,"left",win).mouth,mentorPose(source,78,30,1,cfg,"left").mouth);
 assert.deepEqual(immersiveMentorPose(source,78,30,1,{...cfg,gestures:false},"left",win),mentorPose(source,78,30,1,{...cfg,gestures:false},"left"));
});
