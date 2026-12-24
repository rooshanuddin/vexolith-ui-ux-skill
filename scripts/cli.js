#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {spawnSync}=require('node:child_process');
const {
  AGENTS,INSTALL_VERSION,MARKER,readJsonConfig,writeJsonConfig,
  makeServerEntry,addServerEntry,removeServerEntry,installTree,writeMarker,isManaged
}=require('./installer-core');
const ROOT=path.resolve(__dirname,'..');
const HOME=os.homedir();
const RUNTIME=path.join(HOME,'.vexolith','runtime');
const NODE=process.execPath;
const say=value=>process.stdout.write(String(value)+'\n');
function run(cmd,args,extra={}){
 if(process.platform==='win32'){
  const quote=value=>'"'+String(value).replace(/"/g,'""')+'"';
  const commandLine=[cmd,...args].map(quote).join(' ');
  return spawnSync(process.env.ComSpec||'cmd.exe',['/d','/s','/c',commandLine],{encoding:'utf8',windowsHide:true,...extra});
 }
 return spawnSync(cmd,args,{encoding:'utf8',windowsHide:true,...extra});
}
const hasBinary=cmd=>spawnSync(process.platform==='win32'?'where':'which',[cmd],{encoding:'utf8',windowsHide:true}).status===0;
function configExists(agent){return agent.mcp.kind==='json' && fs.existsSync(path.join(HOME,agent.mcp.file));}
function parseArgs(argv){
 const args=[...argv]; const command=args[0]&&!args[0].startsWith('-')?args.shift():'setup';
 const o={command,scope:'global',all:false,agents:[],mcp:true,deps:true,browser:false,dryRun:false,force:false,projectRoot:process.cwd()};
 for(let i=0;i<args.length;i++){
  const a=args[i];
  if(a==='--all')o.all=true;
  else if(a==='--auto')o.auto=true;
  else if(a==='--agent'){const v=args[++i];if(!v)throw Error('--agent requires comma-separated IDs');o.agents.push(...v.split(',').map(x=>x.trim()).filter(Boolean));}
  else if(a.startsWith('--agent='))o.agents.push(...a.slice(8).split(',').map(x=>x.trim()).filter(Boolean));
  else if(a==='--scope'){o.scope=args[++i];if(!['global','project'].includes(o.scope))throw Error('--scope must be global or project');}
  else if(a==='--no-mcp')o.mcp=false;
  else if(a==='--no-deps')o.deps=false;
  else if(a==='--with-browser')o.browser=true;
  else if(a==='--dry-run')o.dryRun=true;
  else if(a==='--force')o.force=true;
  else if(a==='--project'){const v=args[++i];if(!v)throw Error('--project needs a directory');o.projectRoot=path.resolve(v);}
  else if(a==='--help'||a==='-h')o.help=true;
  else throw Error('Unknown option: '+a);
 }
 return o;
}
function detectAgents(o){
 if(o.all)return AGENTS.map(a=>a.id);
 if(o.agents.length){const unknown=o.agents.filter(id=>!AGENTS.some(a=>a.id===id));if(unknown.length)throw Error('Unsupported agent ID: '+unknown.join(', '));return [...new Set(o.agents)];}
 return AGENTS.filter(a=>a.binaries.some(hasBinary)||configExists(a)||(a.presencePaths||[]).some(p=>fs.existsSync(path.join(HOME,p)))).map(a=>a.id);
}
function marker(kind,target){return {managedBy:'vexolith-installer',schemaVersion:1,version:INSTALL_VERSION,kind,source:ROOT,target,installedAt:new Date().toISOString()};}
function copySkill(target,o){
 if(o.dryRun){say('[dry-run] Skill + complete knowledge -> '+target);return;}
 fs.mkdirSync(target,{recursive:true});
 fs.copyFileSync(path.join(ROOT,'SKILL.md'),path.join(target,'SKILL.md'));
 fs.cpSync(path.join(ROOT,'knowledge'),path.join(target,'knowledge'),{recursive:true,force:true});
 writeMarker(target,marker('skill',target));say('Skill installed: '+target);
}
function ensureRuntime(o){
 if(o.dryRun){say('[dry-run] MCP runtime -> '+RUNTIME);return;}
 if(fs.existsSync(RUNTIME)&&!isManaged(RUNTIME)&&!o.force)throw Error('Runtime folder exists without a Vexolith marker: '+RUNTIME+'. Inspect it or use --force.');
 fs.mkdirSync(path.dirname(RUNTIME),{recursive:true});installTree(ROOT,RUNTIME);writeMarker(RUNTIME,marker('runtime',RUNTIME));
 if(o.deps){say('Installing shared MCP dependencies...');const r=run('npm',['ci','--prefix',path.join(RUNTIME,'mcp-server'),'--omit=dev','--no-audit','--no-fund'],{stdio:'inherit'});if(r.status!==0)throw Error('npm ci failed. Install Node.js 20+ and npm, then rerun setup.');}
 if(o.browser){say('Installing optional Playwright browser dependencies...');let r=run('npm',['ci','--prefix',path.join(RUNTIME,'reference-engine'),'--no-audit','--no-fund'],{stdio:'inherit'});if(r.status!==0)throw Error('reference-engine npm ci failed');r=run('npx',['--yes','playwright','install','chromium'],{cwd:path.join(RUNTIME,'reference-engine'),stdio:'inherit'});if(r.status!==0)throw Error('Playwright Chromium install failed');}
 say('Shared MCP runtime ready: '+RUNTIME);
}
function fillArgs(adapter,server){return adapter.add.map(v=>v==='{{node}}'?NODE:v==='{{server}}'?server:v);}
function getConfigFile(agent,o){
 if(o.scope==='global')return path.join(HOME,agent.mcp.file);
 if(agent.id==='opencode')return path.join(o.projectRoot,'opencode.json');
 if(agent.id==='cursor')return path.join(o.projectRoot,'.cursor','mcp.json');
 if(agent.id==='qwen-code')return path.join(o.projectRoot,'.qwen','settings.json');
 if(agent.id==='antigravity')return path.join(o.projectRoot,'.agents','mcp_config.json');
 return null;
}
function getEntry(c,shape){return shape==='opencode'?c.mcp?.servers?.vexolith:shape==='vscode'?c.servers?.vexolith:c.mcpServers?.vexolith;}
function entryUsesRuntime(entry,server,shape){
 if(!entry)return false;const values=[];
 if(typeof entry.command==='string')values.push(entry.command);
 if(Array.isArray(entry.command))values.push(...entry.command);
 if(Array.isArray(entry.args))values.push(...entry.args);
 return values.some(v=>typeof v==='string'&&path.resolve(v)===path.resolve(server));
}
function configureCli(agent,server,o){
 if(!hasBinary(agent.mcp.command)){say('Manual MCP step for '+agent.name+': '+agent.mcp.docs);return false;}
 const args=fillArgs(agent.mcp,server);if(o.dryRun){say('[dry-run] '+agent.mcp.command+' '+args.join(' '));return true;}
 const r=run(agent.mcp.command,args,{stdio:'inherit'});if(r.status!==0){say('Could not configure '+agent.name+' automatically; see '+agent.mcp.docs);return false;}say('MCP configured through '+agent.mcp.command);return true;
}
function configureJson(agent,server,o){
 const file=getConfigFile(agent,o);if(!file){say('MCP config for '+agent.name+' needs its documented setup route: '+agent.mcp.docs);return false;}
 if(o.dryRun){say('[dry-run] MCP config -> '+file);return true;}
 const config=readJsonConfig(file);const shape=agent.mcp.shape;const current=getEntry(config,shape);
 if(current&&!entryUsesRuntime(current,server,shape))throw Error(agent.name+' already has an unrelated MCP entry named vexolith; left untouched: '+file);
 addServerEntry(config,shape,makeServerEntry(server,NODE,agent.mcp.cline===true));writeJsonConfig(file,config);say('MCP configured: '+file);return true;
}
function setup(o){
 if(o.scope==='project'&&!fs.existsSync(o.projectRoot))throw Error('Project directory not found: '+o.projectRoot);
 const ids=detectAgents(o);say('Vexolith universal setup '+INSTALL_VERSION);say('Scope: '+o.scope);say('Agents: '+(ids.length?ids.join(', '):'none detected; generic fallback'));
 copySkill(o.scope==='project'?path.join(o.projectRoot,'.agents','skills','vexolith'):path.join(HOME,'.agents','skills','vexolith'),o);
 if(o.scope==='global')for(const id of ids){const a=AGENTS.find(x=>x.id===id);for(const p of a.skillPaths)copySkill(path.join(HOME,p),o);}
 else for(const id of ids){const a=AGENTS.find(x=>x.id===id);for(const p of a.skillPaths)copySkill(path.join(o.projectRoot,p),o);}
 if(o.mcp){
  ensureRuntime(o);const server=path.join(RUNTIME,'mcp-server','index.js');let count=0;
  for(const id of ids){const a=AGENTS.find(x=>x.id===id);const ok=a.mcp.kind==='cli'?configureCli(a,server,o):configureJson(a,server,o);if(ok)count++;}
  if(!ids.length)say('MCP runtime is installed but unattached. Add this STDIO server in your host: '+NODE+' '+server);
  say('MCP adapters configured: '+count+'/'+ids.length);
 }
 if(o.dryRun)say('Dry run complete; nothing was written.');
 else{writeMarker(path.join(HOME,'.vexolith'),marker('home',path.join(HOME,'.vexolith')));say('Setup complete. Run vexolith doctor.');}
}
function removeManaged(target,o){if(!isManaged(target))return;if(o.dryRun){say('[dry-run] remove '+target);return;}fs.rmSync(target,{recursive:true,force:true});say('Removed '+target);}
function uninstall(o){
 const ids=o.all?AGENTS.map(a=>a.id):o.agents.length?o.agents:AGENTS.filter(a=>a.binaries.some(hasBinary)||configExists(a)).map(a=>a.id);
 say('Removing only Vexolith-marked files and matching MCP entries.');
 removeManaged(o.scope==='project'?path.join(o.projectRoot,'.agents','skills','vexolith'):path.join(HOME,'.agents','skills','vexolith'),o);
 if(o.scope==='global')for(const id of ids){const a=AGENTS.find(x=>x.id===id);for(const p of a.skillPaths)removeManaged(path.join(HOME,p),o);}
 for(const id of ids){const a=AGENTS.find(x=>x.id===id);if(a.mcp.kind==='json'){const file=getConfigFile(a,o);if(file&&fs.existsSync(file)){const c=readJsonConfig(file);const shape=a.mcp.shape;const entry=getEntry(c,shape);const server=path.join(RUNTIME,'mcp-server','index.js');if(entry&&entryUsesRuntime(entry,server,shape)){removeServerEntry(c,shape);if(!o.dryRun)writeJsonConfig(file,c);say('Removed MCP entry: '+file);}else if(entry)say('Kept unrelated MCP entry: '+file);}}else if(hasBinary(a.mcp.command))say('CLI MCP removal is explicit; run '+a.mcp.command+' '+a.mcp.remove.join(' '));}
 removeManaged(RUNTIME,o);if(!o.dryRun)removeManaged(path.join(HOME,'.vexolith'),o);say('Uninstall complete; unmarked settings were preserved.');
}
function doctor(o){
 const skill=o.scope==='project'?path.join(o.projectRoot,'.agents','skills','vexolith'):path.join(HOME,'.agents','skills','vexolith');
 const checks=[
  ['Agent Skill',fs.existsSync(path.join(skill,'SKILL.md'))],
  ['Business Visual DNA knowledge',fs.existsSync(path.join(skill,'knowledge','business-visual-dna','system.md'))],
  ['Shared MCP runtime',fs.existsSync(path.join(RUNTIME,'mcp-server','index.js'))],
  ['MCP SDK dependency',fs.existsSync(path.join(RUNTIME,'mcp-server','node_modules','@modelcontextprotocol','sdk'))],
  ['Runtime ownership marker',isManaged(RUNTIME)]
 ];
 for(const [label,ok] of checks)say((ok?'PASS ':'FAIL ')+label);
 let handshake=false;
 if(checks.every(item=>item[1])){
  const server=path.join(RUNTIME,'mcp-server','index.js');
  const probe=run(NODE,[path.join(ROOT,'scripts','mcp-healthcheck.js'),server],{cwd:o.scope==='project'?o.projectRoot:process.cwd()});
  handshake=probe.status===0;
  if(probe.stdout)say(String(probe.stdout).trim());
  if(probe.stderr)say(String(probe.stderr).trim());
  say((handshake?'PASS ':'FAIL ')+'MCP initialize + tools/list handshake');
 }else say('SKIP MCP handshake until the runtime and dependencies are installed.');
 checks.push(['MCP handshake',handshake]);
 const count=checks.filter(item=>item[1]).length;
 say('Doctor: '+count+'/'+checks.length+' checks passed.');
 if(count!==checks.length)process.exitCode=1;
}
function listAgents(){
 say('Supported native adapters:');
 for(const a of AGENTS)say('- '+a.id+' — '+a.name+(a.skillPaths.length?' (skill + MCP)':' (MCP adapter)'));
 say('Fallback: ~/.agents/skills/vexolith for Agent Skills-compatible hosts.');
 say('Any MCP-compatible host can connect to ~/.vexolith/runtime/mcp-server/index.js.');
 say('ChatGPT web requires a hosted remote MCP endpoint; this local installer does not create one.');
}
function help(){say('Vexolith universal installer\n\n  vexolith setup [--auto | --all | --agent id,id] [--scope global|project]\n  vexolith doctor\n  vexolith update [options]\n  vexolith uninstall [--agent id]\n  vexolith list\n\n  --with-browser  Install optional Playwright and Chromium\n  --no-mcp        Install the skill only\n  --no-deps       Copy runtime without npm install\n  --dry-run       Preview changes\n  --force         Replace an unmarked runtime directory');}
function main(){
 let o;try{o=parseArgs(process.argv.slice(2));}catch(e){process.stderr.write('ERROR: '+e.message+'\n');process.exitCode=1;return;}
 if(o.help||o.command==='help')return help();
 try{if(o.command==='setup'||o.command==='update')setup(o);else if(o.command==='doctor')doctor(o);else if(o.command==='uninstall')uninstall(o);else if(o.command==='list')listAgents();else throw Error('Unknown command: '+o.command);}
 catch(e){process.stderr.write('ERROR: '+e.message+'\n');process.exitCode=1;}
}
if(require.main===module)main();
module.exports={parseArgs,detectAgents,setup,doctor,uninstall,listAgents};
