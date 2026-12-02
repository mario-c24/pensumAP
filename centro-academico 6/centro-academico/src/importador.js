// Importación de récords de notas: lectura del texto, comparación con el pensum y aplicación de los cambios confirmados. Sin dependencias.
(function(r){
const PI={};
const nz=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const ORD=p=>{const m=/^R(\d)\s+(\d{4})$/.exec(p||'');return m?(+m[2])*10+(+m[1]):0};
PI.gradoAEstado=g=>{const x=String(g==null?'':g).trim().toUpperCase();return['A','B','C','D','P'].includes(x)?'aprobada':x==='F'?'reprobada':null};
// Agrupa los fragmentos de texto de un PDF (con posición x,y) en líneas legibles, de arriba hacia abajo.
PI.lineasDeItems=its=>{const rows=[];for(const it of its){const s=String(it.s!=null?it.s:it.str||'');if(!s.trim())continue;let q=rows.find(w=>Math.abs(w.y-it.y)<=2);if(!q){q={y:it.y,it:[]};rows.push(q)}q.it.push({x:it.x,s:s.trim()})}
 return rows.sort((a,b)=>b.y-a.y).map(q=>q.it.sort((a,b)=>a.x-b.x).map(i=>i.s).join('  '))};
const FILA=/^\s*(?:SEM\d+\s+)?([A-Z]{3})\s?(\d{3})\s+(.+?)\s+(\d+)\s+(\d+)(?:\s+(R\d\s+\d{4})\s+([A-Z]{1,3}))?\s*$/,INICIO=/^\s*(?:SEM\d+\s+)?[A-Z]{3}\s?\d{3}\s+\S/;
PI.parsearRecord=texto=>{const filas=[],noLeidas=[];let sinNota=0,tot=null,ind=null,ver=null,fecha=null,est=null;
 for(const ln of String(texto||'').split(/\r?\n/)){let m;
  if((m=/^\s*Total\s+(\d+)\s+(\d+)\s*$/.exec(ln)))tot={creditos:+m[1],puntos:+m[2]};
  if((m=/Índice General:\s*([\d.,]+)/i.exec(ln)))ind=parseFloat(m[1].replace(',','.'));
  if((m=/Versión:\s*([A-Za-z0-9\-]+)/.exec(ln))){ver=m[1];const n=/^\s*\d{4,}\s+(.+?)\s+Versión:/.exec(ln);if(n)est=n[1].trim()}
  if(!fecha&&(m=/(\d{1,2}\/\d{1,2}\/\d{4})/.exec(ln)))fecha=m[1];
  if(!INICIO.test(ln))continue;const f=FILA.exec(ln);
  if(!f){noLeidas.push(ln.trim());continue}
  if(!f[6]){if(+f[4]>0||+f[5]>0)noLeidas.push(ln.trim());else sinNota++;continue}
  filas.push({codigo:f[1]+f[2],nombre:f[3].trim(),creditos:+f[4],puntos:+f[5],periodo:f[6].replace(/\s+/,' '),nota:f[7],linea:ln.trim()})}
 return{reconocido:filas.length>=5,filas,sinNota,noLeidas,totales:tot,indice:ind,version:ver,fecha,estudiante:est}};
PI.evaluar=(it,estado)=>{it.actual=null;
 if(it.excluido){it.tipo='duplicado';it.sel=false;return}
 if(!it.estadoNuevo){it.tipo='incierto';it.sel=false;return}
 if(!it.destino){it.tipo='sinMatch';it.sel=false;return}
 const cur=(estado||{})[it.destino]||{};it.actual=cur;
 if(!cur.estado||cur.estado==='en curso'){it.tipo='nuevo';it.sel=true}
 else if(cur.estado===it.estadoNuevo&&cur.nota===it.f.nota&&(!cur.periodo||cur.periodo===it.f.periodo)){it.tipo='igual';it.sel=false}
 else{it.tipo='cambio';it.sel=false}};
PI.mismaVersion=(a,b)=>!a||!b||String(a).replace(/[^A-Za-z0-9]/g,'').toUpperCase()===String(b).replace(/[^A-Za-z0-9]/g,'').toUpperCase();
PI.analizar=(rec,pensum,estado)=>{const by={},byN={};pensum.asignaturas.forEach(c=>{by[c.codigo.replace(/\s+/g,'').toUpperCase()]=c.codigo;(byN[nz(c.nombre)]=byN[nz(c.nombre)]||[]).push(c.codigo)});
 const items=rec.filas.map((f,i)=>({i,f,estadoNuevo:PI.gradoAEstado(f.nota),destino:by[f.codigo.toUpperCase()]||((byN[nz(f.nombre)]||[]).length===1?byN[nz(f.nombre)][0]:null),excluido:false,sel:false,tipo:null,actual:null}));
 const g={};items.forEach(it=>{(g[it.destino||it.f.codigo]=g[it.destino||it.f.codigo]||[]).push(it)});
 Object.values(g).forEach(l=>{if(l.length>1){l.sort((a,b)=>ORD(a.f.periodo)-ORD(b.f.periodo)||a.i-b.i);l.slice(0,-1).forEach(it=>it.excluido=true)}});
 items.forEach(it=>PI.evaluar(it,estado));
 const adv=[],suma=rec.filas.reduce((s,f)=>s+f.creditos,0);
 if(rec.totales&&rec.totales.creditos!==suma)adv.push(`El documento informa ${rec.totales.creditos} créditos en total, pero las materias con calificación que leí suman ${suma}. Confirma la diferencia con tu universidad.`);
 if(!PI.mismaVersion(rec.version,pensum.version))adv.push(`El documento es de la versión ${rec.version} y el pensum activo es ${pensum.version}. Verifica que estás importando al pensum correcto.`);
 if(rec.noLeidas.length)adv.push(`No pude interpretar ${rec.noLeidas.length} línea(s): ${rec.noLeidas.slice(0,3).join(' | ')}${rec.noLeidas.length>3?' …':''}`);
 if(items.some(it=>it.tipo==='sinMatch'))adv.push('Hay materias que no encontré en el pensum: relaciónalas con la materia correcta o déjalas fuera.');
 adv.push('Interpreté las notas A, B, C, D y P como aprobadas y F como reprobada. Las notas que no reconozco quedan sin marcar.');
 return{items,advertencias:adv}};
PI.reasignar=(items,i,codigo,estado)=>{const it=items.find(x=>x.i===i);if(!it)return;it.destino=codigo||null;PI.evaluar(it,estado)};
PI.resumen=items=>{const R={nuevo:0,igual:0,cambio:0,sinMatch:0,incierto:0,duplicado:0};items.forEach(it=>R[it.tipo]++);return R};
PI.conflictos=items=>{const c={},d=[];items.filter(it=>it.sel&&it.destino).forEach(it=>{c[it.destino]=(c[it.destino]||0)+1;if(c[it.destino]===2)d.push(it.destino)});return d};
PI.aplicar=(items,estado)=>{const e={...estado};let n=0,c=0;for(const it of items){if(!it.sel||!it.destino||!it.estadoNuevo)continue;const prev=e[it.destino];
 e[it.destino]={...(prev||{}),estado:it.estadoNuevo,nota:it.f.nota,periodo:it.f.periodo};if(prev&&prev.estado&&prev.estado!=='en curso')c++;else n++}return{estado:e,nuevas:n,cambiadas:c}};
if(typeof module!=='undefined')module.exports=PI;else r.PI=PI;
})(typeof window!=='undefined'?window:globalThis);
