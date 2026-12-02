// Prueba de la vista previa HTML: ejecuta sus scripts con un DOM simulado y comprueba que la app corre de punta a punta.
const assert=require('assert'),{construir}=require('../tools/construir-web.js');
const html=construir(),scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const ls={};global.localStorage={getItem:k=>ls[k]===undefined?null:ls[k],setItem:(k,v)=>ls[k]=String(v)};
let overlay=null,real=null;const avisos=[];const el={},get=s=>el[s]||(el[s]={innerHTML:'',textContent:'',value:'',scrollTop:0,dataset:{}}),L={};let inputs=[];
const crear=()=>({className:'',innerHTML:'',querySelector:()=>({textContent:''}),addEventListener(t,f){this.l=f},remove(){}});
function boot(){for(const k in el)delete el[k];global.window=global;global.matchMedia=()=>({matches:false});global.alert=()=>{};global.confirm=()=>true;
 global.document={querySelector:get,querySelectorAll:()=>inputs,getElementById:s=>get('#'+s),documentElement:{dataset:{}},addEventListener:(t,f)=>L[t]=f,createElement:crear,body:{appendChild:o=>overlay=o},head:{appendChild(){}}};
 delete global.E;delete global.PL;delete global.PI;scripts.forEach((s,i)=>(0,eval)(i===scripts.length-1?s.replace(/\bconst /g,'var '):s));real={cf:window.cf,al:window.al};window.cf=async()=>true;window.al=async m=>{avisos.push(m)}}
const main=()=>get('#main').innerHTML,vista=async v=>{S.view=v;render()},clic=async(k,d={})=>L.click({target:{closest:()=>({dataset:{act:k,...d}})}}),pausa=()=>new Promise(r=>setTimeout(r,60));
let n=0;const t=async(m,f)=>{await f();n++;console.log('ok -',m)};
(async()=>{
boot();await pausa();
await t('la vista previa arranca en blanco y sin datos personales',async()=>{assert.ok(main().includes('Bienvenido'));assert.equal(S.p,null);assert.ok(!/ACOSTA|MARIO/.test(html));assert.ok(html.length>100000)});
await t('crear perfil, cargar el pensum recuperable y limpiar el estado',async()=>{await clic('pfNuevo');inputs=[{dataset:{f:'nombre'},value:'Eva'}];await clic('pfGuardar');await clic('recCargar',{dir:'ingenieria-industrial-ucateci'});assert.equal(S.p.asignaturas.length,124);
 S.d.estado={};await save();await vista('inicio');assert.ok(main().includes('0 de 124'))});
await t('importar el récord de ejemplo: revisión y aplicación marcan las 70 materias con sus notas',async()=>{await vista('docs');assert.ok(main().includes('Probar con un récord de ejemplo'));await clic('impEjemplo');assert.ok(S.imp&&main().includes('Revisión del récord'));
 assert.equal(PI.resumen(S.imp.items).nuevo,70);await clic('impApply');assert.equal(E.stats(S.g,S.d.estado).credAprob,145);assert.equal(S.d.estado['IIN 132'].nota,'D');await vista('progreso');assert.ok(main().includes('3.44'))});
await t('los datos sobreviven a cerrar y abrir la página (se guardan en el navegador)',async()=>{const k=Object.keys(ls)[0];assert.ok(k);for(const x of Object.keys(JSON.parse(ls[k])))assert.ok(x.startsWith('/datos/'),x);
 boot();await pausa();assert.equal(S.perfil.nombre,'Eva');assert.equal(E.stats(S.g,S.d.estado).aprobadas,70);assert.equal(S.pns.length,1)});
await t('la vista previa avisa que exportar y subir archivos son funciones de escritorio',async()=>{await vista('config');await clic('csvPensum');await pausa();assert.ok(avisos.some(x=>String(x).includes('escritorio')));
 const r=await api.csv();assert.equal(r.ok,false);assert.ok(r.error.includes('escritorio'))});
await t('los diálogos propios (en lugar de alert/confirm del navegador) responden',async()=>{const p=real.cf('¿seguro?');assert.ok(overlay);overlay.l({target:{closest:()=>({dataset:{r:'1'}})}});assert.equal(await p,true);
 const q=real.cf('¿seguro?');overlay.l({target:{closest:()=>({dataset:{r:'0'}})}});assert.equal(await q,false)});
console.log(n+' pruebas de la vista previa correctas');
})().catch(e=>{console.error(e);process.exit(1)});
