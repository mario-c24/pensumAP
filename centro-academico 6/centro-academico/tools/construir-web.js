// Genera una vista previa de la app en UN solo archivo HTML (sin instalar nada).
// Usa el mismo código de la app: el almacenamiento corre sobre un sistema de archivos en memoria guardado en el navegador.
// Uso: node tools/construir-web.js [salida.html]
const fs=require('fs'),path=require('path');
const R=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),seguro=s=>s.replace(/<\/(script)/gi,'<\\/$1');
const REC='datos_recuperables/ingenieria-industrial-ucateci/';
const SHIM=`
(function(){
const store=new Map(),dirs=new Set(['/']),fds=new Map(),KEY='centroAcademico.vista.v1';let fdn=100;
const norm=p=>{const o=[];for(const s of String(p).split('/')){if(!s||s==='.')continue;if(s==='..')o.pop();else o.push(s)}return '/'+o.join('/')};
const path={join:(...a)=>norm(a.join('/')),dirname:p=>{const n=norm(p);return n.slice(0,n.lastIndexOf('/'))||'/'},basename:(p,e)=>{let b=norm(p).split('/').pop();if(e&&b.endsWith(e))b=b.slice(0,-e.length);return b},extname:p=>{const b=path.basename(p),i=b.lastIndexOf('.');return i>0?b.slice(i):''},sep:'/'};
const mk=p=>{let n=norm(p);while(n!=='/'&&!dirs.has(n)){dirs.add(n);n=path.dirname(n)}};
const persist=()=>{try{const f={};store.forEach((v,k)=>{if(k.startsWith('/datos/'))f[k]=v});localStorage.setItem(KEY,JSON.stringify(f))}catch(e){}};
try{const j=JSON.parse(localStorage.getItem(KEY)||'null');if(j)for(const k in j){store.set(k,j[k]);mk(path.dirname(k))}}catch(e){}
const enoent=p=>{const e=new Error('ENOENT: '+p);e.code='ENOENT';return e};
const fs={constants:{COPYFILE_EXCL:1},mkdirSync:p=>mk(p),existsSync:p=>{const n=norm(p);return store.has(n)||dirs.has(n)},
 readFileSync:p=>{const n=norm(p);if(!store.has(n))throw enoent(p);return store.get(n)},
 writeFileSync:(p,d)=>{const n=norm(p);mk(path.dirname(n));store.set(n,String(d));persist()},
 appendFileSync:(p,d)=>{const n=norm(p);mk(path.dirname(n));store.set(n,(store.get(n)||'')+d);persist()},
 openSync:(p,m)=>{if(m!=='w')throw new Error('modo no soportado');const n=norm(p);mk(path.dirname(n));const fd=++fdn;fds.set(fd,{n,b:''});return fd},
 writeSync:(fd,s)=>{fds.get(fd).b+=s},fsyncSync:()=>{},closeSync:fd=>{const o=fds.get(fd);fds.delete(fd);store.set(o.n,o.b);persist()},
 copyFileSync:(a,b,fl)=>{const x=norm(a),y=norm(b);if(!store.has(x))throw enoent(a);if(fl===1&&store.has(y))throw new Error('EEXIST');mk(path.dirname(y));store.set(y,store.get(x));persist()},
 renameSync:(a,b)=>{const x=norm(a),y=norm(b);mk(path.dirname(y));if(store.has(x)){store.set(y,store.get(x));store.delete(x)}else{const pre=x+'/';for(const k of [...store.keys()])if(k.startsWith(pre)){store.set(y+'/'+k.slice(pre.length),store.get(k));store.delete(k)}for(const d of [...dirs])if(d===x||d.startsWith(pre)){dirs.delete(d);dirs.add(y+d.slice(x.length))}mk(y)}persist()},
 readdirSync:p=>{const n=norm(p),pre=n==='/'?'/':n+'/',s=new Set();store.forEach((v,k)=>{if(k.startsWith(pre))s.add(k.slice(pre.length).split('/')[0])});dirs.forEach(d=>{if(d.startsWith(pre)&&d!==n)s.add(d.slice(pre.length).split('/')[0])});if(!s.size&&!dirs.has(n))throw enoent(p);return[...s]},
 rmSync:p=>{const n=norm(p),pre=n+'/';store.delete(n);for(const k of [...store.keys()])if(k.startsWith(pre))store.delete(k);for(const d of [...dirs])if(d===n||d.startsWith(pre))dirs.delete(d);persist()},
 statSync:p=>{const n=norm(p);if(store.has(n))return{isFile:()=>true,size:store.get(n).length};if(dirs.has(n))return{isFile:()=>false,size:0};throw enoent(p)},
 cpSync:(a,b,o)=>{const x=norm(a),y=norm(b),pre=x+'/';mk(y);for(const k of [...store.keys()])if(k.startsWith(pre)||k===x){if(o&&o.filter&&!o.filter(k))continue;const d=k===x?y:y+'/'+k.slice(pre.length);mk(path.dirname(d));store.set(d,store.get(k))}persist()}};
const crypto={randomBytes:n=>{const a=new Uint8Array(n);window.crypto.getRandomValues(a);return{toString:()=>[...a].map(x=>x.toString(16).padStart(2,'0')).join('')}}};
const alm=(function(require,module){${seguro(R('src/almacen.js'))}
return module.exports})(n=>({fs,path,crypto})[n],{exports:{}});
const EMB={meta:${seguro(R(REC+'meta.json').trim())},pensum:${seguro(R(REC+'pensum.json').trim())},registro:${seguro(R(REC+'registro.json').trim())}};
for(const k in EMB)fs.writeFileSync('/rec/ingenieria-industrial-ucateci/'+k+'.json',JSON.stringify(EMB[k]));
const A=alm.crearAlmacen('/datos','/rec');A.iniciar();
const SOLO='Esta función está disponible en la versión instalada de escritorio.';
const EJEMPLO=${seguro(JSON.stringify(R('test/fixtures/record_graduaweb.txt')))};
const W=f=>async(...a)=>{try{return{ok:true,v:await f(...a)}}catch(x){return{ok:false,error:x.message}}};
const act=()=>{const i=A.listar().activo;if(!i)throw new Error('No hay un perfil activo');return i},no=()=>{throw new Error(SOLO)};
async function textoPDF(bytes){if(!window.pdfjsLib){await new Promise((ok,mal)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';s.onload=ok;s.onerror=()=>mal(new Error('No se pudo cargar el lector de PDF (hace falta Internet). Usa "Probar con un récord de ejemplo" o la versión de escritorio.'));document.head.appendChild(s)})}
 pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';const doc=await pdfjsLib.getDocument({data:bytes}).promise,out=[];
 for(let i=1;i<=doc.numPages;i++){const tc=await(await doc.getPage(i)).getTextContent();out.push(...PI.lineasDeItems(tc.items.map(t=>({s:t.str,x:t.transform[4],y:Math.round(t.transform[5])}))))}return out.join('\\n')}
window.api={init:W(()=>{const idx=A.listar();return{idx,actual:A.cargar(idx.activo),cats:alm.CATS}}),save:W(d=>{A.guardarDatos(act(),d);return true}),
 'pf:crear':W(m=>A.crear(m)),'pf:editar':W((i,c)=>A.editar(i,c)),'pf:duplicar':W(i=>A.duplicar(i)),'pf:archivar':W((i,f)=>A.archivar(i,f)),'pf:eliminar':W((i,o)=>A.eliminar(i,{confirmado:o===true})),'pf:activar':W(i=>A.activar(i)),
 'rec:list':W(()=>A.recuperables()),'rec:cargar':W((i,d)=>A.cargarRecuperable(i,d)),'rec:crear':W((d,n)=>A.crearDesdeRecuperable(d,n)),
 docs:W(()=>A.documentos(act())),addDocs:W(no),openDocs:W(no),csv:W(no),pdf:W(no),'resp:crear':W(()=>A.respaldo(act())),'resp:list':W(()=>A.respaldos(act())),'resp:rest':W(s=>{A.restaurar(act(),s);return true}),
 'pn:list':W(()=>A.pensums(act())),'pn:crear':W(d=>A.crearPensum(act(),d)),'pn:cargar':W(p=>A.leerPensum(act(),p)),'pn:guardar':W((p,x,r)=>A.guardarPensum(act(),x,p,{renombres:r})),'pn:activar':W(p=>A.activarPensum(act(),p)),
 'pn:duplicar':W(p=>A.duplicarPensum(act(),p)),'pn:eliminar':W((p,o)=>A.eliminarPensum(act(),p,{confirmado:o===true})),'pn:exportar':W(no),'eq:list':W(()=>A.equivalencias(act())),'eq:guardar':W(l=>{A.guardarEquivalencias(act(),l);return true}),
 'imp:analizar':W(async(nombre,bytes)=>{act();const ext=(String(nombre).match(/\\.[^.]+$/)||[''])[0].toLowerCase();let t;if(ext==='.csv'||ext==='.txt')t=new TextDecoder().decode(bytes);else if(ext==='.pdf')t=await textoPDF(bytes);else throw new Error('Formato no admitido todavía');
  const r=PI.parsearRecord(t);return{guardado:nombre+' (en la vista previa el original no se guarda)',rec:r.reconocido?r:null,mensaje:r.reconocido?'':'No reconocí el formato de este documento.'}}),
 'imp:ejemplo':W(()=>{act();return{guardado:'récord de ejemplo (sin datos personales)',rec:PI.parsearRecord(EJEMPLO),mensaje:''}}),'imp:registrar':W(e=>A.registrarImportacion(act(),e)),'imp:list':W(()=>A.importaciones(act()))};
function modal(msg,conf){return new Promise(r=>{const o=document.createElement('div');o.className='ov';o.innerHTML='<div class=md><p></p><div class=bar>'+(conf?'<button data-r=0>Cancelar</button>':'')+'<button class=p data-r=1>Aceptar</button></div></div>';o.querySelector('p').textContent=msg;o.addEventListener('click',e=>{const b=e.target.closest('button');if(b){o.remove();r(b.dataset.r==='1')}});document.body.appendChild(o)})}
window.cf=m=>modal(m,true);window.al=m=>modal(m,false);
})();`;
function construir(){
 let app=R('app.js').replace(/confirm\(/g,'await cf(').replace(/alert\(/g,'await al(');
 const a2=app.replace("'Sin pensum cargado'}</small>","'Sin pensum cargado'}<br>Vista previa: datos solo en este navegador</small>");if(a2===app)throw new Error('No se pudo marcar la vista previa');app=a2;
 const css=R('style.css').replace('height:100vh','height:100%')+'\nhtml{height:100%}:root{box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}\n.ov{position:fixed;inset:0;background:#0006;display:flex;align-items:center;justify-content:center;z-index:50;padding:16px}.md{background:var(--bg);color:var(--tx);border:1px solid var(--bd);border-radius:14px;padding:20px;max-width:460px;width:100%;box-shadow:0 20px 60px #0005}.md p{margin:0 0 14px;white-space:pre-wrap}.md .bar{justify-content:flex-end;margin:0}\n@media(max-width:760px){body{flex-direction:column}#nav{width:auto;flex-direction:row;overflow-x:auto;padding:8px;border-right:0;border-bottom:1px solid var(--bd)}#nav h3,#nav small{display:none}#nav a{white-space:nowrap}#wrap #main{padding:16px}#top{padding:8px 16px}.card{overflow-x:auto}}';
 return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Centro Académico · vista previa</title><style>${css}</style></head><body><aside id="nav"></aside><div id="wrap"><header id="top"></header><main id="main"></main></div>
<script>${seguro(R('engine.js'))}</script><script>${seguro(R('src/pensum.js'))}</script><script>${seguro(R('src/importador.js'))}</script><script>${seguro(SHIM)}</script><script>${seguro(app)}</script></body></html>`}
if(require.main===module){const o=process.argv[2]||'vista-previa.html';fs.writeFileSync(o,construir());console.log('Vista previa generada:',o)}
module.exports={construir};
