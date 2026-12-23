import { loadFont } from "@remotion/google-fonts/Poppins";
import {
  Easing,
  Interactive,
  interpolate,
  interpolateColors,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const { fontFamily } = loadFont("normal", {
  weights: ["600", "800"],
  subsets: ["latin", "latin-ext"],
});

// Cada pregunta tiene una cuenta atrás (`cuenta`, en fotogramas) y después se revela la respuesta.
const LETRAS = ["A", "B", "C", "D"];

const Encabezado: React.FC<{ readonly numero: number }> = ({ numero }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <Interactive.Div
      name="Encabezado"
      style={{
        position: "absolute",
        top: 170,
        alignSelf: "center",
        backgroundColor: "#ffd23f",
        color: "#1b1b2f",
        fontFamily,
        fontWeight: 800,
        fontSize: 44,
        letterSpacing: 2,
        padding: "14px 40px",
        borderRadius: 999,
        translate: interpolate(frame, [0, 0.4 * fps], ["0px -80px", "0px 0px"], {
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        opacity: interpolate(frame, [0, 0.3 * fps], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      PREGUNTA {numero} / 5
    </Interactive.Div>
  );
};

const TextoPregunta: React.FC<{ readonly children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <Interactive.Div
      name="Texto de la pregunta"
      style={{
        position: "absolute",
        top: 290,
        left: 90,
        right: 90,
        height: 420,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        color: "white",
        fontFamily,
        fontWeight: 800,
        fontSize: 84,
        lineHeight: 1.12,
        textShadow: "0 6px 0 rgba(0, 0, 0, 0.25)",
        scale: interpolate(frame, [0.1 * fps, 0.6 * fps], [0.85, 1], {
          easing: Easing.spring({ damping: 14 }),
          output: "perceptual-scale",
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        opacity: interpolate(frame, [0.1 * fps, 0.4 * fps], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      {children}
    </Interactive.Div>
  );
};

// Anillo de cuenta atrás; al terminar deja paso al dato curioso
const Temporizador: React.FC<{ readonly cuenta: number }> = ({ cuenta }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const total = cuenta;
  if (frame >= total) return null;
  const progreso = frame / total;
  const restante = Math.ceil((total - frame) / fps);
  const radio = 70;
  const perimetro = 2 * Math.PI * radio;
  const color = interpolateColors(progreso, [0, 0.5, 1], ["#2ecc71", "#ffd23f", "#ff4d4d"]);
  const latido = frame % fps < 6 && restante <= 3 ? 1.12 : 1;

  return (
    <div style={{ position: "absolute", top: 730, alignSelf: "center", scale: String(latido) }}>
      <svg width={180} height={180} viewBox="0 0 180 180">
        <circle cx={90} cy={90} r={radio} fill="rgba(0, 0, 0, 0.3)" stroke="rgba(255, 255, 255, 0.25)" strokeWidth={16} />
        <circle
          cx={90}
          cy={90}
          r={radio}
          fill="none"
          stroke={color}
          strokeWidth={16}
          strokeLinecap="round"
          strokeDasharray={perimetro}
          strokeDashoffset={perimetro * progreso}
          transform="rotate(-90 90 90)"
        />
        <text x={90} y={112} textAnchor="middle" fontFamily={fontFamily} fontWeight={800} fontSize={68} fill="white">
          {restante}
        </text>
      </svg>
    </div>
  );
};

const Dato: React.FC<{ readonly children: React.ReactNode; readonly cuenta: number }> = ({ children, cuenta }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inicio = cuenta;
  if (frame < inicio) return null;
  return (
    <Interactive.Div
      name="Dato curioso"
      style={{
        position: "absolute",
        top: 720,
        left: 110,
        right: 110,
        minHeight: 190,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        backgroundColor: "rgba(0, 0, 0, 0.3)",
        borderRadius: 32,
        padding: "20px 36px",
        color: "white",
        fontFamily,
        fontWeight: 600,
        fontSize: 44,
        lineHeight: 1.2,
        opacity: interpolate(frame, [inicio, inicio + 0.3 * fps], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        translate: interpolate(frame, [inicio, inicio + 0.4 * fps], ["0px 30px", "0px 0px"], {
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      {children}
    </Interactive.Div>
  );
};

const Opcion: React.FC<{
  readonly indice: number;
  readonly texto: string;
  readonly correcta: boolean;
  readonly cuenta: number;
}> = ({ indice, texto, correcta, cuenta }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrada = 0.5 * fps + indice * 4;
  const revelar = cuenta;
  const revelado = frame >= revelar;
  const x = interpolate(frame, [entrada, entrada + 0.5 * fps], [1100, 0], {
    easing: Easing.spring({ damping: 16 }),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const pop = correcta
    ? interpolate(frame, [revelar, revelar + 4, revelar + 10], [1, 1.07, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 1;
  const apagar = !correcta
    ? interpolate(frame, [revelar, revelar + 8], [1, 0.35], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 1;

  return (
    <div
      style={{
        height: 124,
        display: "flex",
        alignItems: "center",
        gap: 28,
        padding: "0 28px",
        borderRadius: 30,
        backgroundColor: revelado && correcta ? "#2ecc71" : "white",
        boxShadow: "0 10px 0 rgba(0, 0, 0, 0.2)",
        translate: `${x}px 0px`,
        scale: String(pop),
        opacity: apagar,
      }}
    >
      <div
        style={{
          width: 80,
          height: 80,
          borderRadius: 40,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: revelado && correcta ? "white" : "#1b1b2f",
          color: revelado && correcta ? "#2ecc71" : "white",
          fontFamily,
          fontWeight: 800,
          fontSize: 44,
        }}
      >
        {revelado && correcta ? "✓" : LETRAS[indice]}
      </div>
      <div
        style={{
          fontFamily,
          fontWeight: 800,
          fontSize: 52,
          color: revelado && correcta ? "white" : "#1b1b2f",
        }}
      >
        {texto}
      </div>
    </div>
  );
};

type Props = {
  readonly numero: number;
  readonly pregunta: string;
  readonly opcionA: string;
  readonly opcionB: string;
  readonly opcionC: string;
  readonly opcionD: string;
  readonly correcta: number; // 0 = A, 1 = B, 2 = C, 3 = D
  readonly dato: string;
  readonly cuenta: number; // fotogramas de cuenta atrás
};

const PreguntaInner: React.FC<Props> = ({ numero, pregunta, opcionA, opcionB, opcionC, opcionD, correcta, dato, cuenta }) => {
  const opciones = [opcionA, opcionB, opcionC, opcionD];
  return (
    <>
      <Encabezado numero={numero} />
      <TextoPregunta>{pregunta}</TextoPregunta>
      <Temporizador cuenta={cuenta} />
      <Dato cuenta={cuenta}>{dato}</Dato>
      <div style={{ position: "absolute", top: 950, left: 110, right: 110, display: "flex", flexDirection: "column", gap: 24 }}>
        {opciones.map((texto, i) => (
          <Opcion key={LETRAS[i]} indice={i} texto={texto} correcta={i === correcta} cuenta={cuenta} />
        ))}
      </div>
    </>
  );
};

export const Pregunta = Interactive.create({
  Component: PreguntaInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
    numero: { type: "number", default: 1, min: 1, max: 5, step: 1, integer: true, keyframable: false, hiddenFromList: false, description: "Número" },
    pregunta: { type: "string", default: "", description: "Pregunta" },
    opcionA: { type: "string", default: "", description: "Opción A" },
    opcionB: { type: "string", default: "", description: "Opción B" },
    opcionC: { type: "string", default: "", description: "Opción C" },
    opcionD: { type: "string", default: "", description: "Opción D" },
    correcta: {
      type: "number",
      default: 0,
      min: 0,
      max: 3,
      step: 1,
      integer: true,
      keyframable: false,
      hiddenFromList: false,
      description: "Respuesta correcta (0=A, 1=B, 2=C, 3=D)",
    },
    dato: { type: "string", default: "", description: "Dato curioso" },
    cuenta: {
      type: "number",
      default: 150,
      min: 30,
      step: 1,
      integer: true,
      keyframable: false,
      hiddenFromList: false,
      description: "Cuenta atrás (fotogramas)",
    },
  },
});

export { fontFamily };
