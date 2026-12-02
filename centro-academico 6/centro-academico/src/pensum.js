// Operaciones puras sobre un pensum: validar, editar, períodos, exportar y comparar. Sin dependencias.
(function(r){
const PL={};
const nz=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const num=v=>{const n=Number(v);return isFinite(n)?n:0};
PL.clonar=p=>JSON.parse(JSON.stringify(p));
PL.periodos=p=>Math.max(0,p.numPeriodos||0,...(p.asignaturas||[]).map(c=>c.cuatrimestre||0));
PL.validar=p=>{const A=p.asignaturas||[],err=[],adv=[],by={};
 A.forEach((c,i)=>{const k=String(c.codigo||'').trim();if(!k)err.push(`Fila ${i+1}: falta el código`);else if(by[k])err.push(`Código duplicado: ${k}`);else by[k]=c;
  const e=k||`Fila ${i+1}`;if(!String(c.nombre||'').trim())err.push(`${e}: falta el nombre`);if(!(Number(c.creditos)>=0))err.push(`${e}: créditos inválidos`);if(!(c.cuatrimestre>=1))err.push(`${e}: período inválido`)});
 A.forEach(c=>(c.prerrequisitos||[]).forEach(q=>{if(q===c.codigo)err.push(`${c.codigo} se exige a sí misma`);else if(!by[q])err.push(`${c.codigo}: el prerrequisito ${q} no existe en el pensum`);
  else if(by[q].cuatrimestre>=c.cuatrimestre)adv.push(`${c.codigo} (período ${c.cuatrimestre}) exige ${q}, que está en el período ${by[q].cuatrimestre}`)}));
 const ind={},sig={};Object.keys(by).forEach(k=>{ind[k]=0;sig[k]=[]});
 A.forEach(c=>(c.prerrequisitos||[]).forEach(q=>{if(by[q]&&q!==c.codigo&&by[c.codigo]===c){ind[c.codigo]++;sig[q].push(c.codigo)}}));
 const cola=Object.keys(ind).filter(k=>!ind[k]);let n=0;while(cola.length){const k=cola.pop();n++;sig[k].forEach(x=>{if(--ind[x]===0)cola.push(x)})}
 if(n<Object.keys(ind).length)err.push('Hay un ciclo de prerrequisitos entre: '+Object.keys(ind).filter(k=>ind[k]>0).join(', '));
 const tot=A.reduce((s,c)=>s+num(c.creditos),0);if(p.creditos_totales_documento&&p.creditos_totales_documento!==tot)adv.push(`Los créditos declarados (${p.creditos_totales_documento}) no coinciden con la suma de las asignaturas (${tot})`);
 return{errores:err,advertencias:adv,creditos:tot}};
PL.agregar=(p,a)=>{const q=PL.clonar(p);q.asignaturas.push({codigo:String(a.codigo||'').trim(),nombre:String(a.nombre||'').trim(),creditos:Math.max(0,num(a.creditos)),cuatrimestre:Math.max(1,Math.floor(num(a.cuatrimestre))||1),prerrequisitos:PL.prereqs(a.prerrequisitos)});return q};
PL.prereqs=v=>[...new Set((Array.isArray(v)?v:String(v==null?'':v).split(/[,;\n]+/)).map(s=>String(s).trim()).filter(Boolean))];
PL.editar=(p,cod,c)=>{const q=PL.clonar(p),a=q.asignaturas.find(x=>x.codigo===cod);if(!a)throw new Error('Asignatura no encontrada');
 if(c.codigo!==undefined){const n=String(c.codigo).trim();if(!n)throw new Error('El código no puede quedar vacío');
  if(n!==cod){if(q.asignaturas.some(x=>x.codigo===n))throw new Error('Ya existe una asignatura con el código '+n);q.asignaturas.forEach(x=>{x.prerrequisitos=(x.prerrequisitos||[]).map(y=>y===cod?n:y)});a.codigo=n}}
 if(c.nombre!==undefined)a.nombre=String(c.nombre).trim();if(c.creditos!==undefined)a.creditos=Math.max(0,num(c.creditos));
 if(c.cuatrimestre!==undefined)a.cuatrimestre=Math.max(1,Math.floor(num(c.cuatrimestre))||1);if(c.prerrequisitos!==undefined)a.prerrequisitos=PL.prereqs(c.prerrequisitos);return q};
PL.eliminar=(p,cod)=>{const q=PL.clonar(p),af=[];if(!q.asignaturas.some(x=>x.codigo===cod))throw new Error('Asignatura no encontrada');
 q.asignaturas=q.asignaturas.filter(x=>x.codigo!==cod);q.asignaturas.forEach(x=>{if((x.prerrequisitos||[]).includes(cod)){x.prerrequisitos=x.prerrequisitos.filter(y=>y!==cod);af.push(x.codigo)}});return{pensum:q,afectadas:af}};
PL.mover=(p,cod,n)=>PL.editar(p,cod,{cuatrimestre:n});
PL.agregarPeriodo=p=>{const q=PL.clonar(p);q.numPeriodos=PL.periodos(p)+1;return q};
PL.eliminarPeriodo=(p,n)=>{if(p.asignaturas.some(c=>c.cuatrimestre===n))throw new Error('El período '+n+' tiene asignaturas: muévelas o elimínalas primero');
 const q=PL.clonar(p);q.asignaturas.forEach(c=>{if(c.cuatrimestre>n)c.cuatrimestre--});q.numPeriodos=Math.max(0,PL.periodos(p)-1);return q};
PL.aCsv=p=>{const q=v=>`"${String(v==null?'':v).replace(/"/g,'""')}"`;return 'sep=,\n'+[['Código','Asignatura','Créditos','Período','Prerrequisitos'],...p.asignaturas.map(c=>[c.codigo,c.nombre,c.creditos,c.cuatrimestre,(c.prerrequisitos||[]).join('; ')])].map(f=>f.map(q).join(',')).join('\n')};
const STOP=new Set(['de','del','la','el','los','las','y','e','a','en','para','con']),lab=s=>/^lab(oratorio)?\b/.test(nz(s)),tok=s=>new Set(nz(s).split(' ').filter(t=>t&&!STOP.has(t)&&t!=='lab'&&t!=='laboratorio'));
const jac=(a,b)=>{let i=0;a.forEach(x=>{if(b.has(x))i++});return i/(a.size+b.size-i||1)};
PL.comparar=(a,b)=>{const A=a.asignaturas,B=b.asignaturas,pares=[],uA=new Set(),uB=new Set();
 const dif=(x,y)=>{const d=[];if(num(x.creditos)!==num(y.creditos))d.push(`créditos ${x.creditos} / ${y.creditos}`);if(x.cuatrimestre!==y.cuatrimestre)d.push(`período ${x.cuatrimestre} / ${y.cuatrimestre}`);return d};
 const par=(x,y,tipo,score)=>{pares.push({a:x.codigo,b:y.codigo,nombreA:x.nombre,nombreB:y.nombre,tipo,score:Math.round(score*100)/100,difs:dif(x,y)});uA.add(x.codigo);uB.add(y.codigo)};
 const bC=new Map(B.map(c=>[c.codigo,c]));A.forEach(x=>{const y=bC.get(x.codigo);if(y&&nz(x.nombre)===nz(y.nombre))par(x,y,'igual',1)});
 const bN={};B.forEach(c=>{if(!uB.has(c.codigo))(bN[nz(c.nombre)]=bN[nz(c.nombre)]||[]).push(c)});
 A.forEach(x=>{if(uA.has(x.codigo))return;const y=(bN[nz(x.nombre)]||[]).find(c=>!uB.has(c.codigo));if(y)par(x,y,'mismoNombre',0.95)});
 const cand=[];A.forEach(x=>{if(uA.has(x.codigo))return;const tx=tok(x.nombre);B.forEach(y=>{if(uB.has(y.codigo)||lab(x.nombre)!==lab(y.nombre))return;
  const s=Math.min(1,jac(tx,tok(y.nombre))+(num(x.creditos)===num(y.creditos)?0.1:0));if(s>=0.595)cand.push([s,x,y])})});
 cand.sort((p,q)=>q[0]-p[0]).forEach(([s,x,y])=>{if(!uA.has(x.codigo)&&!uB.has(y.codigo))par(x,y,'similar',s)});
 const soloA=A.filter(c=>!uA.has(c.codigo)).map(c=>c.codigo),soloB=B.filter(c=>!uB.has(c.codigo)).map(c=>c.codigo),n=t=>pares.filter(p=>p.tipo===t).length,sum=l=>l.reduce((s,c)=>s+num(c.creditos),0);
 return{pares,soloA,soloB,resumen:{iguales:n('igual'),mismoNombre:n('mismoNombre'),similares:n('similar'),soloA:soloA.length,soloB:soloB.length,creditosA:sum(A),creditosB:sum(B)}}};
if(typeof module!=='undefined')module.exports=PL;else r.PL=PL;
})(typeof window!=='undefined'?window:globalThis);
