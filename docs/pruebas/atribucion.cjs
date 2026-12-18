// node docs/pruebas/atribucion.cjs desde la raíz. Sin red, credenciales ni usuarios.
const ts = require("typescript");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const env = { NEXT_PUBLIC_META_PIXEL_ID: "prueba", META_CAPI_TOKEN: "prueba" };
const pendientes = [], envios = [], registros = [];
let consentimiento, duplicado;
const sb = {
  auth: {
    admin: { createUser: async () => ({ data: duplicado ? null : { user: {id:"usuario"} } }) },
    signInWithPassword: async () => ({ error:null }),
  },
  from(tabla) {
    return {
      select(){return this}, eq(){return this}, gte(){return this},
      maybeSingle(){return {data:null}}, single(){return {data:{id:"negocio"}}},
      insert(datos){if(tabla==="solicitudes") registros.push(datos); return this},
      count:0
    };
  }
};
const modulos = {
  "server-only": {}, "node:crypto":require("node:crypto"),
  "next/headers": { cookies:()=>({get:()=>({value:consentimiento})}), headers:()=>new Headers({"user-agent":"ficticio"}) },
  "next/server": {after:fn=>pendientes.push(fn)},
  "next/navigation": {redirect:u=>{throw new Error(u)}},
  "@/lib/supabase/admin": {supabaseAdmin:()=>sb},
  "@/lib/supabase/servidor": {supabaseServidor:()=>sb},
  "@/lib/robots": {pareceRobot:()=>false},
  "@/lib/ip": {ipYHuella:()=>({ip:null,huella:null}),origen:()=>"https://example.test"},
  "@/lib/correo": {correoActivo:()=>false,avisarAlta:()=>{}}
};
function cargar(archivo) {
  const js = ts.transpileModule(fs.readFileSync(archivo,"utf8"),{
    compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}
  }).outputText;
  const exports = {};
  vm.runInNewContext(js, {require:m=>{assert(m in modulos,m);return modulos[m]},exports,process:{env},Headers,AbortSignal,
    fetch:async (_,op)=>{envios.push(JSON.parse(op.body).data[0]);return {ok:true}}
  });
  return exports;
}
for (const n of ["meta","formato","planes"]) modulos["@/lib/"+n] = cargar("src/lib/"+n+".ts");
const {crearPrueba} = cargar("src/app/empezar/acciones.ts");
async function probar() {
  for(const opcion of [undefined,"rechazar","aceptar","duplicada"]) {
    duplicado = opcion === "duplicada";
    consentimiento = duplicado ? "aceptar" : opcion;
    const f = new FormData();
    for(const [k,v] of Object.entries({negocio:"Fonda",nombre:"Ana",correo:"demo@example.test",
      whatsapp:"+52 1 618 000 0000",clave:"ejemplo123",privacidad:"on",
      utm:JSON.stringify({utm_content:"menu",fbclid:"click",fbclid_visto_ms:"1789000000000"})})) f.set(k,v);
    if(duplicado) assert.equal((await crearPrueba(null,f)).ok,false);
    else await assert.rejects(crearPrueba(null,f),/panel\?bienvenida=1/);
    for(const fn of pendientes.splice(0)) await fn();
    assert.equal(envios.length,consentimiento==="aceptar"?1:0);
    assert.equal(registros.at(-1).utm.fbclid,consentimiento==="aceptar"?"click":undefined);
    assert.equal(registros.at(-1).whatsapp,"526180000000");
  }
  assert.equal(envios[0].event_name,"CompleteRegistration");
  assert.equal(envios[0].user_data.fbc,"fb.1.1789000000000.click");
  assert.equal(envios[0].user_data.ph.length,64);
  assert.equal(envios[0].user_data.em.length,64);
  assert.equal(registros.length,3);
  console.log("OK sin elección, rechazo, aceptación, cuenta repetida, número mexicano y hash. Cero llamadas reales.");
}
probar().catch(e=>{console.error(e);process.exitCode=1});
