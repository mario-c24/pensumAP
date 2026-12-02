const{contextBridge,ipcRenderer}=require('electron');
const CH=['init','save','pf:crear','pf:editar','pf:duplicar','pf:archivar','pf:eliminar','pf:activar','rec:list','rec:cargar','rec:crear','docs','addDocs','openDocs','csv','pdf','resp:crear','resp:list','resp:rest','pn:list','pn:crear','pn:cargar','pn:guardar','pn:activar','pn:duplicar','pn:eliminar','pn:exportar','eq:list','eq:guardar','imp:analizar','imp:registrar','imp:list'];
contextBridge.exposeInMainWorld('api',Object.fromEntries(CH.map(c=>[c,(...a)=>ipcRenderer.invoke(c,...a)])));
