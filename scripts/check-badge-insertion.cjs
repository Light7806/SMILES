const {app,BrowserWindow}=require('electron');
const {spawn}=require('node:child_process');
const {createInterface}=require('node:readline');
const {createInsertion}=require('../desktop/insertion.cjs');
const assert=require('node:assert/strict');
let helper,host,badge,finished=false;
const timer=setTimeout(()=>finish(Error('Badge insertion timed out')),20000);
function finish(error){if(finished)return;finished=true;clearTimeout(timer);helper?.close();host?.kill();console.log(error?'FAIL: '+error.message:'PASS badge focus -> original Chromium input: Unicode preserved, no submit');app.exit(error?1:0);}
app.whenReady().then(()=>{
 badge=new BrowserWindow({width:260,height:100,show:false,title:'SMILES test badge'});
 helper=createInsertion();
 host=spawn(process.execPath,[require('node:path').join(__dirname,'input-browser-host.cjs')],{windowsHide:true,stdio:['ignore','pipe','pipe']});
 host.on('error',finish);host.stderr.resume();
 createInterface({input:host.stdout}).on('line',async line=>{try{
  if(line==='READY'){
   await new Promise(r=>setTimeout(r,1000));
   badge.show();badge.focus();await new Promise(r=>setTimeout(r,200));
   assert.equal(await helper.capture(),true);
   await helper.insert('H\u2082SO\u2084 + water');
  }else if(line.startsWith('VALUE:')){assert.equal(JSON.parse(line.slice(6)),'H\u2082SO\u2084 + water');finish();}
 }catch(e){finish(e);}});
});
