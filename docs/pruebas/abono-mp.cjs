// Desde la raíz del repo con @electric-sql/pglite en NODE_PATH. Nunca usa la base real.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { PGlite } = require("@electric-sql/pglite");

async function probar() {
  const db = new PGlite();
  try {
    const id = "441e84cc-22ac-4341-ab01-778f80092131";
    const schema = readFileSync("supabase/schema.sql", "utf8");
    const pagos = schema.match(/create table if not exists public\.payments \([\s\S]+?\);/)[0];
    await db.exec("create role anon; create role authenticated; create role service_role;" +
      "create table public.businesses(id uuid primary key, trial_ends_at timestamptz, paid_until timestamptz, paused boolean, plan text);" + pagos +
      "insert into public.businesses values ('"+id+"','2099-01-31 00:00Z',null,true,'base');");
    const migracion = readFileSync("supabase/migraciones/2026-12-18-abono-mp.sql", "utf8");
    await db.exec(migracion);
    await db.exec(migracion);
    await db.exec("grant all on public.businesses, public.payments to service_role;");
    const abonar = async (codigo, meses = 1, monto = 249) =>
      (await db.query("select public.abonar_pago_mp($1,'base',$2,$3,$4) as ok", [id, monto, meses, codigo])).rows[0].ok;
    const estado = async () => (await db.query("select paid_until::date::text as hasta, paused, (select count(*)::int from public.payments) as pagos from public.businesses")).rows[0];
    for (const rol of ["anon","authenticated"]) {
      await db.exec("set role "+rol);
      await assert.rejects(abonar("ap_1"), /permission denied for function/i);
      await db.exec("reset role");
    }
    await db.exec("alter table public.businesses add constraint simular_fallo check (paused)");
    await assert.rejects(abonar("ap_1"), /simular_fallo/);
    assert.deepEqual(await estado(), {hasta:null,paused:true,pagos:0});
    await db.exec("alter table public.businesses drop constraint simular_fallo; set role service_role");
    assert.equal(await abonar("ap_1"), true);
    assert.equal(await abonar("ap_1"), false);
    assert.deepEqual(await estado(), {hasta:"2099-02-28",paused:false,pagos:1});
    await assert.rejects(abonar("ap_1",1,100), /inconsistente/);
    await assert.rejects(abonar("p_2",12,0), /inválidos/);
    assert.equal(await abonar("p_2",12,2490),true);
    assert.deepEqual(await estado(), {hasta:"2100-02-28",paused:false,pagos:2});
    console.log("OK migración repetida, permisos, reversión, reintento, duplicado, prueba, fin de mes, importe y anualidad");
  } finally { await db.close(); }
}
probar().catch(e => {console.error(e.message);process.exitCode=1});
