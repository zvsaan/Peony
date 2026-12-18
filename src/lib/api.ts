// Pembungkus route handler: ubah Galat jadi JSON { galat } dengan status yang sesuai, dan jalankan perawatan berkala.
import "server-only";
import { Galat } from "./akses";
import { rawat } from "./drive";

export function jawab<A extends unknown[]>(f: (...a: A) => Promise<Response | unknown> | Response | unknown) {
  return async (...a: A): Promise<Response> => {
    try {
      try { rawat(); } catch (e) { console.error("[rawat]", e); }
      const hasil = await f(...a);
      return hasil instanceof Response ? hasil : Response.json(hasil ?? { ok: true });
    } catch (e) {
      if (e instanceof Galat) return Response.json({ galat: e.message }, { status: e.status });
      console.error(e);
      return Response.json({ galat: "Terjadi kesalahan di server. Coba lagi." }, { status: 500 });
    }
  };
}

/** Baca JSON body; Galat 400 kalau tidak valid. */
export async function bacaJson<T>(req: Request, skema: { safeParse: (x: unknown) => { success: true; data: T } | { success: false } }): Promise<T> {
  const h = skema.safeParse(await req.json().catch(() => null));
  if (!h.success) throw new Galat(400, "Data tidak valid.");
  return h.data;
}
