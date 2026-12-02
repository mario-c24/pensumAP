'use strict';
// Almacenamiento local: perfiles independientes, varios pensums por perfil, escritura segura, copias, documentos y registro de cambios.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const ID=/^p_[0-9a-f]{8}$/,PID=/^pn_[0-9a-f]{8}$/,STAMP=/^\d{8}T\d{9}$/,MAXDOC=50*1024*1024,KEEP=15;
const EXT=new Set(['.pdf','.xlsx','.xls','.csv','.jpg','.jpeg','.png','.txt']);
const CATS=['Pensum','Récord de notas','Historial académico','Complementarios'];
const CFG=()=>({maxCred:22,maxCursos:99,tema:'auto'}),DEFE=()=>({estado:{},oficial:null});
const s=(v,n=120)=>String(v==null?'':v).trim().slice(0,n);
const num=v=>{if(v===''||v==null)return null;const n=Number(v);return isFinite(n)&&n>=0?n:null};
const fmt=t=>new Date(t).toISOString().replace(/[-:.]/g,'').replace('Z','');
const nuevo=p=>p+'_'+crypto.randomBytes(4).toString('hex');

function crearAlmacen(root,recDir){
 const P=(...a)=>path.join(root,...a);
 const dir=id=>{if(typeof id!=='string'||!ID.test(id))throw new Error('Identificador de perfil inválido');return P('perfiles',id)};
 const pd=(id,pid)=>{if(typeof pid!=='string'||!PID.test(pid))throw new Error('Identificador de pensum inválido');return path.join(dir(id),'pensums',pid)};
 function escribir(f,obj){fs.mkdirSync(path.dirname(f),{recursive:true});const t=f+'.tmp',fd=fs.openSync(t,'w');
  try{fs.writeSync(fd,JSON.stringify(obj,null,1));fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
  if(fs.existsSync(f))fs.copyFileSync(f,f+'.bak');fs.renameSync(t,f)}
 function leer(f,def){for(const x of [f,f+'.bak']){try{return{v:JSON.parse(fs.readFileSync(x,'utf8')),rec:x!==f}}catch(e){}}return{v:def,rec:false}}
 const getIdx=()=>{const i=leer(P('indice.json'),null).v;return i&&Array.isArray(i.perfiles)?i:{version:1,activo:null,perfiles:[]}};
 const setIdx=i=>escribir(P('indice.json'),i);
 const log=(id,accion,detalle)=>fs.appendFileSync(path.join(dir(id),'cambios.log'),JSON.stringify({t:new Date().toISOString(),accion,detalle:detalle||null})+'\n');
 const perfil=id=>leer(path.join(dir(id),'perfil.json'),null).v;
 const setPerfil=(id,c)=>{const p=perfil(id);if(!p)throw new Error('Perfil no encontrado');const n={...p,...c};escribir(path.join(dir(id),'perfil.json'),n);return n};
 function meta(m){const nombre=s(m&&m.nombre,80);if(!nombre)throw new Error('El nombre del estudiante es obligatorio');
  return{nombre,universidad:s(m.universidad),carrera:s(m.carrera),codigoPensum:s(m.codigoPensum,40),versionPensum:s(m.versionPensum,40),fechaIngreso:s(m.fechaIngreso,20),duracionEstimada:s(m.duracionEstimada,40),creditosTotales:num(m.creditosTotales)}}
 // ---- pensums de un perfil
 function pensums(id){const d=path.join(dir(id),'pensums');if(!fs.existsSync(d))return[];
  const l=fs.readdirSync(d).filter(x=>PID.test(x)).map(pid=>{const p=leer(path.join(d,pid,'pensum.json'),null).v;if(!p||!Array.isArray(p.asignaturas))return null;const c=p.asignaturas;
   return{pid,nombre:p.nombre||p.carrera||'Pensum sin nombre',carrera:p.carrera||'',institucion:p.institucion||'',version:p.version||'',asignaturas:c.length,creditos:c.reduce((a,x)=>a+(+x.creditos||0),0),periodos:Math.max(0,p.numPeriodos||0,...c.map(x=>x.cuatrimestre||0)),creado:p.creado||''}}).filter(Boolean)
   .sort((a,b)=>(a.creado+a.pid).localeCompare(b.creado+b.pid));const pa=perfil(id)&&perfil(id).pensumActivo,act=l.some(x=>x.pid===pa)?pa:(l[0]&&l[0].pid)||null;return l.map(x=>({...x,activo:x.pid===act}))}
 function validarP(p){if(!p||!Array.isArray(p.asignaturas))throw new Error('El pensum no tiene el formato esperado');const v=new Set();
  for(const c of p.asignaturas){if(!c||typeof c.codigo!=='string'||!c.codigo.trim()||typeof c.nombre!=='string'||!(c.creditos>=0)||!Array.isArray(c.prerrequisitos))throw new Error('Asignatura inválida: '+(c&&c.codigo));
   if(v.has(c.codigo))throw new Error('Código duplicado: '+c.codigo);v.add(c.codigo)}}
 function crearPensum(id,d){if(!perfil(id))throw new Error('Perfil no encontrado');const p={asignaturas:[],...d,nombre:s(d&&(d.nombre||d.carrera),100)||'Pensum nuevo',creado:new Date().toISOString()};validarP(p);const pid=nuevo('pn');
  escribir(path.join(pd(id,pid),'pensum.json'),p);escribir(path.join(pd(id,pid),'estado.json'),DEFE());if(!pensums(id).some(x=>x.activo&&x.pid!==pid))setPerfil(id,{pensumActivo:pid});
  if(pensums(id).length===1)setPerfil(id,{pensumActivo:pid});log(id,'crearPensum',{pid,asignaturas:p.asignaturas.length});return pid}
 function guardarPensum(id,p,pid,o){o=o||{};validarP(p);if(!pid){const a=pensums(id).find(x=>x.activo);pid=a&&a.pid}if(!pid)return crearPensum(id,p);
  const f=path.join(pd(id,pid),'pensum.json');if(!fs.existsSync(f))throw new Error('Pensum no encontrado');escribir(f,{...p});
  const R=o.renombres||{};if(Object.keys(R).length){const fe=path.join(pd(id,pid),'estado.json'),e=leer(fe,DEFE()).v,est={...(e.estado||{})},mv={};
   for(const[k,n]of Object.entries(R))if(est[k]!==undefined){mv[n]=est[k];delete est[k]}escribir(fe,{...e,estado:{...est,...mv}})}
  log(id,'pensum',{pid,asignaturas:p.asignaturas.length,renombres:Object.keys(R).length});return pid}
 const leerPensum=(id,pid)=>{const p=leer(path.join(pd(id,pid),'pensum.json'),null).v;if(!p)throw new Error('Pensum no encontrado');return p};
 function activarPensum(id,pid){if(!pensums(id).some(x=>x.pid===pid))throw new Error('Pensum no encontrado');setPerfil(id,{pensumActivo:pid});log(id,'activarPensum',{pid})}
 function duplicarPensum(id,pid){leerPensum(id,pid);const n=nuevo('pn');fs.cpSync(pd(id,pid),pd(id,n),{recursive:true});
  const f=path.join(pd(id,n),'pensum.json'),p=leerPensum(id,n);escribir(f,{...p,nombre:s((p.nombre||'Pensum')+' (copia)',100),creado:new Date().toISOString()});log(id,'duplicarPensum',{origen:pid,pid:n});return n}
 function eliminarPensum(id,pid,o){if(!o||o.confirmado!==true)throw new Error('Falta la confirmación para eliminar el pensum');leerPensum(id,pid);
  fs.mkdirSync(P('papelera'),{recursive:true});fs.renameSync(pd(id,pid),P('papelera',`${id}-${pid}-${Date.now()}`));
  const rest=pensums(id);setPerfil(id,{pensumActivo:rest[0]?rest[0].pid:null});
  const eq=equivalencias(id).filter(e=>e.a.pid!==pid&&e.b.pid!==pid);escribir(path.join(dir(id),'equivalencias.json'),eq);log(id,'eliminarPensum',{pid})}
 const equivalencias=id=>leer(path.join(dir(id),'equivalencias.json'),[]).v;
 function guardarEquivalencias(id,l){const ok=Array.isArray(l)&&l.every(e=>e&&e.a&&e.b&&PID.test(e.a.pid)&&PID.test(e.b.pid)&&typeof e.a.codigo==='string'&&typeof e.b.codigo==='string'&&['confirmada','rechazada'].includes(e.estado));
  if(!ok)throw new Error('Equivalencias inválidas');escribir(path.join(dir(id),'equivalencias.json'),l);log(id,'equivalencias',{total:l.length})}
 // ---- migración del formato anterior (un solo pensum en la raíz del perfil)
 function migrar(id){const d=dir(id),fe=path.join(d,'estado.json'),fp=path.join(d,'pensum.json');if(!fs.existsSync(fe)&&!fs.existsSync(fp))return;
  const e=leer(fe,null).v||{};if(!fs.existsSync(path.join(d,'config.json')))escribir(path.join(d,'config.json'),{...CFG(),...(e.config||{})});
  const pen=leer(fp,null).v;let pid=null;if(pen&&Array.isArray(pen.asignaturas)){pid=nuevo('pn');escribir(path.join(pd(id,pid),'pensum.json'),{...pen,creado:pen.creado||new Date().toISOString()});escribir(path.join(pd(id,pid),'estado.json'),{estado:e.estado||{},oficial:e.oficial||null});setPerfil(id,{pensumActivo:pid})}
  for(const f of ['estado.json','estado.json.bak','pensum.json','pensum.json.bak'])if(fs.existsSync(path.join(d,f)))fs.renameSync(path.join(d,f),path.join(d,f+'.v1'));log(id,'migrar',{pensum:pid})}
 // ---- perfiles
 function listar(){const i=getIdx(),ps=i.perfiles.filter(x=>ID.test(x)).map(x=>{try{return perfil(x)}catch(e){return null}}).filter(Boolean);
  return{activo:ps.find(p=>p.id===i.activo&&!p.archivado)?i.activo:null,perfiles:ps}}
 function iniciar(){fs.mkdirSync(P('perfiles'),{recursive:true});getIdx().perfiles.filter(x=>ID.test(x)).forEach(id=>{try{migrar(id)}catch(e){}});const a=listar().activo;if(a)respaldo(a)}
 function crear(m){const x=meta(m),i=getIdx(),id=nuevo('p'),p={id,...x,archivado:false,pensumActivo:null,creado:new Date().toISOString()};
  fs.mkdirSync(dir(id),{recursive:true});escribir(path.join(dir(id),'perfil.json'),p);escribir(path.join(dir(id),'config.json'),CFG());i.perfiles.push(id);if(!i.activo)i.activo=id;setIdx(i);log(id,'crear');return p}
 function editar(id,c){const p=perfil(id);if(!p)throw new Error('Perfil no encontrado');const n=setPerfil(id,meta({...p,...c}));log(id,'editar');return n}
 function duplicar(id){const p=perfil(id);if(!p)throw new Error('Perfil no encontrado');const n=nuevo('p');fs.cpSync(dir(id),dir(n),{recursive:true});
  for(const f of fs.readdirSync(dir(n)))if(f==='cambios.log'||f.endsWith('.tmp'))fs.rmSync(path.join(dir(n),f));
  escribir(path.join(dir(n),'perfil.json'),{...p,id:n,nombre:s(p.nombre+' (copia)',80),archivado:false,creado:new Date().toISOString()});const i=getIdx();i.perfiles.push(n);setIdx(i);log(n,'duplicar',{origen:id});return perfil(n)}
 function otroActivo(i,id){const o=i.perfiles.map(x=>{try{return perfil(x)}catch(e){return null}}).find(p=>p&&p.id!==id&&!p.archivado);return o?o.id:null}
 function archivar(id,f=true){const p=perfil(id);if(!p)throw new Error('Perfil no encontrado');setPerfil(id,{archivado:!!f});const i=getIdx();if(f&&i.activo===id)i.activo=otroActivo(i,id);else if(!f&&!i.activo)i.activo=id;setIdx(i);log(id,f?'archivar':'desarchivar')}
 function eliminar(id,o){if(!o||o.confirmado!==true)throw new Error('Falta la confirmación para eliminar el perfil');dir(id);fs.mkdirSync(P('papelera'),{recursive:true});fs.renameSync(dir(id),P('papelera',id+'-'+Date.now()));
  const i=getIdx();i.perfiles=i.perfiles.filter(x=>x!==id);if(i.activo===id)i.activo=otroActivo(i,id);setIdx(i)}
 function activar(id){const p=perfil(id);if(!p)throw new Error('Perfil no encontrado');if(p.archivado)throw new Error('El perfil está archivado');const i=getIdx();i.activo=id;setIdx(i)}
 function cargar(id){if(!id)return null;if(!perfil(id))return null;migrar(id);const p=perfil(id),c=leer(path.join(dir(id),'config.json'),CFG()),l=pensums(id),a=l.find(x=>x.activo),pa=a?a.pid:null;
  let pen=null,es=DEFE(),rec=c.rec;if(pa){const x=leer(path.join(pd(id,pa),'pensum.json'),null),y=leer(path.join(pd(id,pa),'estado.json'),DEFE());pen=x.v;es={...DEFE(),...y.v};rec=rec||x.rec||y.rec}
  return{perfil:p,datos:{estado:es.estado||{},oficial:es.oficial||null,config:{...CFG(),...c.v}},pensum:pen,pensums:l,pensumActivo:pa,recuperado:rec}}
 function guardarDatos(id,d){if(!d||typeof d.estado!=='object'||d.estado===null)throw new Error('Datos inválidos');const c=cargar(id);if(!c)throw new Error('Perfil no encontrado');
  escribir(path.join(dir(id),'config.json'),{...CFG(),...d.config});let ch=[];
  if(c.pensumActivo){const a=c.datos.estado;ch=Object.keys({...a,...d.estado}).filter(k=>JSON.stringify(a[k])!==JSON.stringify(d.estado[k]));escribir(path.join(pd(id,c.pensumActivo),'estado.json'),{estado:d.estado,oficial:d.oficial||null})}
  log(id,ch.length?'estado':'config',ch.length?{cambios:ch.length,codigos:ch.slice(0,20)}:null)}
 // ---- historial de importaciones
 const importaciones=id=>leer(path.join(dir(id),'importaciones.json'),[]).v;
 function registrarImportacion(id,e){const l=importaciones(id);l.unshift({fecha:new Date().toISOString(),archivo:s(e&&e.archivo,200),tipo:s(e&&e.tipo,40),pid:s(e&&e.pid,20),aplicadas:+(e&&e.aplicadas)||0,nuevas:+(e&&e.nuevas)||0,cambiadas:+(e&&e.cambiadas)||0});
  escribir(path.join(dir(id),'importaciones.json'),l.slice(0,200));log(id,'importar',{archivo:s(e&&e.archivo,200),aplicadas:+(e&&e.aplicadas)||0})}
 // ---- copias de seguridad
 function respaldos(id){dir(id);const d=P('respaldos',id);return fs.existsSync(d)?fs.readdirSync(d).filter(x=>STAMP.test(x)).sort().reverse():[]}
 function respaldo(id){const d=dir(id);let t=Date.now(),st;do{st=fmt(t++)}while(fs.existsSync(P('respaldos',id,st)));const dest=P('respaldos',id,st);fs.mkdirSync(dest,{recursive:true});
  for(const f of ['perfil.json','config.json','equivalencias.json','importaciones.json'])if(fs.existsSync(path.join(d,f)))fs.copyFileSync(path.join(d,f),path.join(dest,f));
  if(fs.existsSync(path.join(d,'pensums')))fs.cpSync(path.join(d,'pensums'),path.join(dest,'pensums'),{recursive:true,filter:x=>!x.endsWith('.tmp')});
  respaldos(id).slice(KEEP).forEach(x=>fs.rmSync(P('respaldos',id,x),{recursive:true,force:true}));return st}
 function restaurar(id,st){if(!STAMP.test(st||''))throw new Error('Copia inválida');const src=P('respaldos',id,st);if(!fs.existsSync(src))throw new Error('Copia no encontrada');respaldo(id);const d=dir(id);
  fs.rmSync(path.join(d,'pensums'),{recursive:true,force:true});if(fs.existsSync(path.join(src,'pensums')))fs.cpSync(path.join(src,'pensums'),path.join(d,'pensums'),{recursive:true});
  for(const f of ['config.json','equivalencias.json','importaciones.json']){if(fs.existsSync(path.join(src,f)))escribir(path.join(d,f),JSON.parse(fs.readFileSync(path.join(src,f),'utf8')));else fs.rmSync(path.join(d,f),{force:true})}
  const bp=leer(path.join(src,'perfil.json'),null).v;setPerfil(id,{pensumActivo:bp&&bp.pensumActivo||null});log(id,'restaurar',{copia:st})}
 // ---- documentos
 function firma(f,ext){const fd=fs.openSync(f,'r'),b=Buffer.alloc(4096),n=fs.readSync(fd,b,0,4096,0);fs.closeSync(fd);const h=b.subarray(0,n);
  const v={'.pdf':()=>h.subarray(0,4).toString()==='%PDF','.png':()=>h[0]===0x89&&h.subarray(1,4).toString()==='PNG','.jpg':()=>h[0]===0xff&&h[1]===0xd8,'.jpeg':()=>h[0]===0xff&&h[1]===0xd8,
   '.xlsx':()=>h.subarray(0,2).toString()==='PK','.xls':()=>h[0]===0xd0&&h[1]===0xcf,'.csv':()=>!h.includes(0),'.txt':()=>!h.includes(0)}[ext];return !!v&&v()}
 function agregarDoc(id,cat,src){dir(id);if(!CATS.includes(cat))throw new Error('Categoría inválida');const ext=path.extname(src).toLowerCase();
  if(!EXT.has(ext))throw new Error('Tipo de archivo no permitido: '+(ext||'sin extensión'));const st=fs.statSync(src);
  if(!st.isFile())throw new Error('No es un archivo');if(st.size===0)throw new Error('El archivo está vacío');if(st.size>MAXDOC)throw new Error('El archivo supera 50 MB');
  if(!firma(src,ext))throw new Error('El contenido no corresponde a un archivo '+ext);
  const base=path.basename(src,ext).replace(/[^\w.\- ()áéíóúñÁÉÍÓÚÑ]/g,'_').slice(0,100)||'documento',d=P('perfiles',id,'documentos',cat);fs.mkdirSync(d,{recursive:true});
  let n=base+ext,k=1;while(fs.existsSync(path.join(d,n)))n=`${base} (${++k})${ext}`;fs.copyFileSync(src,path.join(d,n),fs.constants.COPYFILE_EXCL);log(id,'documento',{cat,archivo:n});return n}
 const documentos=id=>{dir(id);return CATS.map(c=>{const d=P('perfiles',id,'documentos',c);return{cat:c,files:fs.existsSync(d)?fs.readdirSync(d):[]}})};
 const carpetaDocs=id=>{const d=path.join(dir(id),'documentos');fs.mkdirSync(d,{recursive:true});return d};
 // ---- datos recuperables de la versión 1
 function recuperables(){if(!recDir||!fs.existsSync(recDir))return[];
  return fs.readdirSync(recDir).map(d=>{try{return{dir:d,...JSON.parse(fs.readFileSync(path.join(recDir,d,'meta.json'),'utf8'))}}catch(e){return null}}).filter(Boolean)}
 function cargarRecuperable(id,d){const r=recuperables().find(x=>x.dir===d);if(!r)throw new Error('Conjunto de datos no encontrado');respaldo(id);
  const b=path.join(recDir,d),pen=JSON.parse(fs.readFileSync(path.join(b,'pensum.json'),'utf8')),reg=JSON.parse(fs.readFileSync(path.join(b,'registro.json'),'utf8'));
  const pid=crearPensum(id,{...pen,nombre:r.nombre});escribir(path.join(pd(id,pid),'estado.json'),{estado:reg.estado||{},oficial:reg.oficial||null});setPerfil(id,{pensumActivo:pid});log(id,'recuperable',{dir:d,pid});return pid}
 function crearDesdeRecuperable(d,nombre){const r=recuperables().find(x=>x.dir===d);if(!r)throw new Error('Conjunto de datos no encontrado');
  const p=crear({...r,nombre});cargarRecuperable(p.id,d);const i=getIdx();i.activo=p.id;setIdx(i);return p}
 return{iniciar,listar,crear,editar,duplicar,archivar,eliminar,activar,cargar,guardarDatos,pensums,crearPensum,guardarPensum,leerPensum,activarPensum,duplicarPensum,eliminarPensum,equivalencias,guardarEquivalencias,importaciones,registrarImportacion,
  respaldo,respaldos,restaurar,agregarDoc,documentos,carpetaDocs,recuperables,cargarRecuperable,crearDesdeRecuperable,migrar,
  leerLog:id=>{try{return fs.readFileSync(path.join(dir(id),'cambios.log'),'utf8').trim().split('\n').map(l=>JSON.parse(l))}catch(e){return[]}}};
}
module.exports={crearAlmacen,CATS};
