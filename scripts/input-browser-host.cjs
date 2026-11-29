const {app,BrowserWindow}=require('electron');
app.whenReady().then(()=>{
 const win=new BrowserWindow({width:600,height:250,title:'SMILES browser field test',webPreferences:{nodeIntegration:false,contextIsolation:true}});
 win.loadFile(require('node:path').join(__dirname,'input-browser-host.html'));
 win.webContents.once('did-finish-load',async()=>{win.show();win.focus();await win.webContents.executeJavaScript("document.querySelector('input').focus()");console.log('READY');});
 const timer=setInterval(async()=>{if(win.isDestroyed())return;const value=await win.webContents.executeJavaScript("document.querySelector('input').value");if(value){clearInterval(timer);console.log('VALUE:'+JSON.stringify(value));app.quit();}},250);
});
