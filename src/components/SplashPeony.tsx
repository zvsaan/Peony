"use client";
// Animasi pembuka aplikasi Peony (60fps):
// 5 kelopak bunga Bloom Buddy mekar elastis berputar, mengedip manis, lalu mengecil
// dan menjadi huruf "o" di tengah "pe[o]ny" sementara huruf p, e, n, y mekar simetris
// ke kiri dan kanan sebelum tirai pink melengkung naik membuka aplikasi.
import { useEffect, useRef, useState } from "react";

const PINK = "#ec4f8e";
const SUDUT = [-90, -18, 54, 126, 198].map((d) => (d * Math.PI) / 180);
const JARAK_KELOPAK = 24.5;
const RADIUS_KELOPAK = 25.8;
const TOTAL_DURASI = 2540;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t: number, s = 1.7) => {
  const c3 = s + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
};
const prog = (time: number, start: number, end: number) => clamp01((time - start) / (end - start));

export default function SplashPeony() {
  const [selesai, setSelesai] = useState(false);

  const layarRef = useRef<HTMLDivElement>(null);
  const flowerPosRef = useRef<SVGGElement>(null);
  const flowerSqRef = useRef<SVGGElement>(null);
  const petalsRotRef = useRef<SVGGElement>(null);
  const coreRef = useRef<SVGCircleElement>(null);
  const petalRefs = useRef<(SVGCircleElement | null)[]>([null, null, null, null, null]);
  const sparkRefs = useRef<(SVGCircleElement | null)[]>([null, null, null, null, null]);
  const faceWrapRef = useRef<SVGGElement>(null);
  const eyesWrapRef = useRef<SVGGElement>(null);
  const smileRef = useRef<SVGPathElement>(null);
  const halo1Ref = useRef<SVGCircleElement>(null);
  const halo2Ref = useRef<SVGCircleElement>(null);
  const charPRef = useRef<SVGGElement>(null);
  const charERef = useRef<SVGGElement>(null);
  const charNRef = useRef<SVGGElement>(null);
  const charYRef = useRef<SVGGElement>(null);
  const lewatiRef = useRef(false);

  useEffect(() => {
    const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (kurangiGerak) {
      // Langsung tampilkan lockup akhir pe[o]ny lalu tutup lembut tanpa gerak berlebih
      coreRef.current?.setAttribute("r", "27");
      petalRefs.current.forEach((pt, i) => {
        if (!pt) return;
        pt.setAttribute("cx", (Math.cos(SUDUT[i]) * 19.5).toFixed(2));
        pt.setAttribute("cy", (Math.sin(SUDUT[i]) * 19.5).toFixed(2));
        pt.setAttribute("r", "26.8");
      });
      flowerPosRef.current?.setAttribute("transform", "translate(320 280) scale(0.96)");
      faceWrapRef.current?.setAttribute("opacity", "1");
      faceWrapRef.current?.setAttribute("transform", "scale(1)");
      [charPRef.current, charERef.current, charNRef.current, charYRef.current].forEach((el) => el?.setAttribute("opacity", "1"));
      const t = window.setTimeout(() => setSelesai(true), 450);
      return () => window.clearTimeout(t);
    }

    const aturHuruf = (el: SVGGElement | null, p: number, dariX: number) => {
      if (!el) return;
      if (p <= 0) {
        el.setAttribute("opacity", "0");
        return;
      }
      const e = easeOutBack(p, 1.35);
      el.setAttribute("opacity", clamp01(p * 2.2).toFixed(3));
      el.setAttribute("transform", `translate(${lerp(dariX, 0, e).toFixed(2)} ${lerp(12, 0, e).toFixed(2)})`);
    };

    const aturHalo = (el: SVGCircleElement | null, t: number, mulai: number, dur: number, r0: number, r1: number, maksOp: number) => {
      if (!el) return;
      const p = prog(t, mulai, mulai + dur);
      if (p <= 0 || p >= 1) {
        el.setAttribute("opacity", "0");
        return;
      }
      el.setAttribute("r", lerp(r0, r1, easeOutExpo(p)).toFixed(1));
      el.setAttribute("opacity", ((1 - p) * maksOp).toFixed(3));
    };

    let rafId = 0;
    let mulaiTs = 0;
    let waktuLewati: number | null = null;

    const gambarFrame = (t: number) => {
      // 1. Inti muncul + 5 kelopak mekar spiral bertahap
      const coreP = prog(t, 0, 320);
      coreRef.current?.setAttribute("r", Math.max(0, lerp(0, 27, easeOutBack(coreP, 1.5))).toFixed(2));

      // Saat berubah menjadi huruf "o" (980..1420ms), kelopak sedikit merapat supaya tegas terbaca "o"
      const oMorph = easeInOutCubic(prog(t, 980, 1420));
      const targetD = lerp(JARAK_KELOPAK, 19.5, oMorph);
      const targetR = lerp(RADIUS_KELOPAK, 26.8, oMorph);

      petalRefs.current.forEach((pt, i) => {
        if (!pt) return;
        const pp = prog(t, 75 + i * 56, 420 + i * 56);
        const e = easeOutBack(pp, 1.85);
        const d = lerp(0, targetD, Math.min(1.15, e));
        const r = lerp(4, targetR, clamp01(e));
        pt.setAttribute("cx", (Math.cos(SUDUT[i]) * d).toFixed(2));
        pt.setAttribute("cy", (Math.sin(SUDUT[i]) * d).toFixed(2));
        pt.setAttribute("r", (pp <= 0 ? 0 : r).toFixed(2));
      });

      // Percikan kelopak mini saat mekar awal
      const spP = prog(t, 130, 740);
      sparkRefs.current.forEach((s, i) => {
        if (!s) return;
        if (spP <= 0 || spP >= 1) {
          s.setAttribute("opacity", "0");
          return;
        }
        const a = SUDUT[i] + 0.36;
        const r = lerp(52, 132, easeOutExpo(spP));
        const scSpark = Math.sin(spP * Math.PI);
        s.setAttribute("cx", (320 + Math.cos(a) * r).toFixed(1));
        s.setAttribute("cy", (280 + Math.sin(a) * r).toFixed(1));
        s.setAttribute("r", (5.5 * scSpark).toFixed(2));
        s.setAttribute("opacity", (0.75 * scSpark).toFixed(3));
      });

      // Skala, putaran, dan gerak ceria bunga
      let sc = 1.62;
      let rot = lerp(-36, 0, easeOutExpo(prog(t, 50, 600)));
      let y = 280;
      let sx = 1;
      let sy = 1;

      // 2. Miring kepala ceria saat menyapa (560..920ms)
      const tiltP = prog(t, 560, 920);
      if (tiltP > 0 && tiltP < 1) {
        rot += Math.sin(tiltP * Math.PI * 2) * 8 * (1 - tiltP * 0.3);
      }

      // 3. Mengecil mulus + berputar 72° ke posisi pusat huruf "o" (960..1480ms)
      const shrinkP = prog(t, 960, 1480);
      if (shrinkP > 0) {
        sc = lerp(1.62, 0.96, easeOutBack(shrinkP, 1.1));
        rot += lerp(0, 72, easeInOutCubic(shrinkP));
        sx = 1 + 0.1 * Math.sin(shrinkP * Math.PI);
        sy = 1 / sx;
      }

      // 4. Lompatan kecil ceria saat "pe[o]ny" utuh (1640..1900ms)
      const hopP = prog(t, 1640, 1900);
      if (hopP > 0 && hopP < 1) {
        y = 280 - 9 * Math.sin(hopP * Math.PI);
        sx = 1 - 0.08 * Math.sin(hopP * Math.PI);
        sy = 1 / sx;
      }

      // Wajah pop-in + dua kali kedip manis
      const faceP = prog(t, 340, 540);
      faceWrapRef.current?.setAttribute("opacity", clamp01(faceP * 2).toFixed(3));
      faceWrapRef.current?.setAttribute("transform", `scale(${Math.max(0, easeOutBack(faceP, 1.6)).toFixed(3)})`);

      let eyeScaleY = 1;
      const b1 = prog(t, 600, 740);
      const b2 = prog(t, 1660, 1800);
      if (b1 > 0 && b1 < 1) eyeScaleY = 1 - 0.88 * Math.sin(b1 * Math.PI);
      else if (b2 > 0 && b2 < 1) eyeScaleY = 1 - 0.88 * Math.sin(b2 * Math.PI);
      eyesWrapRef.current?.setAttribute("transform", `translate(0 -2.2) scale(1 ${eyeScaleY.toFixed(3)}) translate(0 2.2)`);

      const smCurve = lerp(13, 15, oMorph);
      smileRef.current?.setAttribute("d", `M -6.3 7.2 Q 0 ${smCurve.toFixed(1)} 6.3 7.2`);

      petalsRotRef.current?.setAttribute("transform", `rotate(${rot.toFixed(2)})`);
      flowerPosRef.current?.setAttribute("transform", `translate(320 ${y.toFixed(2)}) scale(${sc.toFixed(3)})`);
      flowerSqRef.current?.setAttribute("transform", `scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);

      // Dua cincin lembut memancar saat huruf bermekaran keluar dari tengah
      aturHalo(halo1Ref.current, t, 1000, 660, 44, 150, 0.35);
      aturHalo(halo2Ref.current, t, 1100, 660, 44, 185, 0.2);

      // Huruf bermekaran simetris dari tengah: e & n dulu, lalu p & y
      aturHuruf(charERef.current, prog(t, 1090, 1420), 34);
      aturHuruf(charNRef.current, prog(t, 1090, 1420), -34);
      aturHuruf(charPRef.current, prog(t, 1190, 1530), 46);
      aturHuruf(charYRef.current, prog(t, 1190, 1530), -46);

      // 5. Tirai pink melengkung naik membuka beranda
      const exitP = prog(t, 2040, TOTAL_DURASI);
      if (layarRef.current) {
        if (exitP > 0) {
          const e = easeInOutCubic(exitP);
          layarRef.current.style.transform = `translateY(${(-104 * e).toFixed(2)}%)`;
          layarRef.current.style.borderRadius = `0 0 ${(44 * e).toFixed(1)}px ${(44 * e).toFixed(1)}px`;
        } else {
          layarRef.current.style.transform = "translateY(0%)";
          layarRef.current.style.borderRadius = "0";
        }
      }
    };

    const jalan = (ts: number) => {
      if (!mulaiTs) mulaiTs = ts;
      const t = ts - mulaiTs;

      if (lewatiRef.current) {
        if (waktuLewati === null) waktuLewati = ts;
        const skipP = prog(ts - waktuLewati, 0, 320);
        if (layarRef.current) {
          const e = easeInOutCubic(skipP);
          layarRef.current.style.transform = `translateY(${(-104 * e).toFixed(2)}%)`;
          layarRef.current.style.borderRadius = `0 0 ${(40 * e).toFixed(1)}px ${(40 * e).toFixed(1)}px`;
        }
        if (skipP >= 1) {
          setSelesai(true);
          return;
        }
        rafId = requestAnimationFrame(jalan);
        return;
      }

      gambarFrame(t);
      if (t >= TOTAL_DURASI) {
        setSelesai(true);
        return;
      }
      rafId = requestAnimationFrame(jalan);
    };

    rafId = requestAnimationFrame(jalan);
    return () => cancelAnimationFrame(rafId);
  }, []);

  if (selesai) return null;

  return (
    <div
      ref={layarRef}
      className="splash-peony"
      role="presentation"
      aria-hidden="true"
      onClick={() => { lewatiRef.current = true; }}
    >
      <svg className="splash-peony-svg" viewBox="0 0 640 560" fill="none">
        <circle ref={halo1Ref} cx="320" cy="280" r="44" stroke="#FFFFFF" strokeWidth="4" opacity="0" fill="none" />
        <circle ref={halo2Ref} cx="320" cy="280" r="44" stroke="#FFFFFF" strokeWidth="2.5" opacity="0" fill="none" />

        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <circle
              key={i}
              ref={(el) => { sparkRefs.current[i] = el; }}
              cx="320"
              cy="280"
              r="0"
              fill="#FFFFFF"
              opacity="0"
            />
          ))}
        </g>

        {/* Huruf p, e, n, y simetris mengapit maskot Peony sebagai huruf "o" */}
        <g>
          <g ref={charPRef} opacity="0">
            <circle cx="121" cy="280" r="44" fill="#FFFFFF" />
            <rect x="77" y="238" width="19" height="116" rx="2.5" fill="#FFFFFF" />
            <circle cx="121" cy="280" r="25" fill={PINK} />
          </g>
          <g ref={charERef} opacity="0">
            <circle cx="221" cy="280" r="44" fill="#FFFFFF" />
            <circle cx="221" cy="280" r="25" fill={PINK} />
            <rect x="190" y="272" width="75" height="16" fill="#FFFFFF" />
            <path d="M 226 288 L 268 288 L 268 308 L 245 308 Z" fill={PINK} />
          </g>
          <g ref={charNRef} opacity="0">
            <path
              d="M 376 324 L 376 238 L 395 238 L 395 250 C 401 241 411 236 423 236 C 441 236 454 248 454 268 L 454 324 L 435 324 L 435 271 C 435 260 427 253 417 253 C 405 253 395 261 395 273 L 395 324 Z"
              fill="#FFFFFF"
            />
          </g>
          <g ref={charYRef} opacity="0">
            <path d="M 466 238 L 487 238 L 510 299 L 533 238 L 554 238 L 502 354 L 481 354 L 499 316 Z" fill="#FFFFFF" />
          </g>
        </g>

        {/* Maskot bunga Peony Bloom Buddy */}
        <g ref={flowerPosRef} transform="translate(320 280) scale(1.62)">
          <g ref={flowerSqRef}>
            <g ref={petalsRotRef}>
              <circle ref={coreRef} cx="0" cy="0" r="0" fill="#FFFFFF" />
              {[0, 1, 2, 3, 4].map((i) => (
                <circle
                  key={i}
                  ref={(el) => { petalRefs.current[i] = el; }}
                  cx="0"
                  cy="0"
                  r="0"
                  fill="#FFFFFF"
                />
              ))}
            </g>
            <g ref={faceWrapRef} opacity="0">
              <g ref={eyesWrapRef}>
                <rect x="-17" y="-8.5" width="7.4" height="12.5" rx="3.7" fill={PINK} />
                <rect x="9.6" y="-8.5" width="7.4" height="12.5" rx="3.7" fill={PINK} />
              </g>
              <path ref={smileRef} d="M -6.3 7.2 Q 0 13 6.3 7.2" stroke={PINK} strokeWidth="4.8" strokeLinecap="round" fill="none" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
