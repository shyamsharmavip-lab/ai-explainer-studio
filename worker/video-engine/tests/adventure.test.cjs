const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const catalog=JSON.parse(fs.readFileSync("src/universe/catalog.json","utf8"));
const adventure=import("../src/universe/adventure.mjs");
const render=import("../src/universe/render.mjs");
test("three adventure presets and all five story phases render actual props across all aspect ratios",async()=>{
 const {isAdventure,ADVENTURE_PHASES}=await adventure,{renderUniverse}=await render;
 assert.equal(catalog.filter(isAdventure).length,4);
 const specs=catalog.filter(s=>isAdventure(s)&&s.id!=="detective-bug-hunter");
 assert.equal(specs.length,3);
 for(const s of specs)for(const phase of ADVENTURE_PHASES)for(const [width,height] of [[1080,1920],[1920,1080],[1080,1080],[1080,1350]]){
   const opts={width,height,time:1.5,progress:.8,adventurePhase:phase,config:{motion:"dynamic",intensity:75}};
   const svg=renderUniverse(s,opts);
   assert(svg.startsWith("<svg"));
   assert(svg.includes('data-adventure-phase="'+phase+'"'));
   assert(svg.includes('width="'+width+'" height="'+height+'"'));
   assert(svg.includes('data-prop="evidence-station"'));
   assert(!/NaN|undefined|Infinity/.test(svg));
   assert.equal(svg,renderUniverse(s,opts));
   if(phase==="investigate")assert(svg.includes('data-prop="magnifier"'));
   if(phase==="fix")assert(svg.includes('data-prop="containment-field"'));
   if(phase==="resolve")assert(!svg.includes('data-prop="digital-bug"'));
   else assert(svg.includes('data-prop="digital-bug"'));
 }
 assert.equal(new Set(specs.map(s=>renderUniverse(s))).size,3);
});
test("motion and intensity controls, safe phase fallback and progressive containment",async()=>{
 const {adventureState,renderAdventure}=await adventure,spec=catalog.find(s=>s.id==="detective-bug-hunter");
 const opts={adventurePhase:"fix",progress:.1,time:1};
 assert.notEqual(renderAdventure(spec,opts),renderAdventure(spec,{...opts,time:2}));
 assert.equal(renderAdventure(spec,{...opts,config:{motion:"static"}}),renderAdventure(spec,{...opts,time:3,progress:1,config:{motion:"static"}}));
 assert(adventureState(spec,{...opts,progress:.8}).capture>adventureState(spec,opts).capture);
 assert.equal(adventureState(spec,{...opts,config:{camera:false}}).drift,0);
 assert.equal(adventureState(spec,{...opts,config:{particles:false}}).particles,false);
 assert.equal(adventureState(spec,{...opts,config:{intensity:0}}).particles,false);
 assert.equal(adventureState(spec,{...opts,config:{lighting_effects:false}}).light,0);
 assert.notEqual(renderAdventure(spec,{...opts,config:{lighting:"neon"}}),renderAdventure(spec,{...opts,config:{lighting:"minimal"}}));
 assert(!renderAdventure(spec,{...opts,adventurePhase:'"><script>alert(1)</script>'}).includes("<script>"));
 assert.equal(renderAdventure({id:"x",collection:"adventure"}),"");
});
test("sample contains all five phases and a real immersive configuration",()=>{
 const {plan}=JSON.parse(fs.readFileSync("examples/detective-bug-hunter-demo.json","utf8"));
 assert.equal(plan.universe.style,"detective-bug-hunter");
 assert.deepEqual(plan.scenes.map(s=>s.adventure_phase),["hook","investigate","hunt","fix","resolve"]);
 assert.equal(plan.avatar.style,"immersive");
 assert.equal(plan.aspect_ratio,"9:16");
});
