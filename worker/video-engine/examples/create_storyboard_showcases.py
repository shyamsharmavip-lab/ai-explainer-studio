"""Create deterministic credential-free visual fixtures covering every 2.1 storyboard."""
import json
from pathlib import Path
base=Path(__file__).parent
catalog={x['id']:x for x in json.loads((base.parent/'src/storyboard-catalog.json').read_text())}
def scene(id,title,sub="",focus="",**fields):
    spec=catalog[id]
    return dict(id=id,phase="DEMO",scene_template=id,headline_top=title,headline_accent=sub,visual_focus=focus,accent_color=spec["accent"],secondary_color=spec["secondary"],camera=spec["camera"],durationInFrames=75,audioFile="",sfx_cue="reveal",**fields)
def nodes(*names):
    colors=["#62E1FF","#FFAE68","#AC91FF","#60E6B0"]
    return [dict(id=str(i),label=n,sublabel="",icon="",color=colors[i]) for i,n in enumerate(names)]
def edges(*pairs):return [dict(from_id=str(a),to_id=str(b),label="") for a,b in pairs]
groups=[
("01-technical-hooks",[
scene("bug_explosion","A critical bug?","Find the root cause.","Diagnose before changing code."),
scene("floating_code_studio","Fix the query.","Use a single collection.",code_lines=["Set<Id> ids = accountIds;","List<Account> rows = [","  SELECT Id FROM Account","  WHERE Id IN :ids ];"]),
scene("exploded_architecture","Think in layers.","Separate concerns.","Each layer has a responsibility.",nodes=nodes("Database","Service","Client"),edges=edges((0,1),(1,2))),
scene("data_flow_journey","Follow the request.","Client → MCP → API","Authorized data flows back.",nodes=nodes("AI client","MCP server","API"),edges=edges((0,1),(1,2),(2,1)))]),
("02-agentic-workflows",[
scene("chaos_to_clarity","From chaos to clarity.","Organize the workflow.",compare_bad_title="Scattered",compare_bad_stat="Repeated steps",compare_good_title="Structured",compare_good_stat="Reusable flow"),
scene("live_execution","Run the tests.","Inspect the output.",terminal_output=["Example: 3 checks passed"],is_simulated_output=True,code_lines=["npm test","// Review the results"]),
scene("ai_agent_universe","AI + tools.","Connect with permission.","Tools are not automatic access.",nodes=nodes("Repository","Database","API"),edges=edges((0,1),(1,2))),
scene("technical_showdown","Compare the patterns.","Choose bulk processing.",compare_bad_title="Inside loop",compare_bad_stat="N queries",compare_good_title="Outside loop",compare_good_stat="1 query")]),
("03-developer-insights",[
scene("macro_discovery","One line matters.","Focus on the condition.","The WHERE clause controls the result.",code_lines=["WHERE Id IN :ids"]),
scene("database_universe","Connect related data.","Account → Contact","Relationship drives the query.",nodes=nodes("Account","Contact"),edges=edges((0,1))),
scene("performance_analytics","100 records.","Compare query counts.","Illustrative example.",chart_bars=[dict(label="Loop",value=100,unit="queries",color="#FC657C"),dict(label="Bulk",value=1,unit="query",color="#60E4AA")],is_illustrative_data=True),
scene("developer_walkthrough","Build, test, review.","A safe coding workflow.","Verify before approving changes.",nodes=nodes("Inspect","Test","Review"))])]
for name,ss in groups:
    plan=dict(engine="cinematic-3d",storyboard_version="2.1",render_backend="software",demo=True,brand_cloud_text="CloudAndCode60",aspect_ratio="9:16",width=1080,height=1920,fps=30,video_speed=1,enable_bgm=True,enable_sfx=True,sound_assets=True,scenes=ss)
    (base/f"storyboard-{name}.json").write_text(json.dumps({"plan":plan},indent=2),encoding="utf-8")
