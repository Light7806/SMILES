const {app,BrowserWindow,ipcMain}=require('electron');
const path=require('node:path');
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.setPath('userData',require('fs').mkdtempSync(path.resolve('release/smoke-')));
const timeout=setTimeout(()=>{console.error('Desktop smoke timed out');app.exit(1);},90000);
app.on('browser-window-created',(_e,win)=>{
 if(win.getParentWindow())return;
 win.webContents.on('console-message',event=>{if(event.level==='error')console.error(String(event.message).slice(0,500));});
 win.webContents.on('did-finish-load',async()=>{
  try{
   const state=await win.webContents.executeJavaScript(`(async()=>({text:document.body.innerText,settings:await window.smilesDesktop.settings(),nodeAccess:typeof require,hasDrag:typeof window.smilesDesktop.dragStart==='function'}))()`);
   if(state.text.trim() || state.nodeAccess!=='undefined' || !state.hasDrag)throw Error('Unexpected badge text, Node access, or missing drag IPC');
   const valid=await win.webContents.executeJavaScript(`document.querySelectorAll('button').length===1 && !!document.querySelector('button[aria-label="Start dictation"]') && !document.querySelector('textarea,input')`);
   if(!valid || Math.abs(win.getSize()[1]-56)>2 || !win.isAlwaysOnTop())throw Error('Unexpected badge layout: '+JSON.stringify({valid,size:win.getSize(),top:win.isAlwaysOnTop(),state}));
   const captured=await win.webContents.executeJavaScript('window.smilesDesktop.captureTarget()');
   if(typeof captured!=='boolean')throw Error('Insertion IPC unavailable');
   win.hide();
   await new Promise(resolve=>setTimeout(resolve,120));
   if(!win.isVisible() || win.isMinimizable()) throw Error('Badge did not recover after hiding');
   const labels=[];
   ipcMain.on('badge-status',(_event,label)=>{labels.push(label);console.log('Badge:',label);});
   const requests=[];
   ipcMain.removeHandler('request');
   ipcMain.handle('request',(_event,route)=>{requests.push(route);throw Error('Unexpected network request: '+route);});
   let inserted='';
   ipcMain.removeHandler('insert');
   ipcMain.handle('insert',(_event,text)=>{inserted=text;return {inserted:true};});
   
   const wav=require('fs').readFileSync(process.env.SMILES_SMOKE_WAV || 'release/speech-benchmark.wav').toString('base64');
   await win.webContents.executeJavaScript(`(async () => {
     const audio=new AudioContext();
     const output=audio.createMediaStreamDestination();
     const source=audio.createBufferSource();
     source.buffer=await audio.decodeAudioData(Uint8Array.from(atob('${wav}'),c=>c.charCodeAt(0)).buffer);
     source.connect(output);
     window.playClip=()=>{source.start();return source.buffer.duration;};
     navigator.mediaDevices.getUserMedia=async()=>output.stream;
     document.querySelector('button').click();
   })()`);
   async function waitForLabel(label) {
     for (let attempt = 0; attempt < 600; attempt++) {
       if (await win.webContents.executeJavaScript(`document.querySelector('button').getAttribute('aria-label') === ${JSON.stringify(label)}`)) return;
       await new Promise(resolve => setTimeout(resolve, 100));
     }
     throw Error('Missing control state: ' + label);
   }
   await waitForLabel('Stop dictation');
   const duration=await win.webContents.executeJavaScript('window.playClip()');
   await new Promise(resolve=>setTimeout(resolve,500));
   const bubble=win.getChildWindows()[0];
   if(!bubble?.isVisible() || await bubble.webContents.executeJavaScript('document.body.textContent')!=='Listening')throw Error('Missing listening bubble');
   await new Promise(resolve=>setTimeout(resolve,1700));
   if(bubble.isVisible())throw Error('Listening bubble did not expire');
   await new Promise(resolve=>setTimeout(resolve,Math.max(0,duration*1000-2200)+200));
   const red = await win.webContents.executeJavaScript("getComputedStyle(document.querySelector('button')).backgroundColor");
   const stopTime=performance.now();
   await win.webContents.executeJavaScript("document.querySelector('button').click()");
   await waitForLabel('Start dictation');
   for(let i=0;i<200 && !inserted && !labels.includes('Try again') && !labels.includes('Didn’t catch it');i++)await new Promise(resolve=>setTimeout(resolve,50));
   if(!inserted.trim() || requests.length)throw Error('Offline dictation failed: '+JSON.stringify({inserted,requests,labels}));
   if(process.env.SMILES_EXPECT_TEXT && !inserted.toLowerCase().includes(process.env.SMILES_EXPECT_TEXT.toLowerCase()))throw Error('Unexpected transcript: '+inserted);
   console.log('Stop to test insertion:',Math.round(performance.now()-stopTime),'ms. Offline inserted:',inserted);
   const green = await win.webContents.executeJavaScript("getComputedStyle(document.querySelector('button')).backgroundColor");
   const outerBg = await win.webContents.executeJavaScript("getComputedStyle(document.querySelector('main')).backgroundColor");
   if (red !== 'rgb(238, 89, 85)' || green !== 'rgb(215, 237, 154)' || outerBg !== 'rgb(255, 255, 255)') throw Error('Incorrect badge colors: ' + JSON.stringify({red, green, outerBg}));
   console.log('PASS desktop renderer, isolated preload, settings IPC, circle-only layout, alwaysOnTop, drag IPC, shortcut registered:',state.settings.shortcut);
   clearTimeout(timeout);app.exit(0);
  }catch(error){console.error(error.message);app.exit(1);}
 });
});
require(process.argv.includes('--packaged')?'../release/win-unpacked/resources/app.asar/desktop/main.cjs':'../desktop/main.cjs');
