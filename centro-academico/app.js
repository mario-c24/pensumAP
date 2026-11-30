const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const V=[['inicio','Inicio'],['pensum','Mi pensum'],['progreso','Progreso académico'],['prereq','Prerrequisitos'],['seleccion','Selección de materias'],['plan','Planificación de cuatrimestres'],['docs','Documentos'],['asistente','Asistente'],['config','Configuración']];
const S={chat:[],view:'inicio',sel:'',modo:'desbloqueo',docs:[],cats:[],cat:'',msg:''};
const st=()=>S.d.estado,cfg=()=>S.d.config,save=()=>api.save(S.d);
const opts=()=>({maxCred:+cfg().maxCred||22,maxCursos:+cfg().maxCursos||99,modo:S.modo,assume:true});
const bd=e=>`<span class="b ${e.replace(' ','-')}">${e}</span>`,kpi=(t,v)=>`<div class="card kpi"><span class=mu>${t}</span><b>${v}</b></div>`;
const nm=k=>`${k} ${esc(S.g.by[k].nombre)}`;
const ring=p=>{const c=2*Math.PI*52;return`<svg width=120 height=120 viewBox="0 0 120 120"><circle cx=60 cy=60 r=52 stroke="var(--bd)"/><circle cx=60 cy=60 r=52 stroke="var(--ok)" stroke-linecap=round stroke-dasharray="${c*p/100} ${c}" transform="rotate(-90 60 60)"/></svg>`};
const csvText=rows=>'sep=,\n'+rows.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\n');

function vInicio(){const s=E.stats(S.g,st()),p=E.plan(S.g,st(),opts());
 const top=S.g.list.filter(c=>E.estado(S.g,st(),c.codigo)!=='aprobada').sort((a,b)=>E.desbloquea(S.g,b.codigo)-E.desbloquea(S.g,a.codigo)).slice(0,4);
 return`<h1>Inicio</h1><div class=grid><div class="card ring">${ring(s.pct)}<div><b>${s.pct}%</b><br><span class=mu>de la carrera</span></div></div>${kpi('Créditos completados',s.credAprob+' de '+s.credTotal)}${kpi('Créditos pendientes',s.credFaltan)}${kpi('Materias aprobadas',s.aprobadas+' de '+s.total)}${kpi('Materias pendientes',s.faltan)}${kpi('Disponibles para inscribir',p.disponibles)}</div>
 <div class=two><div class=card><h2>Próximo cuatrimestre recomendado</h2>${p.picks.length?`<p class=mu>${p.picks.length} materias, ${p.creditos} créditos (máximo configurado: ${cfg().maxCred})</p>`+p.picks.map(x=>`<div class=row><span>${nm(x.codigo)}</span><span class=mu>${x.creditos} cr</span></div>`).join(''):'<p class=mu>No hay materias disponibles. Marca tus materias aprobadas en Mi pensum.</p>'}</div>
 <div class=card><h2>Próximos objetivos</h2><p class=mu>Materias pendientes que más desbloquean</p>${top.map(c=>`<div class=row><span>${nm(c.codigo)}</span><span class=mu>desbloquea ${E.desbloquea(S.g,c.codigo)}</span></div>`).join('')}</div></div>`}

function row(c){const x=st()[c.codigo]||{},e=E.estado(S.g,st(),c.codigo),f=E.faltan(S.g,st(),c.codigo);
 return`<tr><td>${c.codigo}</td><td>${esc(c.nombre)}</td><td>${c.creditos}</td><td>${bd(e)} <select data-est="${c.codigo}">${[['','Automático'],['en curso','En curso'],['aprobada','Aprobada'],['reprobada','Reprobada'],['retirada','Retirada']].map(([v,t])=>`<option value="${v}" ${v===(x.estado||'')?'selected':''}>${t}</option>`).join('')}</select></td><td><input class=n type=text maxlength=5 data-nota="${c.codigo}" value="${x.nota??''}" placeholder="A, B…"> <span class=mu>${x.periodo||''}</span></td><td class=mu>${c.requiere_bachillerato?'Bachillerato':c.prerrequisitos.map(p=>`<span class="${f.includes(p)?'miss':''}">${p}</span>`).join(' ')}</td></tr>`}
function vPensum(){let h=`<h1>Mi pensum</h1><div class="card warn"><h2>Datos por confirmar</h2>${S.p.pendientes_de_confirmar.map(t=>`<div class=row><span>${esc(t)}</span></div>`).join('')}</div><div class=bar><button data-act=csvPensum>Exportar CSV</button></div>`;
 for(let q=1;q<=12;q++){const L=S.g.list.filter(c=>c.cuatrimestre===q);h+=`<div class=card><div class=bar><h2 style="margin:0;flex:1">Cuatrimestre ${q} <span class=mu>(${L.reduce((a,c)=>a+c.creditos,0)} créditos)</span> ${L.every(c=>(st()[c.codigo]||{}).estado==='aprobada')?bd('aprobada'):''}</h2><button data-act=qOk data-q=${q}>Marcar cuatrimestre completo como aprobado</button><button data-act=qUndo data-q=${q}>Quitar aprobación</button></div><table><tr><th>Código</th><th>Asignatura</th><th>Cr</th><th>Estado</th><th>Nota</th><th>Prerrequisitos</th></tr>${L.map(row).join('')}</table></div>`}return h}

function vProgreso(){const s=E.stats(S.g,st());let h=`<h1>Progreso académico</h1><div class=grid>${kpi('Avance',s.pct+'%')}${Object.entries(s.cnt).map(([k,v])=>kpi(k[0].toUpperCase()+k.slice(1),v)).join('')}</div><div class=card><h2>Créditos por cuatrimestre</h2>`;
 for(let q=1;q<=12;q++){const L=S.g.list.filter(c=>c.cuatrimestre===q),t=L.reduce((a,c)=>a+c.creditos,0),d=L.filter(c=>(st()[c.codigo]||{}).estado==='aprobada').reduce((a,c)=>a+c.creditos,0);
  h+=`<div class=row><span style="width:120px">Cuatrimestre ${q}</span><div class=pb style="flex:1;align-self:center"><i style="width:${100*d/t}%"></i></div><span class=mu style="width:70px;text-align:right">${d}/${t}</span></div>`}
 const ix=E.indice(S.g,st());h+=`</div><div class=card><h2>Índice académico</h2>${ix.indice===null?'<p class=mu>Registra tus notas en letra (A, B, C, D) para calcularlo.</p>':`<b style="font-size:24px">${ix.indice.toFixed(2)}</b> <span class=mu>calculado con ${ix.creditos} créditos y ${ix.puntos} puntos (A=4, B=3, C=2, D=1)</span>`}${S.d.oficial?`<p class=mu>GraduaWeb (${S.d.oficial.fecha}) informa ${S.d.oficial.creditos} créditos e índice ${S.d.oficial.indice}. Si no coincide con lo calculado aquí, confirma la diferencia en Registro: puede haber créditos convalidados o reglas de cálculo que el reporte no detalla.</p>`:''}`;
 return h+'</div>'}

function vPrereq(){const c=S.g.by[S.sel];let h=`<h1>Prerrequisitos</h1><div class=card><input list=dl id=selc placeholder="Código, por ejemplo IIN 081" value="${esc(S.sel)}" size=26><datalist id=dl>${S.g.list.map(x=>`<option value="${x.codigo}">${esc(x.nombre)}</option>`).join('')}</datalist></div>`;
 if(S.sel&&!c)h+='<div class="card warn">No existe esa asignatura en el pensum.</div>';
 if(c){const f=E.faltan(S.g,st(),c.codigo),anc=[...E.ancestros(S.g,c.codigo)].filter(k=>(st()[k]||{}).estado!=='aprobada').sort((a,b)=>S.g.by[a].cuatrimestre-S.g.by[b].cuatrimestre),dir=S.g.succ[c.codigo];
  h+=`<div class=card><h2>${nm(c.codigo)} ${bd(E.estado(S.g,st(),c.codigo))}</h2>${f.length?`<p>Todavía no puedes cursarla. Te falta aprobar: ${f.map(k=>`<b class=miss>${nm(k)}</b>`).join(', ')}.</p>`:'<p>Cumples todos sus prerrequisitos.</p>'}
  ${anc.length?`<p class=mu>Todo lo que debes aprobar antes, en orden del pensum:</p>${anc.map(k=>`<div class=row><span>${nm(k)}</span><span class=mu>cuat. ${S.g.by[k].cuatrimestre}</span></div>`).join('')}`:''}
  <p>Al aprobarla desbloqueas directamente ${dir.length} materia${dir.length==1?'':'s'} y ${E.desbloquea(S.g,c.codigo)} en total.</p>${dir.map(k=>`<div class=row><span>${nm(k)}</span></div>`).join('')}</div>`}
 const bl=S.g.list.filter(x=>E.estado(S.g,st(),x.codigo)==='pendiente');
 return h+mapa()+`<div class=card><h2>Materias bloqueadas (${bl.length})</h2><table>${bl.slice(0,60).map(x=>`<tr><td>${nm(x.codigo)}</td><td class=mu>falta: ${E.faltan(S.g,st(),x.codigo).join(', ')}</td></tr>`).join('')}</table>${bl.length>60?'<p class=mu>Se muestran las primeras 60.</p>':''}</div>`}

function mapa(){const W=112,H=26,G=1.25,Y0=26,cnt={},pos={};
 S.g.list.forEach(c=>{const r=cnt[c.cuatrimestre]=cnt[c.cuatrimestre]||0;cnt[c.cuatrimestre]++;pos[c.codigo]={x:8+(c.cuatrimestre-1)*W*G,y:Y0+r*(H+4)}});
 const sel=S.sel&&S.g.by[S.sel]?S.sel:null,anc=sel?E.ancestros(S.g,sel):new Set(),des=sel?S.g.total(sel):new Set(),w=16+12*W*G,h=Y0+Math.max(...Object.values(cnt))*(H+4)+8;
 let e='',n='';
 S.g.list.forEach(c=>c.prerrequisitos.forEach(p=>{const a=pos[p],b=pos[c.codigo],x1=a.x+W,y1=a.y+H/2,x2=b.x,y2=b.y+H/2;
  const cls=!sel?'e':(c.codigo===sel||anc.has(c.codigo))?'eu':(p===sel||des.has(p))?'ed':'e x';
  e+=`<path class="${cls}" d="M${x1} ${y1}C${x1+30} ${y1},${x2-30} ${y2},${x2} ${y2}"/>`}));
 S.g.list.forEach(c=>{const q=pos[c.codigo],on=sel&&(c.codigo===sel||anc.has(c.codigo)||des.has(c.codigo));
  n+=`<g data-act=pick data-k="${c.codigo}" class="nd ${E.estado(S.g,st(),c.codigo).replace(' ','-')} ${c.codigo===sel?'sel':''} ${sel&&!on?'dim':''}"><title>${c.codigo} ${esc(c.nombre)} (${c.creditos} cr)</title><rect x=${q.x} y=${q.y} width=${W} height=${H} rx=6 /><text x=${q.x+6} y=${q.y+17}>${c.codigo} ${esc(c.nombre.replace('LAB. DE ','L: ').slice(0,12))}</text></g>`});
 let hd='';for(let i=1;i<=12;i++)hd+=`<text class=hd x=${8+(i-1)*W*G} y=14>Cuatrimestre ${i}</text>`;
 return `<div class=card><h2>Mapa de prerrequisitos</h2><p class=mu>Haz clic en una materia: en <b class=miss>rojo</b> lo que debes aprobar antes, en <b style="color:var(--ac)">azul</b> lo que desbloquea. Verde = aprobada.</p><div class=mapw><svg width=${w} height=${h} viewBox="0 0 ${w} ${h}">${hd}${e}${n}</svg></div></div>`}
function vAsistente(){const sug=['¿Qué materias me faltan?','¿Cuáles puedo seleccionar el próximo cuatrimestre?','¿Cuántos créditos me faltan?','¿Qué debería priorizar?','¿Cómo puedo organizar mi próximo año académico?','¿Por qué no puedo cursar IIN 148?','¿Qué desbloqueo si apruebo IIN 081?'];
 return `<h1>Asistente académico</h1><div class=card>${S.chat.length?S.chat.map(m=>`<div class="msg ${m.r}">${esc(m.t)}</div>`).join(''):'<p class=mu>Responde solo con los datos de tu pensum y tu progreso, sin conexión a Internet y sin inventar información.</p>'}</div><div class=bar><input id=q size=60 placeholder="Escribe tu pregunta…"><button class=p data-act=ask>Preguntar</button></div><div class=bar>${sug.map(s=>`<button data-act=ask data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>`}
const ctrl=()=>`<div class=bar>Créditos máximos <input class=n type=number min=1 data-cfg=maxCred value="${cfg().maxCred}"> Máx. materias <input class=n type=number min=1 data-cfg=maxCursos value="${cfg().maxCursos}"> Prioridad <select data-modo><option value=desbloqueo ${S.modo=='desbloqueo'?'selected':''}>Las que más desbloquean</option><option value=orden ${S.modo=='orden'?'selected':''}>Orden del pensum</option></select></div>`;
function vSeleccion(){const p=E.plan(S.g,st(),opts()),enc=S.g.list.some(c=>(st()[c.codigo]||{}).estado==='en curso');
 return`<h1>Selección de materias</h1>${ctrl()}${enc?'<p class=mu>Se asume que apruebas las materias que marcaste En curso.</p>':''}<div class=card><h2>Propuesta: ${p.picks.length} materias, ${p.creditos} créditos</h2>${p.picks.map(x=>`<div class=row><div><b>${nm(x.codigo)}</b><br><span class=mu>${x.porque}</span></div><span>${x.creditos} cr</span></div>`).join('')||'<p class=mu>No hay materias disponibles.</p>'}</div>
 <p class=mu>${p.disponibles} materias disponibles en total. El límite de créditos es el que configures; este programa no conoce la regla de tu universidad.</p>`}
function vPlan(){const r=E.proyectar(S.g,st(),opts());
 return`<h1>Planificación de cuatrimestres</h1>${ctrl()}<div class=bar><button data-act=csvPlan>Exportar CSV</button><button data-act=pdf>Exportar PDF</button></div><p>Ruta proyectada: <b>${r.periodos.length} cuatrimestres</b> para terminar, con el máximo configurado.</p>${r.sinProgramar.length?`<div class="card warn">No se pudieron programar ${r.sinProgramar.length} materias con el límite actual.</div>`:''}
 ${r.periodos.map((p,i)=>`<div class=card><h2>Cuatrimestre ${i+1} del plan <span class=mu>(${p.creditos} créditos)</span></h2>${p.picks.map(x=>`<div class=row><span>${nm(x.codigo)}</span><span class=mu>${x.creditos} cr</span></div>`).join('')}</div>`).join('')}`}
function vDocs(){return`<h1>Documentos</h1><div class=bar><select id=cat>${S.cats.map(c=>`<option ${c==S.cat?'selected':''}>${c}</option>`).join('')}</select><button class=p data-act=addDocs>Agregar documentos</button><button data-act=openDocs>Abrir carpeta</button></div><p class=mu>${esc(S.msg)}</p>${S.docs.map(d=>`<div class=card><h2>${d.cat}</h2>${d.files.map(f=>`<div class=row>${esc(f)}</div>`).join('')||'<span class=mu>Vacío</span>'}</div>`).join('')}<p class=mu>La lectura automática de PDF nuevos aún no está incluida: el pensum de Ingeniería Industrial ya viene cargado y verificado.</p>`}
function vConfig(){return`<h1>Configuración</h1><div class=card><h2>Apariencia</h2><select data-cfg=tema>${[['auto','Automático'],['light','Claro'],['dark','Oscuro']].map(([v,t])=>`<option value=${v} ${cfg().tema==v?'selected':''}>${t}</option>`).join('')}</select></div>
 <div class=card><h2>Reglas de inscripción</h2><div class=bar>Créditos máximos por cuatrimestre <input class=n type=number min=1 data-cfg=maxCred value="${cfg().maxCred}"></div><p class=mu>Ajusta este valor según el reglamento de tu universidad.</p></div>
 <div class=card><h2>Datos y copias de seguridad</h2><p class=mu>Todo se guarda en tu computadora y se copia automáticamente al abrir la aplicación (últimas 10 copias).</p><div class=bar><button data-act=backup>Crear copia de seguridad</button><button data-act=restore>Restaurar copia</button><button data-act=seed>Cargar registro de GraduaWeb (29/11/2026)</button><button data-act=csvPensum>Exportar pensum y notas (CSV)</button><button data-act=pdf>Exportar vista actual a PDF</button></div><p class=mu>${esc(S.msg)}</p></div>`}
const VW={asistente:vAsistente,inicio:vInicio,pensum:vPensum,progreso:vProgreso,prereq:vPrereq,seleccion:vSeleccion,plan:vPlan,docs:vDocs,config:vConfig};
function theme(){const t=cfg().tema;document.documentElement.dataset.theme=t==='auto'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):t}
function render(keep){const m=$('#main'),y=m.scrollTop;$('#nav').innerHTML='<h3>Centro Académico</h3>'+V.map(([k,t])=>`<a tabindex=0 data-act=go data-v=${k} class="${k===S.view?'on':''}">${t}</a>`).join('')+`<small>${esc(S.p.carrera)}<br>${esc(S.p.institucion)}<br>Versión ${esc(S.p.version)}</small>`;m.innerHTML=`<div class=fade>${VW[S.view]()}</div>`;if(keep)m.scrollTop=y}
const csvFile=async(n,r)=>{if(await api.csv(n,csvText(r)))S.msg='Archivo exportado.';render(true)};
document.addEventListener('click',async e=>{const a=e.target.closest('[data-act]');if(!a)return;const k=a.dataset.act;
 if(k==='go'){S.view=a.dataset.v;S.msg='';if(S.view==='docs')S.docs=await api.docs();render()}
 else if(k==='csvPensum')csvFile('pensum-y-notas',[['Código','Asignatura','Créditos','Cuatrimestre','Estado','Nota'],...S.g.list.map(c=>[c.codigo,c.nombre,c.creditos,c.cuatrimestre,E.estado(S.g,st(),c.codigo),(st()[c.codigo]||{}).nota])]);
 else if(k==='csvPlan'){const r=E.proyectar(S.g,st(),opts());csvFile('plan-de-cuatrimestres',[['Cuatrimestre del plan','Código','Asignatura','Créditos'],...r.periodos.flatMap((p,i)=>p.picks.map(x=>[i+1,x.codigo,x.nombre,x.creditos]))])}
 else if(k==='pdf'){if(await api.pdf())S.msg='PDF exportado.';render(true)}
 else if(k==='backup'){S.msg=(await api.backup())?'Copia creada.':'';render(true)}
 else if(k==='restore'){const r=await api.restore();if(r===true){const x=await api.load();S.d=x.datos;theme();S.msg='Datos restaurados.'}else if(r==='invalido')S.msg='El archivo no es una copia válida de Centro Académico.';render(true)}
 else if(k==='addDocs'){const n=await api.addDocs($('#cat').value);S.cat=$('#cat').value;S.msg=n?`${n} documento(s) agregado(s).`:'';S.docs=await api.docs();render(true)}
 else if(k==='openDocs')api.openDocs()
 else if(k==='pick'){S.sel=a.dataset.k;render(true)}
 else if(k==='ask'){const q=a.dataset.q||($('#q')||{}).value;if(!q||!q.trim())return;S.chat.push({r:'u',t:q.trim()},{r:'a',t:E.asistente(S.g,st(),q,opts(),S.d)});render();$('#main').scrollTop=1e9;const i=$('#q');if(i)i.focus()}
 else if(k==='seed'){if(confirm('Se reemplazarán tus estados y notas actuales por los del registro de GraduaWeb del 29/11/2026. Antes se guarda una copia. ¿Continuar?')){S.d=await api.seed();theme();S.msg='Registro cargado.';render(true)}}
 else if(k==='qOk'){const q=+a.dataset.q,r=E.completar(S.g,st(),q),cr=l=>l.reduce((s,c)=>s+S.g.by[c].creditos,0);
  if(!r.marcar.length){alert('Ese cuatrimestre ya está completo.');return}
  let m=`Se marcarán como aprobadas ${r.marcar.length} materias del cuatrimestre ${q} (${cr(r.marcar)} créditos).`;
  if(r.previas.length)m+=`\n\nPara que el pensum sea coherente, también se marcarán ${r.previas.length} materias previas que aún no figuran como aprobadas (${cr(r.previas)} créditos).`;
  if(!confirm(m+'\n\n¿Continuar?'))return;
  [...r.marcar,...r.previas].forEach(c=>{(st()[c]=st()[c]||{}).estado='aprobada'});await save();render(true)}
 else if(k==='qUndo'){const q=+a.dataset.q,L=S.g.list.filter(c=>c.cuatrimestre===q&&(st()[c.codigo]||{}).estado==='aprobada');
  if(!L.length){alert('No hay materias aprobadas en ese cuatrimestre.');return}
  if(!confirm(`Se quitará la aprobación a ${L.length} materias del cuatrimestre ${q}. Las notas se conservan. ¿Continuar?`))return;
  L.forEach(c=>delete st()[c.codigo].estado);await save();render(true)}});
document.addEventListener('change',async e=>{const t=e.target,d=t.dataset;
 if(d.est!==undefined){const o=st()[d.est]=st()[d.est]||{};t.value?o.estado=t.value:delete o.estado;await save();render(true)}
 else if(d.nota!==undefined){const o=st()[d.nota]=st()[d.nota]||{};const v=t.value.trim();v===''?delete o.nota:o.nota=/^\d+(\.\d+)?$/.test(v)?+v:v.toUpperCase();await save();render(true)}
 else if(d.cfg){cfg()[d.cfg]=t.type==='number'?Math.max(1,+t.value||1):t.value;await save();theme();render(true)}
 else if(d.modo!==undefined){S.modo=t.value;render(true)}
 else if(t.id==='selc'){S.sel=t.value.toUpperCase().replace(/([A-Z]{3})\s*(\d{3})/,'$1 $2').trim();render(true)}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='q')document.querySelector('button[data-act=ask]:not([data-q])').click();if(e.key==='Enter'&&e.target.dataset.act==='go')e.target.click()});
(async()=>{const r=await api.load();S.p=r.pensum;S.d=r.datos;S.cats=r.cats;S.cat=r.cats[0];S.g=E.build(S.p);theme();render()})();
