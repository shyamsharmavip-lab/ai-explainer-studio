const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const catalog=JSON.parse(fs.readFileSync("src/universe/catalog.json","utf8"));
const ready=import("../src/universe/colorful.mjs");
test("12 unique colorful asset-backed worlds, 18 unchanged classic styles",async()=>{
 const {isColorful,colorfulFrame}=await ready;
 const specs=catalog.filter(isColorful);
 assert.equal(specs.length,12);
 assert.equal(catalog.filter(x=>!isColorful(x)&&x.collection!=="adventure"&&x.collection!=="office").length,18);
 assert.equal(new Set(specs.map(s=>s.asset)).size,12);
 for(const s of specs){
   const data=fs.readFileSync("public/"+s.asset);
   assert.equal(data.toString("ascii",0,4),"RIFF");assert.equal(data.toString("ascii",8,12),"WEBP");
   for(const [width,height] of [[1080,1920],[1920,1080],[1080,1080],[1080,1350]]){
     const a=colorfulFrame(s,{width,height,time:4,config:{motion:"dynamic",intensity:45}});
     assert.equal(a.asset,s.asset);
     assert.equal(a,a);assert.deepEqual(a,colorfulFrame(s,{width,height,time:4,config:{motion:"dynamic",intensity:45}}));
     assert(!/NaN|Infinity|undefined/.test(JSON.stringify(a)));
     assert(a.scrim.includes("transparent"));
   }
 }
 assert.equal(colorfulFrame(catalog.find(x=>x.id==="glassmorphism")),undefined);
 assert(!isColorful({...specs[0],asset:"../../malicious.webp"}));
});
test("Frame-driven movement, toggles and palette settings produce actual output changes",async()=>{
 const {colorfulFrame}=await ready,s=catalog.find(x=>x.id==="neon-arcade-lab");
 const frame=(time,config)=>colorfulFrame(s,{time,config});
 assert.notEqual(frame(1,{motion:"dynamic"}).transform,frame(3,{motion:"dynamic"}).transform);
 assert.deepEqual(frame(1,{motion:"static"}),frame(3,{motion:"static"}));
 assert.equal(frame(1,{camera:false}).transform,frame(3,{camera:false}).transform);
 assert.equal(frame(1,{particles:false}).particles.length,0);
 assert.equal(frame(1,{intensity:0}).particles.length,0);
 assert.notEqual(frame(1,{lighting:"neon"}).filter,frame(1,{lighting:"minimal"}).filter);
 assert.equal(frame(1,{lighting_effects:false}).atmosphere,"none");
 assert.deepEqual(frame(1,{motion:"subtle"}),frame(1,{motion:"subtle"}));
});
