const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
for(const file of ['mcp-demo.json','code-demo.json']){
 test(file+' has valid native scenes and graph edges',()=>{
  const {plan}=JSON.parse(fs.readFileSync('examples/'+file,'utf8'));
  assert.equal(plan.width/plan.height,9/16);
  assert.equal(plan.engine,'cinematic-3d');
  assert(plan.scenes.length>=2);
  for(const scene of plan.scenes){
   assert(scene.durationInFrames>0);
   assert(scene.headline_top.length>0);
   const ids=new Set((scene.nodes||[]).map(n=>n.id));
   for(const e of scene.edges||[]){assert(ids.has(e.from_id));assert(ids.has(e.to_id))}
  }
 });
}
