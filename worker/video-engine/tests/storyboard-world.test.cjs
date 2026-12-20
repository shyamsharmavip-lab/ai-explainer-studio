const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const {transformSync}=require("esbuild");
const THREE=require("three");
// Compile the actual scene factory for credential-free geometry tests.
const compiled=transformSync(fs.readFileSync("src/StoryboardWorld.ts","utf8"),{loader:"ts",format:"cjs",target:"node20"}).code;
const mod={exports:{}};new Function("module","exports","require",compiled)(mod,mod.exports,require);
const {buildStoryboardWorld,disposeShot}=mod.exports;
const catalog=JSON.parse(fs.readFileSync("src/storyboard-catalog.json","utf8"));
const scenes=fs.readdirSync("examples").filter(x=>/^storyboard-.*\.json$/.test(x)).flatMap(x=>JSON.parse(fs.readFileSync("examples/"+x)).plan.scenes);
function signature(shot){const arr=[];shot.world.traverse(o=>{if(o instanceof THREE.Mesh){arr.push(o.geometry.type+"|"+o.position.toArray().map(x=>x.toFixed(3)).join(","))}});return arr;}
for(const spec of catalog){
 test(spec.name+" builds actual animated 3D meshes and finite camera",()=>{
    const s=scenes.find(x=>x.scene_template===spec.id);assert(s);
    const a=buildStoryboardWorld(s,.4,.15,1080,1000,spec.accent,spec.secondary);
    const b=buildStoryboardWorld(s,2,.8,1080,1000,spec.accent,spec.secondary);
    const sigA=signature(a),sigB=signature(b);
    assert(sigA.length>1);assert(sigA.every(x=>!x.includes("NaN")));
    assert(b.camera.position.toArray().every(Number.isFinite));
    assert(sigA.join("|")!==sigB.join("|")||a.camera.position.distanceTo(b.camera.position)>.001);
    a.markers.forEach(m=>assert(m.position.every(Number.isFinite)));
    disposeShot(a);disposeShot(b);
 });
}
test("all twelve have unique geometry signatures",()=>{
 const sigs=scenes.map(s=>{const a=buildStoryboardWorld(s,1,.5,1080,1000,s.accent_color,s.secondary_color);const result=signature(a).join("|");disposeShot(a);return result});
 assert.equal(new Set(sigs).size,12);
});
