const {spawn}=require('node:child_process');
const {createInterface}=require('node:readline');
const path=require('node:path');
function createInsertion({owner=process.pid,script=path.join(__dirname,'windows-input.ps1')}={}){
 const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',script,'-OwnerProcess',String(owner)],{windowsHide:true,stdio:['pipe','pipe','pipe']});
 let next=0,last=null,target=null,polling=false,closed=false;const pending=new Map();
 child.stderr.resume();
 function fail(){closed=true;for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('Windows insertion unavailable. Use Copy instead.'));}pending.clear();}
 child.on('error',fail);child.on('exit',fail);child.stdin.on('error',fail);
 createInterface({input:child.stdout}).on('line',line=>{try{const reply=JSON.parse(line);const p=pending.get(reply.id);if(!p)return;pending.delete(reply.id);clearTimeout(p.timer);reply.error?p.reject(Error(reply.error)):p.resolve(reply.value);}catch{}});
 function request(op,data={}){return new Promise((resolve,reject)=>{if(closed)return reject(Error('Windows insertion unavailable.'));const id=++next;const timer=setTimeout(()=>{pending.delete(id);reject(Error('Windows insertion timed out. Use Copy instead.'));},5000);pending.set(id,{resolve,reject,timer});child.stdin.write(JSON.stringify({id,op,...data})+'\n');});}
 async function observe(){if(polling)return;polling=true;try{const s=await request('snapshot');if(s.hwnd!=='0'&&s.process!==owner)last=s;}catch{}finally{polling=false;}}
 const interval=setInterval(observe,100);observe();
 return {
  async capture(){target=null;const s=await request('snapshot');if(s.hwnd!=='0'&&s.process!==owner)last=s;target=last?{...last}:null;return Boolean(target);},
  async insert(text){const destination=target;target=null;if(typeof text!=='string'||!text.trim()||text.length>20000)throw Error('Invalid insertion text.');if(!destination)throw Error('No external text field selected. Use Copy instead.');return request('insert',{target:destination,text});},
  close(){clearInterval(interval);fail();child.kill();}
 };
}
module.exports={createInsertion};
