const {spawn}=require('node:child_process');
const {createInterface}=require('node:readline');
const {createInsertion}=require('../desktop/insertion.cjs');
const assert=require('node:assert/strict');
const helper=createInsertion();const hosts=[];
function host(){return new Promise((resolve,reject)=>{const child=spawn('powershell.exe',['-NoProfile','-STA','-File','scripts/input-test-window.ps1'],{windowsHide:true,stdio:['ignore','pipe','pipe']});hosts.push(child);child.on('error',reject);createInterface({input:child.stdout}).on('line',line=>{if(line==='READY')resolve();else reject(Error('Unexpected insertion into test field'));});});}
const timeout=setTimeout(()=>{console.error('Focus test timed out');process.exitCode=1;cleanup();},15000);
function cleanup(){clearTimeout(timeout);helper.close();hosts.forEach(h=>h.kill());}
(async()=>{try{await host();await new Promise(r=>setTimeout(r,400));assert.equal(await helper.capture(),true);await host();await new Promise(r=>setTimeout(r,400));await assert.rejects(helper.insert('must not insert'),/switched applications/);console.log('PASS switching applications blocks insertion');}catch(error){console.error(error);process.exitCode=1;}finally{cleanup();}})();
