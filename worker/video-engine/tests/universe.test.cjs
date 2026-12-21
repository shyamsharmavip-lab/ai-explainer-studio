const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const catalog=JSON.parse(fs.readFileSync("src/universe/catalog.json","utf8"));
const moduleReady=import("../src/universe/render.mjs");
test("18 distinct environments are deterministic and valid across formats",async()=>{
 const {renderUniverse}=await moduleReady;
 const config={motion:"dynamic",intensity:45};
 const classic=catalog.filter(x=>x.collection!=="colorful"&&x.collection!=="adventure"&&x.collection!=="office");
 const out=new Set(classic.map(s=>renderUniverse(s,{width:1080,height:1920,time:1,config})));
 assert.equal(out.size,18);
 for(const spec of classic)for(const [width,height] of [[1080,1920],[1920,1080],[1080,1080],[1080,1350]]){
   const opts={width,height,time:1,config};
   const a=renderUniverse(spec,opts);
   assert(a.startsWith('<svg xmlns='));
   assert(a.endsWith('</svg>'));
   assert(!/NaN|Infinity|undefined/.test(a),spec.id);
   assert(a.includes(`width="${width}" height="${height}"`));
   assert.equal(a,renderUniverse(spec,opts));
 }
});
test("Motion, intensity, particles, lighting, and off are real output options",async()=>{
 const {renderUniverse}=await moduleReady,spec=catalog.find(s=>s.id==="data-tunnel"),opts={time:1,config:{motion:"dynamic",intensity:45}};
 assert.notEqual(renderUniverse(spec,opts),renderUniverse(spec,{...opts,time:2}));
 assert.equal(renderUniverse(spec,{time:1,config:{motion:"static"}}),renderUniverse(spec,{time:2,config:{motion:"static"}}));
 for(const change of [{lighting:"neon"},{intensity:90},{particles:false},{lighting_effects:false},{camera:false}])assert.notEqual(renderUniverse(spec,opts),renderUniverse(spec,{...opts,config:{...opts.config,...change}}));
 assert.equal(renderUniverse(undefined),"");
});
test("transitions are frame-stable, cut is immediate, effects are selective",async()=>{
 const {transitionState}=await moduleReady;
 for(const fps of [30,60])for(const kind of ["portal","zoom","particles","morph","auto"]){
  const a=transitionState(kind,0,fps,true),b=transitionState(kind,Math.round(fps*.3),fps,true),c=transitionState(kind,fps,fps,true);
  assert.equal(a.blend,0);assert(b.blend>0&&b.blend<1);assert.equal(c.blend,1);
  if(kind==="portal")assert(b.ring>.99);
  if(kind==="particles")assert(b.particles>.99);
  if(kind==="zoom")assert(b.scale>1);
 }
 assert.equal(transitionState("cut",0,30,true).blend,1);
 assert.equal(transitionState("portal",0,30,false).blend,1);
});
