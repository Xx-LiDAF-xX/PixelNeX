const {contextBridge,ipcRenderer,webUtils}=require('electron');
contextBridge.exposeInMainWorld('forge',{
  files:()=>ipcRenderer.invoke('pick-files'), folder:()=>ipcRenderer.invoke('pick-folder'), output:()=>ipcRenderer.invoke('save-folder'), openOutput:path=>ipcRenderer.invoke('open-output',path),
  paths:(files)=>ipcRenderer.invoke('expand-paths',files), pathFor:(file)=>webUtils.getPathForFile(file), meta:(file)=>ipcRenderer.invoke('metadata',file), preview:(file)=>ipcRenderer.invoke('preview',file),
  compress:(job)=>ipcRenderer.invoke('compress',job), onProgress:(fn)=>ipcRenderer.on('progress',(_e,data)=>fn(data))
});
