#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {spawnSync}=require('node:child_process');
const {
  AGENTS,INSTALL_VERSION,MARKER,assertSafePathWithin,readJsonConfig,writeJsonConfig,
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
  return spawnSync(process.env.ComSpec||'cmd.exe',['/d','/s','/c','"'+commandLine+'"'],{encoding:'utf8',...extra,windowsHide:true,windowsVerbatimArguments:true});
 }
 return spawnSync(cmd,args,{encoding:'utf8',windowsHide:true,...extra});
}
const hasBinary=cmd=>spawnSync(process.platform==='win32'?'where':'which',[cmd],{encoding:'utf8',windowsHide:true}).status===0;
function configExists(agent){const file=getConfigFile(agent,{scope:'global'});return !!file&&fs.existsSync(file);}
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
function agentSkillTargets(agent,o){
 if(o.scope==='project'){
  return (agent.projectSkillPaths||agent.skillPaths||[]).map(relative=>path.join(o.projectRoot,relative));
 }
 if(agent.id==='vscode-copilot'){
  return [path.join(process.env.COPILOT_HOME||path.join(HOME,'.copilot'),'skills','vexolith')];
 }
 if(agent.id==='cline'){
  return [path.join(process.env.CLINE_DIR||path.join(HOME,'.cline'),'skills','vexolith')];
 }
 return (agent.skillPaths||[]).map(relative=>path.join(HOME,relative));
}
function detectAgents(o){
 if(o.all)return AGENTS.map(a=>a.id);
 if(o.agents.length){const unknown=o.agents.filter(id=>!AGENTS.some(a=>a.id===id));if(unknown.length)throw Error('Unsupported agent ID: '+unknown.join(', '));return [...new Set(o.agents)];}
 return AGENTS.filter(a=>a.binaries.some(hasBinary)||configExists(a)||(a.presencePaths||[]).some(p=>fs.existsSync(path.join(HOME,p)))||(a.presenceFiles||[]).some(p=>fs.existsSync(path.join(HOME,p)))||agentSkillTargets(a,{scope:'global'}).some(target=>fs.existsSync(target))).map(a=>a.id);
}
function installPath(target,o,options={}){
 const absolute=path.resolve(target);
 if(o.scope==='project')return assertSafePathWithin(o.projectRoot,absolute,options);
 const candidates=[
  HOME,
  process.env.COPILOT_HOME,
  process.env.CLINE_DIR,
  process.env.CLINE_DATA_DIR
 ].filter(Boolean).map(value=>path.resolve(value));
 let root=candidates.find(candidate=>{const relative=path.relative(candidate,absolute);return relative!==''&&relative!=='..'&&!relative.startsWith('..'+path.sep)&&!path.isAbsolute(relative);});
 if(!root){
  // A custom CLINE_MCP_SETTINGS_PATH is an explicit user-selected config destination.
  root=path.dirname(absolute);
 }
 if(!fs.existsSync(root))fs.mkdirSync(root,{recursive:true});
 return assertSafePathWithin(root,absolute,options);
}
function projectSafeFile(file,o,createParents=false){
 if(o.scope!=='project')return file;
 return assertSafePathWithin(o.projectRoot,file,{createParents,leafType:'file'});
}
function normalizeProjectRoot(o){
 if(o.scope==='project'){
  if(!fs.existsSync(o.projectRoot))throw Error('Project directory not found: '+o.projectRoot);
  const real=fs.realpathSync(o.projectRoot);
  if(!fs.statSync(real).isDirectory())throw Error('Project path is not a directory: '+o.projectRoot);
  o.projectRoot=real;
 }
}
function assertNoSymlinkEntries(root,options={}){
 if(!fs.existsSync(root))return;
 const ignored=new Set(options.ignoreDirectoryNames||[]);
 const stack=[root];
 while(stack.length){
  const current=stack.pop();
  const stat=fs.lstatSync(current);
  if(stat.isSymbolicLink())throw Error('Installer refuses to copy through a symlink in an existing managed tree: '+current);
  if(stat.isDirectory()){
   for(const entry of fs.readdirSync(current,{withFileTypes:true})){
    const child=path.join(current,entry.name);
    if(ignored.has(entry.name)){
     const childStat=fs.lstatSync(child);
     if(childStat.isSymbolicLink()||!childStat.isDirectory())throw Error('Installer refuses an unsafe ignored directory: '+child);
     continue;
    }
    stack.push(child);
   }
  }
 }
}
function marker(kind,target){return {managedBy:'vexolith-installer',schemaVersion:1,version:INSTALL_VERSION,kind,source:ROOT,target,installedAt:new Date().toISOString()};}
function backupFile(file){
 const dir=path.join(HOME,'.vexolith','backups');
 installPath(dir,{scope:'global'},{createParents:true,createLeafDirectory:true,leafType:'directory'});
 const backup=path.join(dir,path.basename(file)+'.'+Date.now()+'.'+require('node:crypto').randomUUID()+'.bak');
 fs.copyFileSync(file,backup);
 say('Configuration backup preserved at: '+backup);
 return backup;
}
function backupExisting(target){
 const dir=path.join(HOME,'.vexolith','backups');
 installPath(dir,{scope:'global'},{createParents:true,createLeafDirectory:true,leafType:'directory'});
 const backup=path.join(dir,path.basename(target)+'.'+Date.now()+'.'+require('node:crypto').randomUUID()+'.bak');
 fs.cpSync(target,backup,{recursive:true,errorOnExist:true});
 fs.rmSync(target,{recursive:true,force:true});
 say('Existing path preserved at: '+backup);return backup;
}
function copySkill(target,o){
 if(o.dryRun){say('[dry-run] Skill + complete knowledge -> '+target);return;}
 installPath(target,o,{createParents:true,leafType:'directory'});
 if(fs.existsSync(target)){assertNoSymlinkEntries(target);}
 installPath(path.join(target,'SKILL.md'),o,{leafType:'file'});
 installPath(path.join(target,'knowledge'),o,{leafType:'directory'});
 installPath(path.join(target,MARKER),o,{leafType:'file'});
 if(fs.existsSync(target)&&!isManaged(target,'skill')){
  if(!o.force)throw Error('Skill folder exists without a Vexolith ownership marker: '+target+'. Inspect it or use --force to preserve it as a backup before replacing.');
  backupExisting(target);
 }
 fs.mkdirSync(target,{recursive:true});
 fs.copyFileSync(path.join(ROOT,'SKILL.md'),path.join(target,'SKILL.md'));
 fs.cpSync(path.join(ROOT,'knowledge'),path.join(target,'knowledge'),{recursive:true,force:true});
 writeMarker(target,marker('skill',target));say('Skill installed: '+target);
}
function ensureRuntime(o){
 if(o.dryRun){say('[dry-run] MCP runtime -> '+RUNTIME);return;}
 installPath(RUNTIME,{scope:'global'},{createParents:true,leafType:'directory'});
 if(fs.existsSync(RUNTIME))assertNoSymlinkEntries(RUNTIME,{ignoreDirectoryNames:['node_modules']});
 if(fs.existsSync(RUNTIME)&&!isManaged(RUNTIME,'runtime')){
  if(!o.force)throw Error('Runtime folder exists without a Vexolith marker: '+RUNTIME+'. Inspect it or use --force to preserve it as a backup before replacing.');
  backupExisting(RUNTIME);
 }
 fs.mkdirSync(path.dirname(RUNTIME),{recursive:true});installTree(ROOT,RUNTIME);writeMarker(RUNTIME,marker('runtime',RUNTIME));
 if(o.deps){say('Installing shared MCP dependencies...');const r=run('npm',['ci','--prefix',path.join(RUNTIME,'mcp-server'),'--omit=dev','--no-audit','--no-fund'],{stdio:'inherit'});if(r.status!==0)throw Error('npm ci failed. Install Node.js 20+ and npm, then rerun setup.');}
 if(o.browser){say('Installing optional Playwright browser dependencies...');let r=run('npm',['ci','--prefix',path.join(RUNTIME,'reference-engine'),'--no-audit','--no-fund'],{stdio:'inherit'});if(r.status!==0)throw Error('reference-engine npm ci failed');r=run('npx',['--yes','playwright','install','chromium'],{cwd:path.join(RUNTIME,'reference-engine'),stdio:'inherit'});if(r.status!==0)throw Error('Playwright Chromium install failed');}
 say('Shared MCP runtime ready: '+RUNTIME);
}
function fillArgs(adapter,server){return adapter.add.map(v=>v==='{{node}}'?NODE:v==='{{server}}'?server:v);}
function getConfigFile(agent,o){
 if(agent.id==='vscode-copilot'){
  if(o.scope==='project')return path.join(o.projectRoot,'.mcp.json');
  return path.join(process.env.COPILOT_HOME||path.join(HOME,'.copilot'),'mcp-config.json');
 }
 if(agent.id==='cline'){
  if(o.scope==='project')return null;
  return process.env.CLINE_MCP_SETTINGS_PATH||path.join(process.env.CLINE_DATA_DIR||path.join(process.env.CLINE_DIR||path.join(HOME,'.cline'),'data'),'settings','cline_mcp_settings.json');
 }
 if(o.scope==='global')return agent.mcp.file?path.join(HOME,agent.mcp.file):null;
 if(agent.id==='opencode')return path.join(o.projectRoot,'opencode.json');
 if(agent.id==='cursor')return path.join(o.projectRoot,'.cursor','mcp.json');
 if(agent.id==='qwen-code')return path.join(o.projectRoot,'.qwen','settings.json');
 if(agent.id==='antigravity')return path.join(o.projectRoot,'.agents','mcp_config.json');
 return null;
}
function installerStateFile(o){
 const root=o.scope==='project'?o.projectRoot:HOME;
 return path.join(root,'.vexolith','installer-state.json');
}
function readInstallerState(o){
 const file=installerStateFile(o);
 projectSafeFile(file,o,false);
 if(!fs.existsSync(file))return {schemaVersion:1,managedBy:'vexolith-installer',scope:o.scope,mcpEntries:[]};
 let state;
 try{state=JSON.parse(fs.readFileSync(file,'utf8'));}
 catch(error){throw new Error('Installer state is corrupt at '+file+': '+error.message+'. No MCP entries were removed.');}
 if(!state||state.schemaVersion!==1||state.managedBy!=='vexolith-installer'||state.scope!==o.scope||!Array.isArray(state.mcpEntries)){
  throw new Error('Installer state has an unsupported schema at '+file+'. No MCP entries were removed.');
 }
 for(const item of state.mcpEntries){
  const agent=item&&AGENTS.find(candidate=>candidate.id===item.agentId);
  const expectedFile=agent&&(o.scope==='project'&&agent.id==='codex'?null:getConfigFile(agent,o));
  const expectedServer=path.join(RUNTIME,'mcp-server','index.js');
  if(!item||!agent||agent.mcp.kind!=='json'||!expectedFile||
     typeof item.file!=='string'||path.resolve(item.file)!==path.resolve(expectedFile)||
     typeof item.server!=='string'||path.resolve(item.server)!==path.resolve(expectedServer)||
     item.shape!==agent.mcp.shape||item.scope!==o.scope){
   throw new Error('Installer state contains an invalid or out-of-scope MCP ownership record at '+file+'. No MCP entries were removed.');
  }
 }
 return state;
}
function writeInstallerState(o,state){
 const file=installerStateFile(o);
 projectSafeFile(file,o,true);
 fs.mkdirSync(path.dirname(file),{recursive:true});
 state.updatedAt=new Date().toISOString();
 const temporary=file+'.'+process.pid+'.'+require('node:crypto').randomUUID()+'.tmp';
 try{
  fs.writeFileSync(temporary,JSON.stringify(state,null,2)+'\n','utf8');
  fs.renameSync(temporary,file);
 }catch(error){
  try{fs.rmSync(temporary,{force:true});}catch{}
  throw error;
 }
}
function removeEmptyInstallerState(o){
 const file=installerStateFile(o);
 projectSafeFile(file,o,false);
 if(!fs.existsSync(file))return;
 fs.rmSync(file,{force:true});
 try{fs.rmdirSync(path.dirname(file));}catch{}
}
function installerEntryKey(item){
 return [item.agentId,path.resolve(item.file),item.shape,path.resolve(item.server)].join('|');
}
function managedAgentIds(o,state=readInstallerState(o)){
 const recorded=new Set(state.mcpEntries.map(item=>item.agentId));
 return AGENTS.filter(agent=>{
  if(recorded.has(agent.id))return true;
  if(agentSkillTargets(agent,o).some(target=>isManaged(target,'skill')))return true;
  if(o.scope==='project'&&agent.id==='codex'){
   const file=codexProjectConfig(o.projectRoot);
   if(fs.existsSync(file)&&fs.readFileSync(file,'utf8').includes('# BEGIN VEXOLITH MANAGED MCP'))return true;
  }
  return false;
 }).map(agent=>agent.id);
}
function getEntry(c,shape){return shape==='opencode'?c.mcp?.servers?.vexolith:shape==='vscode'?c.servers?.vexolith:c.mcpServers?.vexolith;}
function entryUsesRuntime(entry,server,shape){
 if(!entry)return false;const values=[];
 if(typeof entry.command==='string')values.push(entry.command);
 if(Array.isArray(entry.command))values.push(...entry.command);
 if(Array.isArray(entry.args))values.push(...entry.args);
 return values.some(v=>typeof v==='string'&&path.resolve(v)===path.resolve(server));
}
function codexProjectConfig(projectRoot){return path.join(projectRoot,'.codex','config.toml');}
function addCodexProjectEntry(file,server,o){
 projectSafeFile(file,o,false);
 const current=fs.existsSync(file)?fs.readFileSync(file,'utf8'):'';
 if(/^\s*\[mcp_servers\.(?:"vexolith"|vexolith)\]\s*$/m.test(current)||current.includes('# BEGIN VEXOLITH MANAGED MCP')){
  if(current.includes(server)&&current.includes('# BEGIN VEXOLITH MANAGED MCP')){say('Codex project MCP already configured: '+file);return true;}
  throw Error('Codex project config already defines mcp_servers.vexolith; left untouched: '+file);
 }
 if(o.dryRun){say('[dry-run] Codex project MCP TOML -> '+file);return true;}
 projectSafeFile(file,o,true);
 if(fs.existsSync(file))backupFile(file);
 const block=[
  '',
  '# BEGIN VEXOLITH MANAGED MCP',
  '[mcp_servers.vexolith]',
  'command = '+JSON.stringify(NODE),
  'args = ['+JSON.stringify(server)+']',
  '# END VEXOLITH MANAGED MCP',
  ''
 ].join('\n');
 fs.writeFileSync(file,current+block,'utf8');
 say('Codex project MCP configured: '+file);return true;
}
function removeCodexProjectEntry(file,o){
 projectSafeFile(file,o,false);
 if(!fs.existsSync(file))return;
 const current=fs.readFileSync(file,'utf8');
 const block=/# BEGIN VEXOLITH MANAGED MCP\r?\n[\s\S]*?# END VEXOLITH MANAGED MCP(?:\r?\n)?/g;
 if(!block.test(current)){say('Kept Codex project config without a Vexolith ownership block: '+file);return;}
 if(!o.dryRun)fs.writeFileSync(file,current.replace(block,'').trimEnd()+'\n','utf8');
 say('Removed Codex project MCP block: '+file);
}
function configureCli(agent,server,o){
 if(o.scope==='project'&&agent.id==='codex')return addCodexProjectEntry(codexProjectConfig(o.projectRoot),server,o);
 if(!hasBinary(agent.mcp.command)){say('Manual MCP step for '+agent.name+': '+agent.mcp.docs);return false;}
 const listArgs=['mcp','list'];
 const cwd=o.scope==='project'?o.projectRoot:process.cwd();
 if(o.dryRun){
  say('[dry-run] inspect '+agent.mcp.command+' '+listArgs.join(' '));
  const args=fillArgs(agent.mcp,server);
  if(o.scope==='project'){const i=args.indexOf('user');if(i>=0)args[i]='project';}
  say('[dry-run] '+agent.mcp.command+' '+args.join(' '));
  return true;
 }
 const existing=o.preflightCliInventories&&o.preflightCliInventories[agent.id]
  ?o.preflightCliInventories[agent.id]
  :run(agent.mcp.command,listArgs,{encoding:'utf8',cwd});
 if(existing.status!==0){
  say('Could not safely inspect existing '+agent.name+' MCP servers; no changes made. Add the server manually after checking '+agent.mcp.docs);
  return false;
 }
 const inventory=String(existing.stdout||'')+'\n'+String(existing.stderr||'');
 if(/\bvexolith\b/i.test(inventory)){
  const normalizedInventory=inventory.replace(/\\/g,'/').toLowerCase();
  const normalizedServer=server.replace(/\\/g,'/').toLowerCase();
  if(normalizedInventory.includes(normalizedServer)){say(agent.name+' already points vexolith to this runtime.');return true;}
  throw Error(agent.name+' already has an MCP server named vexolith. Its target could not be verified; it was left untouched.');
 }
 const args=fillArgs(agent.mcp,server);
 if(o.scope==='project'){const i=args.indexOf('user');if(i>=0)args[i]='project';}
 const result=run(agent.mcp.command,args,{stdio:'inherit',cwd});
 if(result.status!==0){say('Could not configure '+agent.name+' automatically; see '+agent.mcp.docs);return false;}
 say('MCP configured through '+agent.mcp.command);return true;
}
function configureJson(agent,server,o){
 const file=getConfigFile(agent,o);if(!file){say('MCP config for '+agent.name+' needs its documented setup route: '+agent.mcp.docs);return false;}
 if(o.scope==='project')projectSafeFile(file,o,false);
 if(o.dryRun){say('[dry-run] MCP config -> '+file);return true;}
 const config=readJsonConfig(file);const shape=agent.mcp.shape;const current=getEntry(config,shape);
 if(current){
  if(!entryUsesRuntime(current,server,shape))throw Error(agent.name+' already has an unrelated MCP entry named vexolith; left untouched: '+file);
  say('MCP already points to the Vexolith runtime; existing entry was preserved: '+file);
  return true;
 }
 const state=readInstallerState(o);
 const record={agentId:agent.id,file:path.resolve(file),shape,server:path.resolve(server),scope:o.scope,createdAt:new Date().toISOString()};
 state.mcpEntries=state.mcpEntries.filter(item=>installerEntryKey(item)!==installerEntryKey(record));
 state.mcpEntries.push(record);
 // Persist ownership before editing the host file. A crash can leave a harmless
 // state record without an entry, but cannot leave a new entry without ownership.
 writeInstallerState(o,state);
 try{
  addServerEntry(config,shape,makeServerEntry(server,NODE,agent.mcp.cline===true));
  writeJsonConfig(file,config,{safeRoot:o.scope==='project'?o.projectRoot:undefined});
  say('MCP configured: '+file);
  return true;
 }catch(error){
  const rollback=readInstallerState(o);
  rollback.mcpEntries=rollback.mcpEntries.filter(item=>installerEntryKey(item)!==installerEntryKey(record));
  if(rollback.mcpEntries.length)writeInstallerState(o,rollback);
  else removeEmptyInstallerState(o);
  throw error;
 }
}
function preflightSetup(o){
 o.preflightCliInventories={};
 const genericSkill=o.scope==='project'?path.join(o.projectRoot,'.agents','skills','vexolith'):path.join(HOME,'.agents','skills','vexolith');
 const ids=detectAgents(o);
 const skillTargets=[genericSkill,...ids.flatMap(id=>agentSkillTargets(AGENTS.find(item=>item.id===id),o))];
 for(const target of [...new Set(skillTargets)]){
  installPath(target,o,{leafType:'directory'});
  if(fs.existsSync(target)){
   assertNoSymlinkEntries(target);
   if(!isManaged(target,'skill')&&!o.force)throw Error('Skill folder exists without a Vexolith ownership marker: '+target+'. Inspect it or use --force to preserve it as a backup before replacing.');
  }
 }
 for(const id of ids){
  const agent=AGENTS.find(item=>item.id===id);
  if(agent.mcp.kind==='json'){
   const file=getConfigFile(agent,o);
   if(file){
    if(o.scope==='project')projectSafeFile(file,o,false);
    if(fs.existsSync(file)){
     const config=readJsonConfig(file);
     const current=getEntry(config,agent.mcp.shape);
     const expectedServer=path.join(RUNTIME,'mcp-server','index.js');
     if(current&&!entryUsesRuntime(current,expectedServer,agent.mcp.shape))throw Error(agent.name+' already has an unrelated MCP entry named vexolith; left untouched: '+file);
    }
   }
  } else if(agent.id==='codex'&&o.scope==='project'){
   const file=codexProjectConfig(o.projectRoot);
   projectSafeFile(file,o,false);
   if(fs.existsSync(file)){
    const current=fs.readFileSync(file,'utf8');
    const hasSection=/^\\s*\\[mcp_servers\\.(?:\"vexolith\"|vexolith)\\]\\s*$/m.test(current);
    const hasMarker=current.includes('# BEGIN VEXOLITH MANAGED MCP')&&current.includes('# END VEXOLITH MANAGED MCP');
    const expectedServer=path.join(RUNTIME,'mcp-server','index.js');
    if((hasSection||current.includes('# BEGIN VEXOLITH MANAGED MCP'))&&(!hasMarker||!current.includes(JSON.stringify(expectedServer)))){
     throw Error('Codex project config already defines mcp_servers.vexolith; left untouched: '+file);
    }
   }
  } else if(agent.mcp.kind==='cli'&&hasBinary(agent.mcp.command)){
   const cwd=o.scope==='project'?o.projectRoot:process.cwd();
   const result=run(agent.mcp.command,['mcp','list'],{encoding:'utf8',cwd});
   o.preflightCliInventories[agent.id]=result;
   if(result.status===0){
    const inventory=(String(result.stdout||'')+'\\n'+String(result.stderr||'')).replace(/\\\\/g,'/').toLowerCase();
    if(/\\bvexolith\\b/i.test(inventory)&&!inventory.includes(path.join(RUNTIME,'mcp-server','index.js').replace(/\\\\/g,'/').toLowerCase()))throw Error(agent.name+' already has an MCP server named vexolith with a different target; it was left untouched.');
   }
  }
 }
 if(o.mcp){
  installPath(RUNTIME,{scope:'global'},{leafType:'directory'});
  if(fs.existsSync(RUNTIME)&&!isManaged(RUNTIME,'runtime')&&!o.force)throw Error('Runtime folder exists without a Vexolith marker: '+RUNTIME+'. Inspect it or use --force to preserve it as a backup before replacing.');
 }
}
function setup(o){
 normalizeProjectRoot(o);
 preflightSetup(o);
 const ids=detectAgents(o);say('Vexolith universal setup '+INSTALL_VERSION);say('Scope: '+o.scope);say('Agents: '+(ids.length?ids.join(', '):'none detected; generic fallback'));
 copySkill(o.scope==='project'?path.join(o.projectRoot,'.agents','skills','vexolith'):path.join(HOME,'.agents','skills','vexolith'),o);
 for(const id of ids){const a=AGENTS.find(x=>x.id===id);for(const target of agentSkillTargets(a,o))copySkill(target,o);}
 if(o.mcp){
  ensureRuntime(o);const server=path.join(RUNTIME,'mcp-server','index.js');let count=0;
  for(const id of ids){const a=AGENTS.find(x=>x.id===id);const ok=a.mcp.kind==='cli'?configureCli(a,server,o):configureJson(a,server,o);if(ok)count++;}
  if(!ids.length)say('MCP runtime is installed but unattached. Add this STDIO server in your host: '+NODE+' '+server);
  say('MCP adapters configured: '+count+'/'+ids.length);
 }
 if(o.dryRun)say('Dry run complete; nothing was written.');
 else say('Setup complete. Run vexolith doctor.');
}
function removeManaged(target,o,kind){installPath(target,o,{leafType:'directory'});if(!isManaged(target,kind))return;if(o.dryRun){say('[dry-run] remove '+target);return;}fs.rmSync(target,{recursive:true,force:true});say('Removed '+target);}
function uninstall(o){
 normalizeProjectRoot(o);
 const state=readInstallerState(o);
 const ids=o.agents.length
  ? [...new Set(detectAgents(o))]
  : [...new Set([...detectAgents(o),...managedAgentIds(o,state)])];
 const selected=new Set(ids);
 let retainRuntime=false;
 say('Removing only installer-owned MCP entries and Vexolith-marked files.');
 removeManaged(o.scope==='project'?path.join(o.projectRoot,'.agents','skills','vexolith'):path.join(HOME,'.agents','skills','vexolith'),o,'skill');
 for(const id of ids){
  const agent=AGENTS.find(item=>item.id===id);
  if(agent)for(const target of agentSkillTargets(agent,o))removeManaged(target,o,'skill');
 }

 const remainingRecords=[];
 for(const record of state.mcpEntries){
  if(!selected.has(record.agentId)){
   remainingRecords.push(record);
   continue;
  }
  if(!fs.existsSync(record.file))continue;
  const config=readJsonConfig(record.file);
  const entry=getEntry(config,record.shape);
  if(entry&&entryUsesRuntime(entry,record.server,record.shape)){
   removeServerEntry(config,record.shape);
   if(!o.dryRun)writeJsonConfig(record.file,config);
   say('Removed installer-created MCP entry: '+record.file);
  }else if(entry){
   say('Preserved MCP entry changed after Vexolith setup: '+record.file);
  }
 }

 for(const id of ids){
  const agent=AGENTS.find(item=>item.id===id);
  if(!agent)continue;
  if(o.scope==='project'&&agent.id==='codex'){
   removeCodexProjectEntry(codexProjectConfig(o.projectRoot),o);
   continue;
  }
  if(agent.mcp.kind==='json'){
   const hasRecord=state.mcpEntries.some(record=>record.agentId===agent.id);
   if(!hasRecord){
    const file=getConfigFile(agent,o);
    if(file&&fs.existsSync(file)){
     const config=readJsonConfig(file);
     const entry=getEntry(config,agent.mcp.shape);
     const runtimeServer=path.join(RUNTIME,'mcp-server','index.js');
     if(entry&&entryUsesRuntime(entry,runtimeServer,agent.mcp.shape)){
      if(o.scope==='global')retainRuntime=true;
      say('Preserved a matching MCP entry that was not created by this installer: '+file);
     }else if(entry){
      say('Kept unrelated MCP entry: '+file);
     }
    }
   }
  }else if(agent.mcp.kind==='cli'){
   const args=o.scope==='project'&&(agent.id==='claude-code'||agent.id==='gemini-cli')
    ?[...agent.mcp.remove,'--scope','project']
    :agent.mcp.remove;
   const attached=hostAttached(agent,o,path.join(RUNTIME,'mcp-server','index.js'));
   if((attached===true||attached===null)&&o.scope==='global')retainRuntime=true;
   if(attached===true)say('Verified CLI-managed MCP entry remains attached and was not removed automatically. Verify the target, run: '+agent.mcp.command+' '+args.join(' ')+', then rerun uninstall to remove the shared runtime.');
   else if(attached===null)say('Could not verify the CLI-managed MCP entry because the provider CLI is missing or its MCP list command failed. To avoid breaking a possible existing connection, the shared runtime is retained. Inspect the host and run: '+agent.mcp.command+' '+args.join(' ')+', then rerun uninstall.');
  }
 }

 if(!o.dryRun){
  state.mcpEntries=remainingRecords;
  if(remainingRecords.length)writeInstallerState(o,state);
  else removeEmptyInstallerState(o);
 }
 // A partial global uninstall must not remove a shared runtime used by another
 // host that was not selected for removal.
 if(o.scope==='global'&&o.agents.length>0)retainRuntime=true;
 if(o.scope==='global'&&remainingRecords.length>0)retainRuntime=true;

 if(o.scope==='global'&&!retainRuntime){
  removeManaged(RUNTIME,o,'runtime');
  if(!o.dryRun){
   const homeMarker=path.join(HOME,'.vexolith',MARKER);
   if(fs.existsSync(homeMarker))fs.rmSync(homeMarker,{force:true});
   try{fs.rmdirSync(path.join(HOME,'.vexolith'));}catch{}
  }
 }else if(o.scope==='global'&&retainRuntime){
  say('Shared runtime retained at '+RUNTIME+' because another installer-owned or pre-existing MCP connection may still reference it.');
 }else say('Shared user-level runtime was retained; project uninstall does not remove global Vexolith files.');
 say('Uninstall complete; unmarked settings and pre-existing matching entries were preserved.');
}
function hostAttached(agent,o,server){
 if(!agent)return false;
 if(agent.id==='codex'&&o.scope==='project'){
  const file=codexProjectConfig(o.projectRoot);
  if(!fs.existsSync(file))return false;
  const content=fs.readFileSync(file,'utf8');
  return content.includes('# BEGIN VEXOLITH MANAGED MCP')&&content.includes(JSON.stringify(server));
 }
 if(agent.mcp.kind==='json'){
  const file=getConfigFile(agent,o);
  if(!file||!fs.existsSync(file))return false;
  try{
   const config=readJsonConfig(file);
   const entry=getEntry(config,agent.mcp.shape);
   return !!entry&&entryUsesRuntime(entry,server,agent.mcp.shape);
  }catch{return false;}
 }
 if(agent.mcp.kind==='cli'){
  if(!hasBinary(agent.mcp.command))return null;
  const args=['mcp','list'];
  const cwd=o.scope==='project'?o.projectRoot:process.cwd();
  const result=run(agent.mcp.command,args,{encoding:'utf8',cwd});
  if(result.status!==0)return null;
  const output=(String(result.stdout||'')+'\n'+String(result.stderr||'')).replace(/\\/g,'/').toLowerCase();
  return output.includes('vexolith')&&output.includes(server.replace(/\\/g,'/').toLowerCase());
 }
 return false;
}
function doctor(o){
 normalizeProjectRoot(o);
 const skill=o.scope==='project'?path.join(o.projectRoot,'.agents','skills','vexolith'):path.join(HOME,'.agents','skills','vexolith');
 const checks=[
  ['Agent Skill',fs.existsSync(path.join(skill,'SKILL.md'))],
  ['Business Visual DNA knowledge',fs.existsSync(path.join(skill,'knowledge','business-visual-dna','system.md'))]
 ];
 if(o.mcp!==false){
  checks.push(
   ['Shared MCP runtime',fs.existsSync(path.join(RUNTIME,'mcp-server','index.js'))],
   ['MCP SDK dependency',fs.existsSync(path.join(RUNTIME,'mcp-server','node_modules','@modelcontextprotocol','sdk'))],
   ['Runtime ownership marker',isManaged(RUNTIME,'runtime')]
  );
  for(const [label,ok] of checks)say((ok?'PASS ':'FAIL ')+label);
  let handshake=false;
  if(checks.slice(0,5).every(item=>item[1])){
   const server=path.join(RUNTIME,'mcp-server','index.js');
   const probe=run(NODE,[path.join(ROOT,'scripts','mcp-healthcheck.js'),server],{cwd:o.scope==='project'?o.projectRoot:process.cwd()});
   handshake=probe.status===0;
   if(probe.stdout)say(String(probe.stdout).trim());
   if(probe.stderr)say(String(probe.stderr).trim());
   say((handshake?'PASS ':'FAIL ')+'MCP server protocol handshake + tools/list');
  }else say('SKIP MCP handshake until the runtime and dependencies are installed.');
  checks.push(['MCP server handshake',handshake]);
  const ids=detectAgents(o);
  if(!ids.length){
   say('FAIL No supported host detected. The shared skill/runtime are installed, but no agent is attached or verifiable.');
   checks.push(['At least one supported host detected', false]);
  }
  for(const id of ids){
   const agent=AGENTS.find(item=>item.id===id);
   const attached=hostAttached(agent,o,path.join(RUNTIME,'mcp-server','index.js'));
   checks.push(['Host MCP attached: '+agent.name,attached]);
   if(!attached)say('MANUAL/FAIL '+agent.name+' is not verified as attached to the Vexolith runtime.');
  }
 }else{
  for(const [label,ok] of checks)say((ok?'PASS ':'FAIL ')+label);
  say('MCP checks skipped because --no-mcp was specified.');
 }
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
function help(){say('Vexolith universal installer\n\n  vexolith setup [--auto | --all | --agent id,id] [--scope global|project]\n  vexolith doctor\n  vexolith update [options]\n  vexolith uninstall [--agent id]\n  vexolith list\n\n  --with-browser  Install optional Playwright and Chromium\n  --no-mcp        Install the skill only\n  --no-deps       Copy runtime without npm install\n  --dry-run       Preview changes\n  --force         Preserve unmarked paths in ~/.vexolith/backups before replacement');}
function main(){
 let o;try{o=parseArgs(process.argv.slice(2));}catch(e){process.stderr.write('ERROR: '+e.message+'\n');process.exitCode=1;return;}
 if(o.help||o.command==='help')return help();
 try{if(o.command==='setup'||o.command==='update')setup(o);else if(o.command==='doctor')doctor(o);else if(o.command==='uninstall')uninstall(o);else if(o.command==='list')listAgents();else throw Error('Unknown command: '+o.command);}
 catch(e){process.stderr.write('ERROR: '+e.message+'\n');process.exitCode=1;}
}
if(require.main===module)main();
module.exports={parseArgs,detectAgents,setup,doctor,uninstall,listAgents,preflightSetup,installPath};
