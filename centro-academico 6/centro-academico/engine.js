(function(r){
const E={};
E.build=p=>{const by={},succ={};p.asignaturas.forEach(c=>{by[c.codigo]=c;succ[c.codigo]=[]});
 p.asignaturas.forEach(c=>c.prerrequisitos.forEach(x=>succ[x].push(c.codigo)));
 const memo={};const total=k=>{if(memo[k])return memo[k];const s=new Set();succ[k].forEach(x=>{s.add(x);total(x).forEach(y=>s.add(y))});return memo[k]=s};
 return{p,by,succ,list:p.asignaturas,total}};
E.desbloquea=(g,k)=>g.total(k).size;
const ok=(st,k,assume)=>{const e=(st[k]||{}).estado;return e==='aprobada'||(assume&&e==='en curso')};
E.faltan=(g,st,k,assume)=>g.by[k].prerrequisitos.filter(p=>!ok(st,p,assume));
E.estado=(g,st,k)=>{const e=(st[k]||{}).estado;return e||(E.faltan(g,st,k).length?'pendiente':'habilitada')};
E.disponible=(g,st,k,assume)=>{const e=(st[k]||{}).estado;return e!=='aprobada'&&e!=='en curso'&&E.faltan(g,st,k,assume).length===0};
E.ancestros=(g,k,s=new Set())=>{g.by[k].prerrequisitos.forEach(p=>{if(!s.has(p)){s.add(p);E.ancestros(g,p,s)}});return s};
E.stats=(g,st)=>{let a=0,ca=0,ct=0;const cnt={};
 g.list.forEach(c=>{ct+=c.creditos;if((st[c.codigo]||{}).estado==='aprobada'){a++;ca+=c.creditos}const e=E.estado(g,st,c.codigo);cnt[e]=(cnt[e]||0)+1});
 return{aprobadas:a,total:g.list.length,faltan:g.list.length-a,credAprob:ca,credTotal:ct,credFaltan:ct-ca,pct:ct?Math.round(1000*ca/ct)/10:0,cnt}};
E.plan=(g,st,o)=>{const{maxCred=22,maxCursos=99,modo='desbloqueo',assume=true}=o||{};
 const c=g.list.filter(x=>E.disponible(g,st,x.codigo,assume));
 const key=x=>modo==='orden'?[x.cuatrimestre,-E.desbloquea(g,x.codigo)]:[-E.desbloquea(g,x.codigo),x.cuatrimestre];
 c.sort((a,b)=>{const A=key(a),B=key(b);return A[0]-B[0]||A[1]-B[1]||a.codigo.localeCompare(b.codigo)});
 const picks=[];let cr=0;
 for(const x of c){if(picks.length>=maxCursos)break;if(cr+x.creditos>maxCred)continue;picks.push(x);cr+=x.creditos}
 return{creditos:cr,disponibles:c.length,picks:picks.map(x=>{const n=E.desbloquea(g,x.codigo),d=g.succ[x.codigo].length;
  return{...x,desbloquea:n,porque:'Prerrequisitos cumplidos. '+(n?`Si la apruebas desbloqueas ${n} asignatura${n>1?'s':''} (${d} de forma directa). `:'No desbloquea otras asignaturas (es de cierre). ')+`Está en el cuatrimestre ${x.cuatrimestre} del pensum.`}})}};
E.proyectar=(g,st,o)=>{const s2=JSON.parse(JSON.stringify(st));
 Object.keys(s2).forEach(k=>{if(s2[k].estado==='en curso')s2[k].estado='aprobada'});
 const periodos=[];
 for(let i=0;i<30;i++){const p=E.plan(g,s2,{...o,assume:true});if(!p.picks.length)break;periodos.push(p);p.picks.forEach(x=>{s2[x.codigo]={estado:'aprobada'}})}
 return{periodos,sinProgramar:g.list.filter(x=>(s2[x.codigo]||{}).estado!=='aprobada')}};
const PT={A:4,B:3,C:2,D:1,F:0};
E.indice=(g,st)=>{let p=0,c=0;g.list.forEach(x=>{const o=st[x.codigo]||{};if(o.estado==='aprobada'&&PT[o.nota]!==undefined&&x.creditos){p+=PT[o.nota]*x.creditos;c+=x.creditos}});return{indice:c?Math.round(1000*p/c)/1000:null,creditos:c,puntos:p}};
E.completar=(g,st,q)=>{const ok=k=>(st[k]||{}).estado==='aprobada',Q=g.list.filter(c=>c.cuatrimestre===q),prev=new Set();
 Q.forEach(c=>E.ancestros(g,c.codigo).forEach(k=>{if(!ok(k)&&g.by[k].cuatrimestre!==q)prev.add(k)}));
 return{marcar:Q.filter(c=>!ok(c.codigo)).map(c=>c.codigo),previas:[...prev]}};
const nz=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const L=(g,a)=>a.map(k=>k+' '+g.by[k].nombre);
E.encontrar=(g,t)=>{const m=t.match(/([A-Za-z]{3})\s*-?\s*(\d{3})/);if(m){const k=m[1].toUpperCase()+' '+m[2];if(g.by[k])return k}
 const T=nz(t);let best=null,bl=0;g.list.forEach(c=>{const n=nz(c.nombre).replace(/\s*\(iin\)/,'');
  if(new RegExp('(^|[^a-z0-9])'+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^a-z0-9]|$)').test(T)&&n.length>bl){best=c;bl=n.length}});return best&&best.codigo};
E.minCuatrimestres=(g,st)=>{const d={};let mx=0;[...g.list].sort((a,b)=>a.cuatrimestre-b.cuatrimestre).forEach(c=>{if((st[c.codigo]||{}).estado==='aprobada')return;
 d[c.codigo]=1+Math.max(0,...c.prerrequisitos.filter(p=>d[p]).map(p=>d[p]));mx=Math.max(mx,d[c.codigo])});return mx};
E.asistente=(g,st,txt,o,d)=>{const T=nz(txt),k=E.encontrar(g,txt),s=E.stats(g,st),has=(...w)=>w.some(x=>T.includes(x)),op={...o,assume:true},aviso=`Uso el máximo de ${op.maxCred||22} créditos por cuatrimestre que configuraste; no conozco la regla de tu universidad.`;
 if(k){const c=g.by[k],f=E.faltan(g,st,k),dir=g.succ[k],n=E.desbloquea(g,k);
  if(has('desbloque','abre','habilita'))return `${k} ${c.nombre}: al aprobarla desbloqueas directamente ${dir.length} materia(s)${dir.length?': '+L(g,dir).join('; '):''}. En total, ${n} materia(s) dependen de ella.`;
  if((st[k]||{}).estado==='aprobada')return `${k} ${c.nombre} ya está aprobada${st[k].nota?' con nota '+st[k].nota:''}.`;
  if(!f.length)return `Sí puedes cursar ${k} ${c.nombre}: cumples todos sus prerrequisitos${c.prerrequisitos.length?' ('+c.prerrequisitos.join(', ')+')':''}. Al aprobarla desbloqueas ${n} materia(s).`;
  const cad=[...E.ancestros(g,k)].filter(x=>(st[x]||{}).estado!=='aprobada').sort((a,b)=>g.by[a].cuatrimestre-g.by[b].cuatrimestre);
  return `Todavía no puedes cursar ${k} ${c.nombre}. Te falta aprobar: ${L(g,f).join('; ')}.\nTodo lo que debes aprobar antes (en orden del pensum): ${L(g,cad).join('; ')}.`}
 if(has('credito'))return `Has completado ${s.credAprob} de ${s.credTotal} créditos (${s.pct}%). Te faltan ${s.credFaltan} créditos para completar el pensum.`;
 if(has('indice','promedio')){const i=E.indice(g,st);return i.indice===null?'Aún no hay notas en letra registradas para calcular el índice.':`Con las notas registradas, tu índice es ${i.indice.toFixed(2)} (${i.creditos} créditos, ${i.puntos} puntos).`+(d&&d.oficial?` ${d.oficial.fuente||'El documento importado'} informa ${d.oficial.indice} (${d.oficial.fecha}).`:'')}
 if(has('organiz','ruta','terminar','graduar','proyecc')||/\bano\b/.test(T)){const r=E.proyectar(g,st,op),n=/\bano\b/.test(T)?3:Math.min(4,r.periodos.length);
  return `Plan para los próximos ${n} cuatrimestres. ${aviso}\n\n`+r.periodos.slice(0,n).map((p,i)=>`Cuatrimestre ${i+1} (${p.creditos} créditos): `+p.picks.map(x=>x.codigo+' '+x.nombre).join('; ')).join('\n\n')+`\n\nCon ese ritmo terminarías en ${r.periodos.length} cuatrimestres${r.sinProgramar.length?`, y quedarían ${r.sinProgramar.length} materias sin poder programarse con ese límite`:''}. Por la cadena de prerrequisitos, no se puede en menos de ${E.minCuatrimestres(g,st)}.`}
 if(has('priori','primero','retras')){const p=E.plan(g,st,{...op,modo:'desbloqueo'});
  return `Prioriza las que más materias desbloquean:\n`+p.picks.filter(x=>x.desbloquea).slice(0,6).map(x=>`• ${x.codigo} ${x.nombre}: desbloquea ${x.desbloquea}`).join('\n')+`\n\nPor la cadena de prerrequisitos necesitas al menos ${E.minCuatrimestres(g,st)} cuatrimestres más, así que retrasar estas materias alarga tu carrera.`}
 if(has('falta','pendiente','quedan')){const by={};g.list.filter(c=>(st[c.codigo]||{}).estado!=='aprobada').forEach(c=>(by[c.cuatrimestre]=by[c.cuatrimestre]||[]).push(c.codigo+' '+c.nombre));
  return `Te faltan ${s.faltan} asignaturas (${s.credFaltan} créditos):\n`+Object.keys(by).map(q=>`Cuatrimestre ${q}: ${by[q].join('; ')}`).join('\n')}
 if(has('seleccion','cursar','inscrib','disponible','proximo','tomar')){const p=E.plan(g,st,op);
  return `Puedes inscribir ${p.disponibles} materias. Propuesta de ${p.creditos} créditos:\n`+p.picks.map(x=>`• ${x.codigo} ${x.nombre} (${x.creditos} cr)${x.desbloquea?' — desbloquea '+x.desbloquea:''}`).join('\n')+`\n\n${aviso}`}
 if(has('por que','no puedo'))return 'Dime el código o el nombre de la materia, por ejemplo: ¿Por qué no puedo cursar IIN 148?';
 return 'Puedo responder con los datos de tu pensum y tu progreso: qué materias te faltan, cuáles puedes seleccionar, cuántos créditos te faltan, qué priorizar, cómo organizar tu próximo año, por qué no puedes cursar una materia (con su código) o qué desbloqueas al aprobarla.'};
if(typeof module!=='undefined')module.exports=E;else r.E=E;
})(typeof window!=='undefined'?window:globalThis);
