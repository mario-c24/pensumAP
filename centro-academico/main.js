const{app,BrowserWindow,ipcMain,dialog,shell}=require('electron');const fs=require('fs'),path=require('path');
const P=(...a)=>path.join(app.getPath('userData'),'datos',...a),CATS=['Pensum','Historial y récord','Reglamentos','Selección de asignaturas','Otros'];
const DEF=()=>({estado:{},config:{maxCred:22,maxCursos:99,tema:'auto'}});
let win;
function setup(){['','documentos','backups',...CATS.map(c=>'documentos/'+c)].forEach(x=>fs.mkdirSync(P(x),{recursive:true}));
 const f=P('estado.json');if(fs.existsSync(f)){fs.copyFileSync(f,P('backups','auto-'+Date.now()+'.json'));
  fs.readdirSync(P('backups')).filter(n=>n.startsWith('auto-')).sort().slice(0,-10).forEach(n=>fs.unlinkSync(P('backups',n)))}}
function write(f,t){const tmp=f+'.tmp';fs.writeFileSync(tmp,t);fs.renameSync(tmp,f)}
app.whenReady().then(()=>{setup();
 win=new BrowserWindow({width:1320,height:840,minWidth:980,minHeight:640,title:'Centro Académico',autoHideMenuBar:true,
  webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.loadFile('index.html')});
app.on('window-all-closed',()=>app.quit());
const SEED=()=>JSON.parse(fs.readFileSync(path.join(__dirname,'registro_inicial.json'),'utf8'));
ipcMain.handle('load',()=>{const pensum=JSON.parse(fs.readFileSync(path.join(__dirname,'pensum.json'),'utf8'));let d=DEF();
 if(!fs.existsSync(P('estado.json'))){const s=SEED();d.estado=s.estado;d.oficial=s.oficial;write(P('estado.json'),JSON.stringify(d,null,1))}
 try{const t=JSON.parse(fs.readFileSync(P('estado.json'),'utf8'));d={...d,...t,config:{...d.config,...t.config}}}catch(e){}
 return{pensum,datos:d,cats:CATS}});
ipcMain.handle('save',(e,d)=>{write(P('estado.json'),JSON.stringify(d,null,1));return true});
ipcMain.handle('docs',()=>CATS.map(c=>({cat:c,files:fs.readdirSync(P('documentos',c))})));
ipcMain.handle('addDocs',async(e,cat)=>{if(!CATS.includes(cat))return 0;const r=await dialog.showOpenDialog(win,{properties:['openFile','multiSelections']});
 if(r.canceled)return 0;r.filePaths.forEach(f=>fs.copyFileSync(f,P('documentos',cat,path.basename(f))));return r.filePaths.length});
ipcMain.handle('openDocs',()=>shell.openPath(P('documentos')));
ipcMain.handle('csv',async(e,name,text)=>{const r=await dialog.showSaveDialog(win,{defaultPath:name+'.csv'});if(r.canceled)return false;fs.writeFileSync(r.filePath,'\ufeff'+text);return true});
ipcMain.handle('pdf',async()=>{const r=await dialog.showSaveDialog(win,{defaultPath:'informe-academico.pdf'});if(r.canceled)return false;
 fs.writeFileSync(r.filePath,await win.webContents.printToPDF({printBackground:true,pageSize:'A4'}));return true});
ipcMain.handle('backup',async()=>{const r=await dialog.showSaveDialog(win,{defaultPath:'copia-centro-academico-'+new Date().toISOString().slice(0,10)+'.json'});
 if(r.canceled)return false;fs.copyFileSync(P('estado.json'),r.filePath);return true});
ipcMain.handle('restore',async()=>{const r=await dialog.showOpenDialog(win,{filters:[{name:'Copia',extensions:['json']}],properties:['openFile']});if(r.canceled)return false;
 try{const t=JSON.parse(fs.readFileSync(r.filePaths[0],'utf8'));if(!t.estado||typeof t.estado!=='object')throw 0;
  fs.copyFileSync(P('estado.json'),P('backups','antes-de-restaurar-'+Date.now()+'.json'));write(P('estado.json'),JSON.stringify(t,null,1));return true}catch(e){return 'invalido'}});

ipcMain.handle('seed',()=>{const f=P('estado.json');let cur=DEF();if(fs.existsSync(f)){fs.copyFileSync(f,P('backups','antes-de-cargar-registro-'+Date.now()+'.json'));try{cur={...cur,...JSON.parse(fs.readFileSync(f,'utf8'))}}catch(e){}}const s=SEED();cur.estado=s.estado;cur.oficial=s.oficial;write(f,JSON.stringify(cur,null,1));return cur});
