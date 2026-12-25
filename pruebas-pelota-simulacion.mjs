import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';
const base=new URL('./',import.meta.url).pathname;
let dibujos=0, atributo=0;
const gl={ARRAY_BUFFER:1,STATIC_DRAW:2,DYNAMIC_DRAW:3,VERTEX_SHADER:4,FRAGMENT_SHADER:5,COMPILE_STATUS:6,LINK_STATUS:7,FLOAT:8,TRIANGLES:9,POINTS:10,DEPTH_TEST:11,COLOR_BUFFER_BIT:12,DEPTH_BUFFER_BIT:13,
createShader:()=>({}),shaderSource:()=>{},compileShader:()=>{},getShaderParameter:()=>true,getShaderInfoLog:()=>'',
createProgram:()=>({}),attachShader:()=>{},linkProgram:()=>{},getProgramParameter:()=>true,getProgramInfoLog:()=>'',
getAttribLocation:()=>atributo++,getUniformLocation:()=>({}),createBuffer:()=>({}),bindBuffer:()=>{},bufferData:()=>{},
viewport:()=>{},enable:()=>{},clearColor:()=>{},clear:()=>{},useProgram:()=>{},uniform3fv:()=>{},uniform1f:()=>{},uniform2f:()=>{},uniform3f:()=>{},uniformMatrix4fv:()=>{},
enableVertexAttribArray:()=>{},disableVertexAttribArray:()=>{},vertexAttribPointer:()=>{},drawArrays:()=>{dibujos++},
depthMask:()=>{},isContextLost:()=>false};
function elemento(id){
  return {id, style:{}, dataset:{}, className:'', textContent:'', innerHTML:'', value:'', disabled:false,
    children:[], attrs:{},
    classList:{add(){},remove(){},toggle(){},contains:()=>false},
    setAttribute(k,v){this.attrs[k]=v;}, getAttribute(k){return this.attrs[k]||null;},
    addEventListener(){}, appendChild(c){this.children.push(c); return c;},
    querySelectorAll:()=>[], getBoundingClientRect:()=>({left:0,top:0,width:118,height:118}),
    setPointerCapture(){}};
}
const elementos={};
const escenario=elemento('escenario');
const canvas=elemento('lienzo');
canvas.clientWidth=390; canvas.clientHeight=500; canvas.width=960; canvas.height=540;
canvas.parentElement=escenario; canvas.getContext=()=>gl;
elementos['lienzo']=canvas; elementos['escenario']=escenario;
const botonesPlantilla=['fortaleza','carrera','pelota'].map(n=>{const b=elemento('btn-'+n); b.attrs['data-plantilla']=n; return b;});
let rafCb=null;
const contexto={
  console, Math, JSON, URLSearchParams, performance,
  document:{
    documentElement:{lang:'es'},
    getElementById:(id)=>elementos[id]||(elementos[id]=elemento(id)),
    querySelectorAll:(sel)=>sel==='[data-plantilla]'?botonesPlantilla:[],
    createElement:(tag)=>elemento(tag),
    addEventListener:()=>{}
  },
  navigator:{},
  location:{search:'?plantilla=pelota&idioma=es', reload:()=>{}},
  sessionStorage:{getItem:()=>null,setItem:()=>{}},
  getComputedStyle:()=>({position:'relative'}),
  addEventListener:()=>{},
  requestAnimationFrame:(cb)=>{rafCb=cb; return 1;},
  cancelAnimationFrame:()=>{},
  setTimeout, clearTimeout
};
contexto.window=contexto; contexto.globalThis=contexto;
vm.createContext(contexto);
for(const f of ['docs/brakvo-engine.js','docs/motor-juegos.js']){
  vm.runInContext(fs.readFileSync(base+f,'utf8'),contexto,{filename:f});
}
const html=fs.readFileSync(base+'docs/juego-3d.html','utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
for(let i=0;i<scripts.length;i++) vm.runInContext(scripts[i],contexto,{filename:'inline-'+i+'.js'});
assert.equal(contexto.plantillaActual,'pelota');
assert.ok(contexto.bateador && contexto.pitcher && contexto.catcher && contexto.arbitro,'jugadores clave');
assert.equal(contexto.fildeadores.length,9,'equipo defensor completo');
assert.equal(contexto.corredores.length,3,'corredores');
console.log('humanos',contexto.humanos.map(h=>h.rol).join(','));
console.log('objetos escena',contexto.juego.objetos.length,'dibujos primer cuadro',dibujos);
const fases=new Set(); let swingHecho=false; let ahora=performance.now();
for(let frame=0;frame<900;frame++){
  const cb=rafCb; rafCb=null; assert.ok(cb,'RAF cuadro '+frame);
  ahora+=16.7; cb(ahora);
  fases.add(contexto.estadoPelota.fase);
  if(!swingHecho && contexto.estadoPelota.fase==='lanzamiento' && contexto.pelota.z>12.4){
    contexto.registrarAccionPelota(2); swingHecho=true;
    console.log('swing en z=',contexto.pelota.z.toFixed(2),'fase tras swing=',contexto.estadoPelota.fase);
  }
}
console.log('fases vistas',[...fases].join(' -> '));
console.log('estado final',contexto.estado,'fase',contexto.estadoPelota.fase,
  'carreras',contexto.sesion.variable('carreras'),'outs',contexto.sesion.variable('outs'),
  'conteo',contexto.sesion.variable('bolas')+'-'+contexto.sesion.variable('strikes'),
  'entrada',contexto.sesion.variable('entrada'),'dibujos totales',dibujos);
console.log('mensaje',elementos['mensaje-pelota'].textContent);
assert.ok(swingHecho,'se hizo swing');
assert.ok(fases.has('windup')&&fases.has('lanzamiento'),'hubo windup y lanzamiento');
assert.ok(dibujos>10000,'render continuo');
console.log('SIMULACION PELOTA COMPLETA OK');
