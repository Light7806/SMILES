const {createInsertion}=require('./insertion.cjs');
const {app,BrowserWindow,ipcMain,globalShortcut,dialog,clipboard,Menu,screen,protocol,net,utilityProcess}=require('electron');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
protocol.registerSchemesAsPrivileged([{scheme:'smiles',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
const defaultBackend = require('./backend.json').origin;
let win,config,configPath,insertion,dragOrigin=null,topTimer=null;
let quitting=false;
let speechWorker=null,nextSpeechId=0;
const speechPending=new Map();

function failSpeechWorker(message){
  speechWorker=null;
  for(const item of speechPending.values()){
    clearTimeout(item.timer);
    item.reject(Error(message));
  }
  speechPending.clear();
}

function getSpeechModelDir(){
  const packaged=path.join(process.resourcesPath,'speech-model');
  if(app.isPackaged || fs.existsSync(packaged))return packaged;
  const sibling=path.resolve(__dirname,'../../speech-model');
  if(fs.existsSync(sibling))return sibling;
  return path.resolve(__dirname,'../release/speech-model');
}

function ensureSpeechWorker(){
  if(speechWorker)return speechWorker;
  speechWorker=utilityProcess.fork(path.join(__dirname,'speech-worker.mjs'));
  speechWorker.on('message',reply=>{
    const item=speechPending.get(reply?.id);
    if(!item)return;
    speechPending.delete(reply.id);
    clearTimeout(item.timer);
    if(reply.error)item.reject(Error(reply.error));
    else item.resolve(reply);
  });
  speechWorker.on('exit',code=>failSpeechWorker(`Speech worker stopped (${code}).`));
  return speechWorker;
}

function callSpeechWorker(op,payload,timeoutMs){
  return new Promise((resolve,reject)=>{
    const worker=ensureSpeechWorker();
    const id=++nextSpeechId;
    const timer=setTimeout(()=>{
      speechPending.delete(id);
      reject(Error('Local speech recognition timed out.'));
    },timeoutMs);
    speechPending.set(id,{resolve,reject,timer});
    worker.postMessage({id,op,modelDir:getSpeechModelDir(),...payload});
  });
}

app.on('before-quit',()=>{quitting=true;});
function clampToDisplay(x,y){
  const displays=screen.getAllDisplays();
  const target=displays.find(d=>{const a=d.workArea;return x>=a.x&&x<=a.x+a.width-56&&y>=a.y&&y<=a.y+a.height-56;})||screen.getPrimaryDisplay();
  const a=target.workArea;
  return {x:Math.min(Math.max(Math.round(x),a.x),a.x+a.width-56),y:Math.min(Math.max(Math.round(y),a.y),a.y+a.height-56)};
}
if(!app.requestSingleInstanceLock()) app.quit();
else {
app.setAppUserModelId('in.smiles.dictation');
app.on('second-instance',()=>{
  if (!win || win.isDestroyed()) return;
  if (win.isMinimized()) win.restore();
  const [x,y] = win.getPosition();
  const position = clampToDisplay(x,y);
  win.setPosition(position.x,position.y);
  win.showInactive();
  win.setAlwaysOnTop(true,'screen-saver',1);
  win.moveTop();
});
app.whenReady().then(()=>{
  configPath=path.join(app.getPath('userData'),'settings.json');
  try {config=JSON.parse(fs.readFileSync(configPath,'utf8'));} catch {config={backend:defaultBackend,microphone:false};}
  if (!config.backendMigrated && defaultBackend.startsWith('https://')) {
    if (config.backend === 'http://127.0.0.1:3000') config.backend = defaultBackend;
    config.backendMigrated = true;
    fs.writeFileSync(configPath,JSON.stringify(config));
  }
  const bounds=screen.getPrimaryDisplay().workArea;
  const startPos=Number.isFinite(config.x)&&Number.isFinite(config.y)
    ? clampToDisplay(config.x,config.y)
    : clampToDisplay(bounds.x+bounds.width-360,bounds.y+bounds.height-380);
  win=new BrowserWindow({width:56,height:56,transparent:true,hasShadow:false,thickFrame:false,x:startPos.x,y:startPos.y,alwaysOnTop:true,focusable:false,frame:false,resizable:false,maximizable:false,minimizable:false,fullscreenable:false,skipTaskbar:true,backgroundColor:'#00000000',icon:path.join(__dirname,'icon.ico'),webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true}});
  win.setMinimumSize(56,56);
  win.setMaximumSize(56,56);
  const keepOnTop=()=>{
    if(quitting||!win||win.isDestroyed())return;
    if(win.isMinimized())win.restore();
    if(!win.isVisible())win.showInactive();
    win.setAlwaysOnTop(true,'screen-saver',1);
    win.moveTop();
  };
  win.setAlwaysOnTop(true,'screen-saver',1);
  win.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:true});
  win.on('show',keepOnTop);
  win.on('blur',keepOnTop);
  win.on('hide',()=>setImmediate(keepOnTop));
  win.on('minimize',()=>setImmediate(keepOnTop));
  const clampExisting=()=>{
    if(!win||win.isDestroyed())return;
    const b=win.getBounds();
    const pos=clampToDisplay(b.x,b.y);
    if(pos.x!==b.x||pos.y!==b.y)win.setBounds({x:pos.x,y:pos.y,width:56,height:56});
    keepOnTop();
  };
  screen.on('display-metrics-changed',clampExisting);
  screen.on('display-removed',clampExisting);
  topTimer=setInterval(keepOnTop,2000);
  topTimer.unref();
  const uiRoot=path.resolve(__dirname,'../desktop-dist');
  protocol.handle('smiles',async request=>{
    const url=new URL(request.url);
    if(url.host!=='desktop' || request.method!=='GET')return new Response(null,{status:404});
    if(!/^\/(?:index\.html|assets\/[\w.-]+)$/.test(url.pathname))return new Response(null,{status:404});
    const file=path.join(uiRoot,url.pathname.slice(1));
    return net.fetch(pathToFileURL(file).href);
  });
  win.loadURL('smiles://desktop/index.html');
  void callSpeechWorker('prepare',{},60000).catch(()=>{});
  const trusted=contents=>contents===win.webContents;
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',event=>event.preventDefault());
  win.webContents.session.setPermissionCheckHandler((contents,permission)=>trusted(contents)&&permission==='media'&&config.microphone===true);
  win.webContents.session.setPermissionRequestHandler(async(contents,permission,callback,details)=>{
    if(!trusted(contents)||permission!=='media'||details.mediaTypes?.includes('video')) return callback(false);
    if(!config.microphone){
      const result=await dialog.showMessageBox({type:'question',buttons:['Allow microphone','Not now'],defaultId:0,cancelId:1,message:'Allow SMILES to record when you press the microphone?',detail:'Speech is transcribed locally on your device. Marked chemistry phrases may use the SMILES service. Recording stops when you press Stop or after 25 seconds. Nothing is recorded while idle.'});
      config.microphone=result.response===0;
      fs.writeFileSync(configPath,JSON.stringify(config));
    }
    callback(config.microphone);
  });
  insertion=createInsertion({script:path.join(__dirname.replace('app.asar','app.asar.unpacked'),'windows-input.ps1')});
  function guard(event){if(!trusted(event.sender)||event.senderFrame!==win.webContents.mainFrame)throw Error('Untrusted request');}
  let bubble, bubbleReady=false, label='';
  const BUBBLE_WIDTH=120,BUBBLE_HEIGHT=36;
  const positionBubble=()=>{
    if(!bubble || bubble.isDestroyed())return;
    const badge=win.getBounds(), area=screen.getDisplayMatching(badge).workArea;
    const x=Math.max(area.x,Math.min(badge.x-32,area.x+area.width-BUBBLE_WIDTH));
    const y=badge.y-area.y>=BUBBLE_HEIGHT+4 ? badge.y-BUBBLE_HEIGHT-3 : badge.y+badge.height+3;
    bubble.setBounds({x,y,width:BUBBLE_WIDTH,height:BUBBLE_HEIGHT});
  };
  win.on('move',positionBubble);
  const paintBubble=async()=>{
    const current=label;
    if(!current || !bubbleReady || !bubble || bubble.isDestroyed())return;
    await bubble.webContents.executeJavaScript('document.getElementById("pill").textContent='+JSON.stringify(current));
    if(label===current && !quitting && !bubble.isDestroyed()){
      positionBubble();
      bubble.showInactive();
    }
  };
  const ensureBubble=()=>{
    if(bubble)return;
    bubble=new BrowserWindow({parent:win,width:BUBBLE_WIDTH,height:BUBBLE_HEIGHT,frame:false,transparent:true,thickFrame:false,show:false,focusable:false,skipTaskbar:true,resizable:false,maximizable:false,minimizable:false,fullscreenable:false,hasShadow:false,backgroundColor:'#00000000',webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});
    bubble.setMinimumSize(BUBBLE_WIDTH,BUBBLE_HEIGHT);
    bubble.setMaximumSize(BUBBLE_WIDTH,BUBBLE_HEIGHT);
    bubble.setIgnoreMouseEvents(true);
    bubble.setAlwaysOnTop(true,'screen-saver',1);
    bubble.webContents.once('did-finish-load',()=>{bubbleReady=true;void paintBubble();});
    const html='<meta charset="utf-8"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}body{display:grid;place-items:center}#pill{border-radius:16px;padding:5px 12px;background:#20211f;color:white;font:600 13px "Segoe UI",sans-serif;white-space:nowrap}</style><body><span id="pill"></span></body>';
    void bubble.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(html));
  };
  ensureBubble();
  ipcMain.on('badge-status',(event,value)=>{
    guard(event);
    if(!['','Listening','Transcribing','Formatting','Copied',"Didn’t catch it",'Try again'].includes(value))return;
    label=value;
    if(!value){
      bubble?.hide();
      if(bubbleReady && bubble && !bubble.isDestroyed())void bubble.webContents.executeJavaScript('document.getElementById("pill").textContent=""').catch(()=>{});
      return;
    }
    ensureBubble();
    void paintBubble();
  });
  ipcMain.on('drag-start',event=>{
    guard(event);
    if(!win||win.isDestroyed())return;
    const b=win.getBounds();
    const pt=screen.getCursorScreenPoint();
    dragOrigin={winX:b.x,winY:b.y,cursorX:pt.x,cursorY:pt.y};
  });
  ipcMain.on('drag-move',event=>{
    guard(event);
    if(!dragOrigin||!win||win.isDestroyed())return;
    const pt=screen.getCursorScreenPoint();
    const pos=clampToDisplay(dragOrigin.winX+(pt.x-dragOrigin.cursorX),dragOrigin.winY+(pt.y-dragOrigin.cursorY));
    win.setBounds({x:pos.x,y:pos.y,width:56,height:56});
  });
  ipcMain.on('drag-end',event=>{
    guard(event);
    dragOrigin=null;
    if(!win||win.isDestroyed())return;
    const b=win.getBounds();
    config.x=b.x;config.y=b.y;
    try{fs.writeFileSync(configPath,JSON.stringify(config));}catch{}
    keepOnTop();
  });
  ipcMain.on('badge-menu',(event,text,status)=>{
    guard(event);
    Menu.buildFromTemplate([
      {label:String(status).slice(0,160),enabled:false},
      {label:'Copy last dictation',enabled:typeof text==='string' && text.length>0,click:()=>clipboard.writeText(text.slice(0,20000))},
      {label:'Quit SMILES',click:()=>app.quit()}
    ]).popup({window:win});
  });
  ipcMain.handle('settings',event=>{guard(event);return {backend:config.backend,shortcut:globalShortcut.isRegistered('Control+Space')};});
  ipcMain.handle('backend',(event,value)=>{guard(event);const url=new URL(value);if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))throw Error('Use HTTPS or localhost.');if(url.username||url.password)throw Error('Credentials are not allowed in the URL.');config.backend=url.origin;fs.writeFileSync(configPath,JSON.stringify(config));return config.backend;});
  ipcMain.handle('prepare-speech',async event=>{
    guard(event);
    await callSpeechWorker('prepare',{},60000);
    return true;
  });
  ipcMain.handle('transcribe',async(event,samples)=>{
    guard(event);
    let floatSamples;
    if(samples instanceof Float32Array){
      floatSamples=samples;
    }else if(ArrayBuffer.isView(samples)){
      if(samples.byteLength>2400000)throw Error('Recording is too large');
      const aligned=samples.byteOffset%4===0
        ? samples.buffer.slice(samples.byteOffset,samples.byteOffset+samples.byteLength)
        : Uint8Array.from(new Uint8Array(samples.buffer,samples.byteOffset,samples.byteLength)).buffer;
      floatSamples=new Float32Array(aligned);
    }else if(samples instanceof ArrayBuffer){
      if(samples.byteLength>2400000)throw Error('Recording is too large');
      floatSamples=new Float32Array(samples);
    }else{
      throw Error('Invalid audio buffer.');
    }
    if(floatSamples.length>600000)throw Error('Recording is too large');
    const reply=await callSpeechWorker('transcribe',{samples:floatSamples},20000);
    return reply.text||'';
  });
  ipcMain.handle('request',async(event,route,body)=>{
    guard(event);
    if(!['/api/health','/api/interpret','/api/balance','/api/review','/api/v1/speech/transcribe'].includes(route))throw Error('Unsupported endpoint');
    if(body&&JSON.stringify(body).length>5500000)throw Error('Recording is too large');
    const response=await fetch(config.backend+route,{method:body?'POST':'GET',headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(45000)});
    return {status:response.status,data:await response.json()};
  });
  ipcMain.handle('capture-target',async event=>{guard(event);try{return await insertion.capture();}catch{return false;}});
  ipcMain.handle('insert',async(event,text)=>{guard(event);try{return await insertion.insert(text);}catch(error){return {inserted:false,message:error.message};}});
  ipcMain.handle('confirm-correction', async (event, question)=>{
    guard(event);
    if (typeof question !== 'string' || question.length > 500) return false;
    const answer = await dialog.showMessageBox({type:'question',message:question,
      buttons:['Keep dictation','Change product'], defaultId:0, cancelId:0});
    return answer.response === 1;
  });
  ipcMain.handle('copy',(event,text)=>{guard(event);if(typeof text!=='string'||text.length>20000)throw Error('Invalid text');clipboard.writeText(text);return true;});
  ipcMain.on('quit',event=>{guard(event);app.quit();});
  globalShortcut.register('Control+Space',()=>win.webContents.send('toggle'));
});
app.on('will-quit',()=>{if(topTimer)clearInterval(topTimer);globalShortcut.unregisterAll();insertion?.close();try{speechWorker?.kill();}catch{}failSpeechWorker('Closing');});
app.on('window-all-closed',()=>app.quit());
}
