// Ilustraciones para las dos tiendas ficticias. Los negocios conservan sus propias fotos.
export default function IlustracionPlato({ nombre }: { nombre: string }) {
  const n = nombre.toLowerCase();
  const bebida = /agua|refresco|café/.test(n);
  const burger = n.includes("hamburguesa");
  const salsa = /asado|bbq|enchilada/.test(n) ? "#942d1c" : "#ba5421";
  const fondo = bebida ? "#cae8e1" : burger ? "#ffdf9c" : n.includes("queso") ? "#e3ecbf" : "#ffe7c6";
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" style={{ display: "block", background: fondo, borderRadius: "inherit" }}>
      <ellipse cx="50" cy="80" rx="35" ry="6" fill="#5c2814" opacity=".12" />
      <g stroke="#592716" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
        {burger ? (
          <g transform="rotate(-7 50 50)">
            <rect x="16" y="57" width="68" height="22" rx="10" fill="#ec8b2b" />
            <rect x="12" y="47" width="76" height="19" rx="9" fill="#80361b" />
            <path fill="#ffd139" d="M14 48h72L63 61l-16-7-11 4Z" />
            <rect x="15" y="36" width="71" height="11" rx="5" fill="#ee5230" />
            <path fill="#83b638" d="M18 35h62q20 9 3 12l-10-4-9 5-11-5-10 4-10-5-11 5Q2 48 18 35Z" />
            <path fill="#f6a739" d="M14 37Q15 13 50 13t36 24Z" />
            <path stroke="#fff6bd" strokeWidth="3" d="m29 28 4-2m11-4 3 2m10 5 3-2m9-1 3 2M26 72h19" />
            {n.includes("bbq") && <path d="M20 51h45" strokeWidth="5" stroke="#702920" />}
          </g>
        ) : bebida ? (
          <g transform="rotate(6 50 50)">
            <path d="M26 28h48l-6 51H32Z" fill="#fff8df" />
            <path d="M31 40h38l-5 34H36Z" fill="#c14932" stroke="none" />
            <path d="M50 33 58 10h15" fill="none" stroke="#18735d" strokeWidth="5" />
            <rect x="23" y="24" width="54" height="8" rx="4" fill="white" />
            <path d="M39 46 41 62" stroke="white" strokeWidth="4" />
          </g>
        ) : n.includes("papas") ? (
          <>
            {[-2,-1,0,1,2].map(i => <rect key={i} x={46+i*9} y={13+Math.abs(i)*4} width="10" height="45" rx="2" fill="#ffcf51" transform={"rotate("+i*8+" 50 55)"} />)}
            <path fill="#ec482c" d="M20 40q30 19 60 0L71 80H29Z" />
            <circle cx="50" cy="64" r="9" stroke="none" fill="#ffdf79" />
          </>
        ) : n.includes("hot dog") ? (
          <g transform="rotate(-30 50 50)">
            <rect x="11" y="27" width="78" height="46" rx="21" fill="#f8ad46" />
            <rect x="6" y="39" width="88" height="22" rx="11" fill="#c54220" />
            <path d="M16 53q6-15 13-4t14 0 14 0 14 0 12 0" stroke="#ffe064" strokeWidth="4" fill="none" />
          </g>
        ) : /flan|arroz/.test(n) ? (
          <>
            <ellipse cx="50" cy="67" rx="38" ry="13" fill="#fff8ef" />
            <path d="M29 32h42l8 32q-28 15-58 0Z" fill="#f9bc46" />
            <ellipse cx="50" cy="32" rx="22" ry="8" fill="#b95022" />
          </>
        ) : (
          <g transform="rotate(-9 50 50)">
            <ellipse cx="50" cy="61" rx="43" ry="22" fill="#fffaf0" />
            <ellipse cx="50" cy="56" rx="36" ry="18" fill="#e99635" />
            <path fill={salsa} d="M13 50q0-17 23-14h32q23 0 19 17l-7 8-11 1-10 5-14-3-9 2-10-6-10-2Z" />
            <path fill="#74a444" d="m13 51 9-9 14 7 12-2 8 5 13-6 12 5-10 5-13 1-3 6-13-6-14 1Z" />
            <path fill="#ffd078" d="M12 45Q18 15 53 18q31 3 35 27-29 17-76 0Z" />
            <path d="m24 39 5-3m9-7 3-1m8 13 4-1m9-9 3 2m5 8 3-1" stroke="#d48531" strokeWidth="3" />
          </g>
        )}
      </g>
    </svg>
  );
}
