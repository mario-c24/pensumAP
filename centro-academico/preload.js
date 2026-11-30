const{contextBridge,ipcRenderer:i}=require('electron');
contextBridge.exposeInMainWorld('api',{load:()=>i.invoke('load'),save:d=>i.invoke('save',d),docs:()=>i.invoke('docs'),addDocs:c=>i.invoke('addDocs',c),openDocs:()=>i.invoke('openDocs'),csv:(n,t)=>i.invoke('csv',n,t),pdf:()=>i.invoke('pdf'),backup:()=>i.invoke('backup'),restore:()=>i.invoke('restore'),seed:()=>i.invoke('seed')});
