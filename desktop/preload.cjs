const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('smilesDesktop', {
  confirmCorrection: question => ipcRenderer.invoke('confirm-correction',question),
  captureTarget: () => ipcRenderer.invoke('capture-target'),
  insert: text => ipcRenderer.invoke('insert',text),
  menu: (text,status) => ipcRenderer.send('badge-menu',text,status),
  status: label => ipcRenderer.send('badge-status',label),
  dragStart: () => ipcRenderer.send('drag-start'),
  dragMove: () => ipcRenderer.send('drag-move'),
  dragEnd: () => ipcRenderer.send('drag-end'),
  request: (path, body) => ipcRenderer.invoke('request',path,body),
  prepareSpeech: () => ipcRenderer.invoke('prepare-speech'),
  transcribe: samples => ipcRenderer.invoke('transcribe', samples),
  copy: text => ipcRenderer.invoke('copy',text),
  settings: () => ipcRenderer.invoke('settings'),
  saveBackend: url => ipcRenderer.invoke('backend',url),
  quit: () => ipcRenderer.send('quit'),
  onToggle: callback => { const handler=()=>callback(); ipcRenderer.on('toggle',handler); return ()=>ipcRenderer.removeListener('toggle',handler); }
});
