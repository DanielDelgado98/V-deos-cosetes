// Personajes originales dibujados en SVG (viewBox 400x700, mirando a la derecha).
// Kaito: luchador con moño granate y túnica verde azulado.
// Ren: ninja con capucha y bufanda moradas y máscara.

export type Animo = "neutral" | "serio" | "feliz";

type Props = {
  readonly tipo: "kaito" | "ren";
  readonly brazoDelantero: number; // grados; 0 = colgando, -90 = al frente
  readonly brazoTrasero: number;
  readonly animo: Animo;
  readonly parpadeo: boolean;
  readonly ondaBufanda: number; // fase de la animación de la bufanda
};

const PIEL = "#f1c27d";
const CONTORNO = "#1b1b24";

const PALETAS = {
  kaito: {
    torso: "#1f8a8a",
    manga: "#1f8a8a",
    pantalon: "#23395b",
    cinturon: "#c0392b",
    puno: PIEL,
    muneca: "#f5f5f5",
    pie: "#6b4226",
    iris: "#b5651d",
  },
  ren: {
    torso: "#34344a",
    manga: "#34344a",
    pantalon: "#2a2a3a",
    cinturon: "#6a3fa0",
    puno: "#4a4a5c",
    muneca: "#6a3fa0",
    pie: "#1f1f2b",
    iris: "#3fa7d6",
  },
} as const;

const Brazo: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly angulo: number;
  readonly manga: string;
  readonly muneca: string;
  readonly puno: string;
}> = ({ x, y, angulo, manga, muneca, puno }) => (
  <g transform={`rotate(${angulo} ${x} ${y})`}>
    <rect x={x - 17} y={y - 10} width={34} height={150} rx={17} fill={PIEL} stroke={CONTORNO} strokeWidth={4} />
    <rect x={x - 19} y={y - 14} width={38} height={78} rx={18} fill={manga} stroke={CONTORNO} strokeWidth={4} />
    <rect x={x - 18} y={y + 118} width={36} height={18} rx={6} fill={muneca} stroke={CONTORNO} strokeWidth={3} />
    <circle cx={x} cy={y + 160} r={24} fill={puno} stroke={CONTORNO} strokeWidth={4} />
    <path d={`M ${x - 12} ${y + 152} L ${x + 12} ${y + 152}`} stroke={CONTORNO} strokeWidth={3} />
  </g>
);

const Ojo: React.FC<{
  readonly cx: number;
  readonly animo: Animo;
  readonly parpadeo: boolean;
  readonly iris: string;
}> = ({ cx, animo, parpadeo, iris }) => {
  const cy = 150;
  if (animo === "feliz") {
    return (
      <path
        d={`M ${cx - 12} ${cy + 4} Q ${cx} ${cy - 12} ${cx + 12} ${cy + 4}`}
        fill="none"
        stroke={CONTORNO}
        strokeWidth={5}
        strokeLinecap="round"
      />
    );
  }
  if (parpadeo) {
    return <path d={`M ${cx - 12} ${cy} L ${cx + 12} ${cy}`} stroke={CONTORNO} strokeWidth={5} strokeLinecap="round" />;
  }
  const alto = animo === "serio" ? 11 : 16;
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={12} ry={alto} fill="white" stroke={CONTORNO} strokeWidth={3} />
      <ellipse cx={cx + 3} cy={cy + 1} rx={8} ry={alto - 4} fill={iris} />
      <circle cx={cx + 4} cy={cy + 2} r={4} fill={CONTORNO} />
      <circle cx={cx} cy={cy - 4} r={3} fill="white" />
    </g>
  );
};

const Cejas: React.FC<{ readonly animo: Animo; readonly color: string }> = ({ animo, color }) => {
  if (animo === "serio") {
    return (
      <g stroke={color} strokeWidth={7} strokeLinecap="round">
        <path d="M 198 124 L 222 134" />
        <path d="M 236 134 L 258 124" />
      </g>
    );
  }
  return (
    <g stroke={color} strokeWidth={6} strokeLinecap="round" fill="none">
      <path d="M 198 127 Q 210 120 222 126" />
      <path d="M 235 126 Q 247 120 258 127" />
    </g>
  );
};

const Boca: React.FC<{ readonly animo: Animo }> = ({ animo }) => {
  if (animo === "feliz") {
    return <path d="M 222 182 Q 240 204 256 180 Z" fill="#8c2f39" stroke={CONTORNO} strokeWidth={3} />;
  }
  if (animo === "serio") {
    return <path d="M 228 190 L 250 188" stroke={CONTORNO} strokeWidth={4} strokeLinecap="round" />;
  }
  return <path d="M 230 188 Q 240 192 250 187" fill="none" stroke={CONTORNO} strokeWidth={4} strokeLinecap="round" />;
};

export const Personaje: React.FC<Props> = ({
  tipo,
  brazoDelantero,
  brazoTrasero,
  animo,
  parpadeo,
  ondaBufanda,
}) => {
  const p = PALETAS[tipo];
  const esRen = tipo === "ren";
  const ola = Math.sin(ondaBufanda) * 18;

  return (
    <svg viewBox="0 0 400 700" width={434} height={760} style={{ overflow: "visible" }}>
      {/* Bufanda de Ren ondeando detrás */}
      {esRen ? (
        <path
          d={`M 165 228 Q 110 ${240 + ola} 40 ${250 - ola} L 30 ${285 - ola} Q 105 ${278 + ola} 168 255 Z`}
          fill="#7b4bb7"
          stroke={CONTORNO}
          strokeWidth={4}
        />
      ) : null}

      <Brazo x={160} y={255} angulo={brazoTrasero} manga={p.manga} muneca={p.muneca} puno={p.puno} />

      {/* Piernas y pies */}
      <rect x={163} y={410} width={36} height={230} rx={14} fill={p.pantalon} stroke={CONTORNO} strokeWidth={4} />
      <rect x={205} y={410} width={38} height={230} rx={14} fill={p.pantalon} stroke={CONTORNO} strokeWidth={4} />
      <ellipse cx={190} cy={645} rx={32} ry={15} fill={p.pie} stroke={CONTORNO} strokeWidth={4} />
      <ellipse cx={236} cy={648} rx={34} ry={15} fill={p.pie} stroke={CONTORNO} strokeWidth={4} />

      {/* Torso */}
      <path d="M 140 240 Q 200 222 262 240 L 256 415 Q 200 428 146 415 Z" fill={p.torso} stroke={CONTORNO} strokeWidth={4} />
      {esRen ? (
        <path d="M 200 240 L 200 410" stroke="#6a3fa0" strokeWidth={10} />
      ) : (
        <>
          <path d="M 178 236 L 204 310 L 228 236 Z" fill="#f5f5f5" stroke={CONTORNO} strokeWidth={3} />
          <path d="M 178 236 L 204 310 M 228 236 L 204 310" stroke="#145f5f" strokeWidth={8} />
        </>
      )}
      <rect x={143} y={388} width={116} height={28} rx={6} fill={p.cinturon} stroke={CONTORNO} strokeWidth={4} />
      {esRen ? null : (
        <path d="M 240 402 Q 262 440 250 480 L 236 478 Q 246 440 226 410 Z" fill={p.cinturon} stroke={CONTORNO} strokeWidth={3} />
      )}

      {/* Cuello */}
      <rect x={186} y={200} width={32} height={40} fill={PIEL} stroke={CONTORNO} strokeWidth={4} />

      {/* Capucha de Ren (parte trasera) */}
      {esRen ? <ellipse cx={198} cy={142} rx={82} ry={90} fill="#5b2c83" stroke={CONTORNO} strokeWidth={4} /> : null}

      {/* Cabeza */}
      <ellipse cx={208} cy={150} rx={62} ry={70} fill={PIEL} stroke={CONTORNO} strokeWidth={4} />
      <ellipse cx={164} cy={160} rx={10} ry={16} fill={PIEL} stroke={CONTORNO} strokeWidth={3} />

      <Ojo cx={210} animo={animo} parpadeo={parpadeo} iris={p.iris} />
      <Ojo cx={246} animo={animo} parpadeo={parpadeo} iris={p.iris} />
      <path d="M 262 164 L 268 172 L 261 174" fill="none" stroke={CONTORNO} strokeWidth={3} strokeLinecap="round" />

      {esRen ? (
        <>
          {/* Flequillo índigo, borde de la capucha y máscara */}
          <path
            d="M 160 120 L 175 145 L 185 112 L 205 140 L 215 108 L 235 132 L 245 106 L 262 128 L 266 100 L 160 100 Z"
            fill="#2a3d7c"
            stroke={CONTORNO}
            strokeWidth={3}
          />
          <path d="M 138 165 Q 140 72 206 72 Q 276 74 280 150 Q 262 100 206 100 Q 158 102 150 170 Z" fill="#5b2c83" stroke={CONTORNO} strokeWidth={4} />
          <path d="M 150 170 L 272 170 Q 268 216 208 222 Q 160 216 150 170 Z" fill="#232a4d" stroke={CONTORNO} strokeWidth={4} />
          <ellipse cx={205} cy={232} rx={60} ry={16} fill="#7b4bb7" stroke={CONTORNO} strokeWidth={4} />
          <Cejas animo={animo} color="#2a3d7c" />
        </>
      ) : (
        <>
          {/* Moño y pelo de punta granate */}
          <circle cx={186} cy={66} r={22} fill="#8b1e2d" stroke={CONTORNO} strokeWidth={4} />
          <rect x={176} y={84} width={22} height={10} rx={3} fill="#e0b040" stroke={CONTORNO} strokeWidth={3} />
          <path
            d="M 146 170 L 132 128 L 152 120 L 140 92 L 176 98 L 186 84 L 214 96 L 236 80 L 246 102 L 276 104 L 266 126 L 274 140 Q 246 118 214 124 L 220 140 L 200 126 Q 172 132 160 172 Z"
            fill="#8b1e2d"
            stroke={CONTORNO}
            strokeWidth={4}
            strokeLinejoin="round"
          />
          <Cejas animo={animo} color="#5e0f1c" />
          <Boca animo={animo} />
        </>
      )}

      <Brazo x={246} y={255} angulo={brazoDelantero} manga={p.manga} muneca={p.muneca} puno={p.puno} />
    </svg>
  );
};
