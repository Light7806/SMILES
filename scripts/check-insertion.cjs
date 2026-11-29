const {spawn}=require('node:child_process');
const {createInterface}=require('node:readline');
const {createInsertion}=require('../desktop/insertion.cjs');
const assert=require('node:assert/strict');
const helper=createInsertion();
const host=spawn('powershell.exe',['-NoProfile','-STA','-File','scripts/input-test-window.ps1'],{windowsHide:true,stdio:['ignore','pipe','pipe']});
const lines=createInterface({input:host.stdout});
const expected='SMILES H\u2082SO\u2084 + Ca(OH)\u2082';
const timeout=setTimeout(()=>finish(Error('Native input test timed out')),15000);
let done=false;
function finish(error){if(done)return;done=true;clearTimeout(timeout);helper.close();host.kill();if(error){console.error(error);process.exitCode=1;}else console.log('PASS real Windows text field received exact Unicode; no Enter or clipboard used');}
lines.on('line',async line=>{try{if(line==='READY'){await new Promise(r=>setTimeout(r,500));assert.equal(await helper.capture(),true);await helper.insert(expected);await assert.rejects(helper.insert('duplicate'),/No external/);}else{assert.equal(JSON.parse(line),expected);finish();}}catch(e){finish(e);}});
host.on('error',finish);
