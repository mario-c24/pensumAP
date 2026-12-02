const{app,BrowserWindow,ipcMain,dialog,shell}=require('electron');const fs=require('fs'),path=require('path');
const{crearAlmacen,CATS}=require('./src/almacen'),PL=require('./src/pensum.js'),PI=require('./src/importador.js'),os=require('os');
let win,A;
const h=(c,f)=>ipcMain.handle(c,async(e,...a)=>{try{return{ok:true,v:await f(...a)}}catch(x){return{ok:false,error:x.message}}});
const act=()=>{const i=A.listar().activo;if(!i)throw new Error('No hay un perfil activo');return i};
app.whenReady().then(()=>{A=crearAlmacen(path.join(app.getPath('userData'),'datos'),path.join(__dirname,'datos_recuperables'));A.iniciar();
 win=new BrowserWindow({width:1320,height:840,minWidth:980,minHeight:640,title:'Centro Académico',autoHideMenuBar:true,
  webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.loadFile('index.html')});
app.on('window-all-closed',()=>app.quit());
h('init',()=>{const idx=A.listar();return{idx,actual:A.cargar(idx.activo),cats:CATS}});
h('save',d=>{A.guardarDatos(act(),d);return true});
h('pf:crear',m=>A.crear(m));h('pf:editar',(id,c)=>A.editar(id,c));h('pf:duplicar',id=>A.duplicar(id));h('pf:archivar',(id,f)=>A.archivar(id,f));
h('pf:eliminar',(id,ok)=>A.eliminar(id,{confirmado:ok===true}));h('pf:activar',id=>A.activar(id));
h('rec:list',()=>A.recuperables());h('rec:cargar',(id,d)=>A.cargarRecuperable(id,d));h('rec:crear',(d,n)=>A.crearDesdeRecuperable(d,n));
h('docs',()=>A.documentos(act()));h('openDocs',()=>shell.openPath(A.carpetaDocs(act())));
h('addDocs',async cat=>{const id=act(),r=await dialog.showOpenDialog(win,{properties:['openFile','multiSelections']});if(r.canceled)return{agregados:0,errores:[]};
 let n=0;const errores=[];for(const f of r.filePaths){try{A.agregarDoc(id,cat,f);n++}catch(e){errores.push(path.basename(f)+': '+e.message)}}return{agregados:n,errores}});
h('csv',async(name,text)=>{const r=await dialog.showSaveDialog(win,{defaultPath:name+'.csv'});if(r.canceled)return false;fs.writeFileSync(r.filePath,'\ufeff'+text);return true});
h('pdf',async()=>{const r=await dialog.showSaveDialog(win,{defaultPath:'informe-academico.pdf'});if(r.canceled)return false;
 fs.writeFileSync(r.filePath,await win.webContents.printToPDF({printBackground:true,pageSize:'A4'}));return true});
h('resp:crear',()=>A.respaldo(act()));h('resp:list',()=>A.respaldos(act()));h('resp:rest',st=>{A.restaurar(act(),st);return true});
h('pn:list',()=>A.pensums(act()));h('pn:crear',d=>A.crearPensum(act(),d));h('pn:cargar',pid=>A.leerPensum(act(),pid));h('pn:guardar',(pid,p,ren)=>A.guardarPensum(act(),p,pid,{renombres:ren}));
h('pn:activar',pid=>A.activarPensum(act(),pid));h('pn:duplicar',pid=>A.duplicarPensum(act(),pid));h('pn:eliminar',(pid,ok)=>A.eliminarPensum(act(),pid,{confirmado:ok===true}));
h('pn:exportar',async(pid,fmt)=>{const p=A.leerPensum(act(),pid),b=String(p.nombre||'pensum').replace(/[^\w\- áéíóúñ]/gi,'_'),r=await dialog.showSaveDialog(win,{defaultPath:b+(fmt==='csv'?'.csv':'.json')});
 if(r.canceled)return false;fs.writeFileSync(r.filePath,fmt==='csv'?'\ufeff'+PL.aCsv(p):JSON.stringify(p,null,1));return true});
h('eq:list',()=>A.equivalencias(act()));h('eq:guardar',l=>{A.guardarEquivalencias(act(),l);return true});
async function textoPDF(buf){const pdfjs=require('pdfjs-dist/legacy/build/pdf.js'),doc=await pdfjs.getDocument({data:new Uint8Array(buf),useSystemFonts:true,isEvalSupported:false,disableFontFace:true}).promise,out=[];
 for(let i=1;i<=doc.numPages;i++){const tc=await(await doc.getPage(i)).getTextContent();out.push(...PI.lineasDeItems(tc.items.map(t=>({s:t.str,x:t.transform[4],y:Math.round(t.transform[5])}))))}return out.join('\n')}
h('imp:analizar',async(nombre,bytes,cat)=>{const id=act(),buf=Buffer.from(bytes);if(!buf.length)throw new Error('El archivo está vacío');if(buf.length>50*1024*1024)throw new Error('El archivo supera 50 MB');
 const ext=path.extname(String(nombre)).toLowerCase(),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ca-')),f=path.join(tmp,path.basename(String(nombre)));fs.writeFileSync(f,buf);
 try{const guardado=A.agregarDoc(id,cat||'Récord de notas',f);let texto=null;
  if(ext==='.pdf'){try{texto=await textoPDF(buf)}catch(e){throw new Error('No se pudo leer el PDF ('+e.message+'). El archivo quedó guardado en Documentos.')}}else if(ext==='.csv'||ext==='.txt')texto=buf.toString('utf8');
  if(texto===null)return{guardado,rec:null,mensaje:'El archivo se guardó, pero la lectura automática de este formato llegará en una próxima fase.'};
  const rec=PI.parsearRecord(texto);return{guardado,rec:rec.reconocido?rec:null,mensaje:rec.reconocido?'':'No reconocí el formato de este documento. Se guardó sin analizar.'}}
 finally{fs.rmSync(tmp,{recursive:true,force:true})}});
h('imp:registrar',e=>A.registrarImportacion(act(),e));h('imp:list',()=>A.importaciones(act()));
