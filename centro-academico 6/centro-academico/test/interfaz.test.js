// Prueba de integración de la interfaz: ejecuta app.js con un DOM mínimo y el almacén real.
const assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path');
const{crearAlmacen,CATS}=require('../src/almacen'),raiz=fs.mkdtempSync(path.join(os.tmpdir(),'ui-'));
const A=crearAlmacen(raiz,path.join(__dirname,'..','datos_recuperables'));A.iniciar();
const el={},get=s=>el[s]||(el[s]={innerHTML:'',textContent:'',value:'',scrollTop:0,dataset:{}}),L={};let inputs=[];
global.window=global;global.E=require('../engine.js');global.module=undefined;global.matchMedia=()=>({matches:false});const alertas=[];global.alert=m=>alertas.push(m);global.PL=require('../src/pensum.js');global.PI=require('../src/importador.js');global.confirm=()=>true;
global.document={querySelector:get,querySelectorAll:()=>inputs,getElementById:s=>get('#'+s),documentElement:{dataset:{}},addEventListener:(t,f)=>L[t]=f};
const act=()=>A.listar().activo,W=f=>async(...a)=>({ok:true,v:await f(...a)});
global.api={init:W(()=>{const idx=A.listar();return{idx,actual:A.cargar(idx.activo),cats:CATS}}),save:W(d=>{A.guardarDatos(act(),d);return true}),'pf:crear':W(m=>A.crear(m)),'pf:editar':W((i,c)=>A.editar(i,c)),'pf:duplicar':W(i=>A.duplicar(i)),
 'pf:archivar':W((i,f)=>A.archivar(i,f)),'pf:eliminar':W((i,o)=>A.eliminar(i,{confirmado:o===true})),'pf:activar':W(i=>A.activar(i)),'rec:list':W(()=>A.recuperables()),'rec:cargar':W((i,d)=>A.cargarRecuperable(i,d)),'rec:crear':W((d,n)=>A.crearDesdeRecuperable(d,n)),
 docs:W(()=>A.documentos(act())),'resp:crear':W(()=>A.respaldo(act())),'resp:list':W(()=>A.respaldos(act())),'resp:rest':W(s=>{A.restaurar(act(),s);return true}),'pn:list':W(()=>A.pensums(act())),'pn:crear':W(d=>A.crearPensum(act(),d)),'pn:cargar':W(p=>A.leerPensum(act(),p)),'pn:guardar':W((p,x,r)=>A.guardarPensum(act(),x,p,{renombres:r})),'pn:activar':W(p=>A.activarPensum(act(),p)),'pn:duplicar':W(p=>A.duplicarPensum(act(),p)),'pn:eliminar':W((p,o)=>A.eliminarPensum(act(),p,{confirmado:o===true})),'pn:exportar':W(()=>true),'eq:list':W(()=>A.equivalencias(act())),'eq:guardar':W(l=>{A.guardarEquivalencias(act(),l);return true}),
 'imp:analizar':W((n,b,c)=>{const f=path.join(os.tmpdir(),'t-'+Date.now()+'-'+n);fs.writeFileSync(f,Buffer.from(b));try{const g=A.agregarDoc(act(),c,f),r=PI.parsearRecord(Buffer.from(b).toString('utf8'));return{guardado:g,rec:r.reconocido?r:null,mensaje:r.reconocido?'':'No reconocí el formato'}}finally{fs.rmSync(f,{force:true})}}),
 'imp:registrar':W(e=>A.registrarImportacion(act(),e)),'imp:list':W(()=>A.importaciones(act()))};
(0,eval)(fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8').replace(/\bconst /g,'var ').replace(/\nreload\(\);\s*$/,'\n'));
const main=()=>get('#main').innerHTML,vista=async v=>{S.view=v;render()},clic=async(k,d={})=>L.click({target:{closest:()=>({dataset:{act:k,...d}})}});
let n=0;const t=async(m,f)=>{await f();n++;console.log('ok -',m)};
(async()=>{
await reload();
await t('instalación en blanco: todas las secciones muestran un estado vacío útil',async()=>{for(const v of ['inicio','pensum','progreso','prereq','seleccion','plan','asistente','docs','config']){await vista(v);assert.ok(main().includes('Bienvenido')&&main().includes('Crear mi primer perfil'),v)}
 await vista('perfiles');assert.ok(main().includes('Todavía no hay perfiles'));assert.ok(!main().includes('Ingeniería Industrial · UCATECI')||main().includes('Datos recuperables'));assert.equal(S.p,null)});
await t('crear un perfil desde la interfaz',async()=>{await clic('pfNuevo');inputs=[{dataset:{f:'nombre'},value:'Ana'},{dataset:{f:'universidad'},value:'U1'}];await clic('pfGuardar');assert.equal(S.idx.perfiles.length,1);await vista('inicio');assert.ok(main().includes('Ana aún no tiene un pensum'))});
await t('cargar datos recuperables solo cuando el usuario lo decide',async()=>{await clic('recCargar',{dir:'ingenieria-industrial-ucateci'});await vista('inicio');assert.ok(main().includes('70 de 124')&&main().includes('145 de 256'));
 for(const v of ['pensum','progreso','prereq','seleccion','plan','asistente','docs','config','perfiles']){await vista(v);assert.ok(!/undefined|NaN/.test(main()),v)}});
await t('dos perfiles no se mezclan y se puede cambiar entre ellos',async()=>{await clic('pfNuevo');inputs=[{dataset:{f:'nombre'},value:'Beto'}];await clic('pfGuardar');const B=S.idx.perfiles.find(p=>p.nombre==='Beto');
 await L.change({target:{dataset:{perfil:''},value:B.id}});assert.equal(S.perfil.nombre,'Beto');await vista('inicio');assert.ok(main().includes('Beto aún no tiene'));
 const Ana=S.idx.perfiles.find(p=>p.nombre==='Ana');await L.change({target:{dataset:{perfil:''},value:Ana.id}});await vista('inicio');assert.ok(main().includes('70 de 124'))});
await t('la interfaz se adapta a un pensum de 3 períodos distinto al de 12',async()=>{const B=S.idx.perfiles.find(p=>p.nombre==='Beto');A.guardarPensum(B.id,{carrera:'Prueba',institucion:'U2',version:'v1',asignaturas:[
 {codigo:'A 1',nombre:'Uno',creditos:3,cuatrimestre:1,prerrequisitos:[]},{codigo:'B 1',nombre:'Dos',creditos:4,cuatrimestre:2,prerrequisitos:['A 1']},{codigo:'C 1',nombre:'Tres',creditos:2,cuatrimestre:3,prerrequisitos:['B 1']}]});
 await L.change({target:{dataset:{perfil:''},value:B.id}});assert.equal(S.nq,3);for(const v of ['inicio','pensum','progreso','prereq','seleccion','plan']){await vista(v);assert.ok(!/undefined|NaN/.test(main()),v)}
 await vista('prereq');assert.equal((main().match(/class="nd /g)||[]).length,3);await vista('plan');assert.ok(main().includes('3 cuatrimestres'))});
await t('copias de seguridad desde la interfaz',async()=>{await vista('config');await clic('respCrear');assert.ok(S.resp.length>=1);get('#rs').value=S.resp[0];await clic('respRest');assert.ok(main().includes('Copia restaurada'))});
await t('archivar y eliminar desde la interfaz',async()=>{const B=S.idx.perfiles.find(p=>p.nombre==='Beto');await clic('pfArch',{id:B.id});assert.equal(S.idx.perfiles.find(p=>p.id===B.id).archivado,true);await clic('pfDel',{id:B.id});assert.ok(!S.idx.perfiles.some(p=>p.id===B.id))});
await t('administrador: crear un pensum manual desde cero y agregarle asignaturas',async()=>{
 await clic('pfNuevo');inputs=[{dataset:{f:'nombre'},value:'Carla'}];await clic('pfGuardar');const C=S.idx.perfiles.find(p=>p.nombre==='Carla');await L.change({target:{dataset:{perfil:''},value:C.id}});assert.equal(S.p,null);
 await vista('pensum');assert.ok(main().includes('aún no tiene un pensum')&&main().includes('Crear un pensum'));
 await clic('pnNuevo');assert.equal(S.sub,'admin');assert.ok(main().includes('Nuevo pensum'));
 inputs=[{dataset:{pf:'nombre'},value:'Manual'},{dataset:{pf:'carrera'},value:'Derecho'},{dataset:{pf:'creditos_totales_documento'},value:'7'}];await clic('pnCrear');
 assert.equal(S.pns.length,1);assert.ok(main().includes('Manual')&&main().includes('0 asignaturas'));S.sub='estado';render();assert.ok(main().includes('no tiene asignaturas'));
 await clic('edAbrir',{pid:S.pns[0].pid});assert.ok(S.ed);inputs=[{dataset:{nv:'codigo'},value:'DER 1'},{dataset:{nv:'nombre'},value:'Introducción'},{dataset:{nv:'creditos'},value:'3'},{dataset:{nv:'cuatrimestre'},value:'1'},{dataset:{nv:'prerrequisitos'},value:''}];await clic('edAdd');inputs=[{dataset:{nv:'codigo'},value:'DER 2'},{dataset:{nv:'nombre'},value:'Civil'},{dataset:{nv:'creditos'},value:'4'},{dataset:{nv:'cuatrimestre'},value:'2'},{dataset:{nv:'prerrequisitos'},value:'DER 1'}];await clic('edAdd');
 assert.equal(S.ed.p.asignaturas.length,2);assert.ok(main().includes('Sin errores'));await clic('edGuardar');assert.equal(S.ed,null);assert.equal(S.p.asignaturas.length,2);
 S.sub='estado';for(const v of ['inicio','pensum','progreso','prereq','seleccion','plan','asistente']){await vista(v);assert.ok(!/undefined|NaN/.test(main()),v)}await vista('prereq');assert.equal((main().match(/class="nd /g)||[]).length,2)});
await t('el editor bloquea guardar con errores y los avisa; se corrige y guarda',async()=>{await clic('edAbrir',{pid:S.pns[0].pid});inputs=[{dataset:{nv:'codigo'},value:'DER 3'},{dataset:{nv:'nombre'},value:'Penal'},{dataset:{nv:'creditos'},value:'3'},{dataset:{nv:'cuatrimestre'},value:'3'},{dataset:{nv:'prerrequisitos'},value:'NOEXISTE'}];await clic('edAdd');assert.ok(main().includes('NOEXISTE no existe'));
 const n0=alertas.length;await clic('edGuardar');assert.ok(alertas.length>n0&&S.ed);await L.change({target:{dataset:{edc:'DER 3',edf:'prerrequisitos'},value:'DER 2'}});await clic('edGuardar');assert.equal(S.ed,null);assert.equal(S.p.asignaturas.length,3)});
await t('renombrar un código conserva el estado de la materia y actualiza los prerrequisitos',async()=>{await L.change({target:{dataset:{est:'DER 1'},value:'aprobada'}});assert.equal(S.d.estado['DER 1'].estado,'aprobada');
 await clic('edAbrir',{pid:S.pns[0].pid});await L.change({target:{dataset:{edc:'DER 1',edf:'codigo'},value:'DER 101'}});assert.deepEqual(S.ed.ren,{'DER 1':'DER 101'});await clic('edGuardar');
 assert.equal(S.d.estado['DER 101'].estado,'aprobada');assert.equal(S.d.estado['DER 1'],undefined);assert.deepEqual(S.p.asignaturas.find(c=>c.codigo==='DER 2').prerrequisitos,['DER 101'])});
await t('duplicar un pensum, compararlo y confirmar una equivalencia',async()=>{S.sub='admin';await clic('pnDup',{pid:S.pns[0].pid});assert.equal(S.pns.length,2);const dup=S.pns.find(p=>!p.activo);
 await clic('edAbrir',{pid:dup.pid});await L.change({target:{dataset:{edc:'DER 2',edf:'nombre'},value:'Derecho Civil'}});await clic('edGuardar');
 await vista('pensum');S.sub='admin';render();get('#ca').value=S.pns[0].pid;get('#cb').value=S.pns[1].pid;await clic('cmp');assert.equal(S.cmp.r.resumen.iguales,2);assert.equal(S.cmp.r.resumen.similares,1);
 await clic('eqSet',{a:'DER 2',b:'DER 2',e:'confirmada'});assert.equal(S.cmp.eq.length,1);assert.equal((await api['eq:list']()).v.length,1);assert.ok(main().includes('confirmada'))});
await t('eliminar un pensum pide confirmación y deja el otro activo',async()=>{const d=S.pns.find(p=>!p.activo);await clic('pnDel',{pid:d.pid});assert.equal(S.pns.length,1);assert.equal(S.pns[0].activo,true);assert.equal((await api['eq:list']()).v.length,0)});
const REC=fs.readFileSync(path.join(__dirname,'fixtures','record_graduaweb.txt'));const arch=(n,b)=>({name:n,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)});
await t('importar el récord: sin pensum se avisa; con pensum se marcan las 70 materias con sus notas tras la revisión',async()=>{
 await clic('pfNuevo');inputs=[{dataset:{f:'nombre'},value:'Dani'}];await clic('pfGuardar');const D=S.idx.perfiles.find(p=>p.nombre==='Dani');await L.change({target:{dataset:{perfil:''},value:D.id}});
 await vista('docs');assert.ok(main().includes('Importar récord de notas'));const n0=alertas.length;await L.change({target:{id:'fil',dataset:{},files:[arch('record.txt',REC)],value:''}});assert.ok(alertas.length>n0&&S.imp===null);
 A.guardarPensum(D.id,require('../datos_recuperables/ingenieria-industrial-ucateci/pensum.json'));await L.change({target:{dataset:{perfil:''},value:D.id}});await vista('docs');
 await L.change({target:{id:'fil',dataset:{},files:[arch('record.txt',REC)],value:''}});assert.ok(S.imp);assert.ok(main().includes('Revisión del récord')&&main().includes('ESTUDIANTE DE PRUEBA')&&main().includes('Materias nuevas'));
 assert.equal(PI.resumen(S.imp.items).nuevo,70);assert.ok(main().includes('Aplicar 70 cambio'));assert.equal(Object.keys(S.d.estado).length,0);
 await clic('impApply');assert.equal(S.imp,null);assert.equal(E.stats(S.g,S.d.estado).credAprob,145);assert.equal(S.d.estado['CIM 001'].nota,'A');assert.equal(S.d.oficial.creditos,151);
 assert.equal((await api['imp:list']()).v.length,1);assert.ok(main().includes('Listo: 70'));assert.ok(S.docs.find(c=>c.cat==='Récord de notas').files.length===1);
 await vista('progreso');assert.ok(main().includes('informa 151 créditos'));await vista('inicio');assert.ok(main().includes('70 de 124'))});
await t('volver a importar el mismo récord no duplica ni cambia nada; los cambios nunca se marcan solos',async()=>{await vista('docs');await L.change({target:{id:'fil',dataset:{},files:[arch('record.txt',REC)],value:''}});
 assert.equal(PI.resumen(S.imp.items).igual,70);const n0=alertas.length;await clic('impApply');assert.ok(alertas.length>n0&&S.imp);await clic('impCancel');assert.equal(S.imp,null);
 S.d.estado['CIM 001'].nota='C';await L.change({target:{id:'fil',dataset:{},files:[arch('record.txt',REC)],value:''}});const it=S.imp.items.find(x=>x.f.codigo==='CIM001');assert.equal(it.tipo,'cambio');assert.equal(it.sel,false);
 const n1=alertas.length;await clic('impApply');assert.ok(alertas.length>n1&&S.imp);assert.equal(S.d.estado['CIM 001'].nota,'C');S.imp=null});
await t('arrastrar y soltar un archivo abre la misma revisión',async()=>{await vista('docs');S.d.estado={};let ev=false;await L.drop({preventDefault(){ev=true},dataTransfer:{files:[arch('otro.csv',REC)]}});assert.ok(ev&&S.imp);assert.equal(PI.resumen(S.imp.items).nuevo,70);S.imp=null});
await t('un documento que no es un récord se guarda pero no se interpreta',async()=>{await vista('docs');await L.change({target:{id:'fil',dataset:{},files:[arch('nota.txt',Buffer.from('hola, esto no es un récord'))],value:''}});assert.equal(S.imp,null);assert.ok(main().includes('No reconocí'))});
console.log(n+' pruebas de interfaz correctas');fs.rmSync(raiz,{recursive:true,force:true});
})().catch(e=>{console.error(e);process.exit(1)});
