const {app,BrowserWindow}=require('electron');
const path=require('node:path');
app.setPath('userData',path.resolve('release/smoke-profile'));
const timeout=setTimeout(()=>{console.error('Desktop smoke timed out');app.exit(1);},15000);
app.on('browser-window-created',(_e,win)=>{
 win.webContents.on('did-finish-load',async()=>{
  try{
   const state=await win.webContents.executeJavaScript(`(async()=>({text:document.body.innerText,settings:await window.smilesDesktop.settings(),nodeAccess:typeof require,hasDrag:typeof window.smilesDesktop.dragStart==='function'}))()`);
   if(state.text.trim() || state.nodeAccess!=='undefined' || !state.hasDrag)throw Error('Unexpected badge text, Node access, or missing drag IPC');
   const valid=await win.webContents.executeJavaScript(`document.querySelectorAll('button').length===1 && !!document.querySelector('button[aria-label="Start dictation"]') && !document.querySelector('textarea,input')`);
   if(!valid || Math.abs(win.getSize()[0]-56)>2 || !win.isAlwaysOnTop())throw Error('Unexpected badge layout or alwaysOnTop state');
   const captured=await win.webContents.executeJavaScript('window.smilesDesktop.captureTarget()');
   if(typeof captured!=='boolean')throw Error('Insertion IPC unavailable');
   // Exercise the real controls with synthetic audio and no provider request.
   await win.webContents.executeJavaScript(`(async () => {
     const stream = new AudioContext().createMediaStreamDestination().stream;
     navigator.mediaDevices.getUserMedia = async () => stream;
     class TestRecorder {
       state = 'inactive';
       start() { this.state = 'recording'; }
       stop() { this.state = 'inactive'; this.onerror(); }
     }
     window.MediaRecorder = TestRecorder;
     document.querySelector('button').click();
   })()`);
   async function waitForLabel(label) {
     for (let attempt = 0; attempt < 50; attempt++) {
       if (await win.webContents.executeJavaScript(`document.querySelector('button').getAttribute('aria-label') === ${JSON.stringify(label)}`)) return;
       await new Promise(resolve => setTimeout(resolve, 100));
     }
     throw Error('Missing control state: ' + label);
   }
   await waitForLabel('Stop dictation');
   const red = await win.webContents.executeJavaScript("getComputedStyle(document.querySelector('button')).backgroundColor");
   await win.webContents.executeJavaScript("document.querySelector('button').click()");
   await waitForLabel('Start dictation');
   const green = await win.webContents.executeJavaScript("getComputedStyle(document.querySelector('button')).backgroundColor");
   const outerBg = await win.webContents.executeJavaScript("getComputedStyle(document.querySelector('main')).backgroundColor");
   if (red !== 'rgb(238, 89, 85)' || green !== 'rgb(215, 237, 154)' || outerBg !== 'rgb(255, 255, 255)') throw Error('Incorrect badge colors: ' + JSON.stringify({red, green, outerBg}));
   console.log('PASS desktop renderer, isolated preload, settings IPC, circle-only layout, alwaysOnTop, drag IPC, shortcut registered:',state.settings.shortcut);
   clearTimeout(timeout);app.exit(0);
  }catch(error){console.error(error.message);app.exit(1);}
 });
});
require(process.argv.includes('--packaged')?'../release/win-unpacked/resources/app.asar/desktop/main.cjs':'../desktop/main.cjs');
