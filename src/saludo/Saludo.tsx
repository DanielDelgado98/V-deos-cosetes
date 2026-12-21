import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  interpolateColors,
  Sequence,
  staticFile,
  Track,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Animo, Personaje } from "./Personaje";

// Fotogramas clave (30 fps). El golpe coincide con el tiempo 22 de la música (10,3125 s).
const ENTRA_REN = 112;
const TENSION = 225;
const GOLPE = 309;
const SALUDO = 345;

const Fondo: React.FC = () => {
  const frame = useCurrentFrame();
  const color = interpolateColors(
    frame,
    [0, ENTRA_REN - 10, ENTRA_REN + 10, TENSION - 10, TENSION + 10, GOLPE, GOLPE + 20],
    ["#0f4c5c", "#0f4c5c", "#3c1f5c", "#3c1f5c", "#4a0d1a", "#4a0d1a", "#e9a03b"],
  );
  // Las líneas giran más deprisa durante la tensión
  const giro =
    frame < TENSION
      ? frame * 0.15
      : frame < GOLPE
        ? TENSION * 0.15 + (frame - TENSION) * 0.6
        : TENSION * 0.15 + (GOLPE - TENSION) * 0.6 + (frame - GOLPE) * 0.1;
  const lineas = Array.from({ length: 48 }, (_, i) => i);

  return (
    <AbsoluteFill style={{ backgroundColor: color }}>
      <svg viewBox="-960 -540 1920 1080" width={1920} height={1080}>
        <defs>
          <radialGradient id="vineta">
            <stop offset="55%" stopColor="black" stopOpacity={0} />
            <stop offset="100%" stopColor="black" stopOpacity={0.55} />
          </radialGradient>
        </defs>
        <g transform={`rotate(${giro})`}>
          {lineas.map((i) => {
            const a = (i / lineas.length) * Math.PI * 2;
            const ancho = i % 3 === 0 ? 0.035 : 0.015;
            return (
              <path
                key={i}
                d={`M ${Math.cos(a) * 260} ${Math.sin(a) * 260} L ${Math.cos(a - ancho) * 1400} ${Math.sin(a - ancho) * 1400} L ${Math.cos(a + ancho) * 1400} ${Math.sin(a + ancho) * 1400} Z`}
                fill="white"
                opacity={0.08}
              />
            );
          })}
        </g>
        <rect x={-960} y={-540} width={1920} height={1080} fill="url(#vineta)" />
      </svg>
      {/* Suelo */}
      <AbsoluteFill style={{ top: 960, backgroundColor: "rgba(0, 0, 0, 0.35)" }} />
    </AbsoluteFill>
  );
};

const estado = (frame: number) => {
  const animo: Animo = frame >= GOLPE + 6 ? "feliz" : frame >= TENSION ? "serio" : "neutral";
  return {
    animo,
    parpadeo: animo !== "feliz" && frame % 75 < 3,
    respira: Math.sin(frame / 10) * 4,
  };
};

// Ángulo del brazo delantero: colgando → puño al frente → bajar → saludar
const brazo = (frame: number, desfase: number) => {
  const extender = interpolate(frame, [GOLPE - 27, GOLPE], [8, -90], {
    easing: Easing.bezier(0.5, 0, 0.75, 0),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const bajar = interpolate(frame, [GOLPE + 18, SALUDO - 5], [-90, 5], {
    easing: Easing.bezier(0.16, 1, 0.3, 1),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const subir = interpolate(frame, [SALUDO - 5, SALUDO + 10], [5, -150], {
    easing: Easing.bezier(0.16, 1, 0.3, 1),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  if (frame < GOLPE + 18) return extender;
  if (frame < SALUDO - 5) return bajar;
  return subir + Math.sin((frame - SALUDO) / 4 + desfase) * 18;
};

const Kaito: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { animo, parpadeo, respira } = estado(frame);
  const x =
    interpolate(frame, [0, 1 * fps], [-400, 560], {
      easing: Easing.bezier(0.16, 1, 0.3, 1),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) +
    interpolate(frame, [TENSION, TENSION + 45], [0, 153], {
      easing: Easing.bezier(0.65, 0, 0.35, 1),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

  return (
    <div style={{ position: "absolute", left: x - 217, top: 240 + respira }}>
      <Personaje
        tipo="kaito"
        brazoDelantero={brazo(frame, 0)}
        brazoTrasero={14}
        animo={animo}
        parpadeo={parpadeo}
        ondaBufanda={0}
      />
    </div>
  );
};

const Ren: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { animo, parpadeo } = estado(frame);
  const respira = Math.cos(frame / 10) * 4;
  const x =
    interpolate(frame, [ENTRA_REN, ENTRA_REN + 1 * fps], [2320, 1360], {
      easing: Easing.bezier(0.16, 1, 0.3, 1),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) -
    interpolate(frame, [TENSION, TENSION + 45], [0, 153], {
      easing: Easing.bezier(0.65, 0, 0.35, 1),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

  return (
    <div
      style={{
        position: "absolute",
        left: x - 217,
        top: 240 + respira,
        scale: "-1 1",
      }}
    >
      <Personaje
        tipo="ren"
        brazoDelantero={brazo(frame, 1.5)}
        brazoTrasero={14}
        animo={animo}
        parpadeo={parpadeo}
        ondaBufanda={frame / 5}
      />
    </div>
  );
};

// Temblor de cámara tras el golpe
const Personajes: React.FC = () => {
  const frame = useCurrentFrame();
  const fuerza = frame >= GOLPE && frame < GOLPE + 14 ? (GOLPE + 14 - frame) * 1.6 : 0;
  return (
    <AbsoluteFill
      style={{
        translate: `${Math.sin(frame * 2.3) * fuerza}px ${Math.cos(frame * 3.1) * fuerza}px`,
      }}
    >
      <Kaito />
      <Ren />
    </AbsoluteFill>
  );
};

const Destello: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <svg viewBox="0 0 1920 1080" width={1920} height={1080}>
        <g
          style={{
            transformOrigin: "960px 517px",
            scale: interpolate(frame, [0, 0.4 * fps], [0.2, 2.2], {
              easing: Easing.bezier(0.16, 1, 0.3, 1),
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            opacity: interpolate(frame, [0.2 * fps, 0.8 * fps], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <polygon
            points="960,347 990,487 1110,427 1020,517 1160,557 1010,567 1050,697 960,597 870,697 910,567 760,557 900,517 810,427 930,487"
            fill="#fff3b0"
          />
          <circle cx={960} cy={517} r={70} fill="white" />
        </g>
      </svg>
      <AbsoluteFill
        style={{
          backgroundColor: "white",
          opacity: interpolate(frame, [0, 0.25 * fps], [0.85, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />
    </AbsoluteFill>
  );
};

const RotuloKaito: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "flex-end", paddingRight: 160 }}>
    <Interactive.Div
      name="Nombre Kaito"
      style={{
        backgroundColor: "#c0392b",
        color: "white",
        padding: "24px 56px",
        rotate: "-4deg",
        fontFamily: "Impact, 'Arial Black', sans-serif",
        fontSize: 130,
        lineHeight: 1,
        border: "8px solid #1b1b24",
        translate: interpolate(frame, [0, 0.4 * fps], ["600px 0px", "0px 0px"], {
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      KAITO
      <div style={{ fontSize: 46, fontFamily: "Helvetica, Arial, sans-serif", fontWeight: 700, marginTop: 8 }}>
        El puño del amanecer
      </div>
    </Interactive.Div>
  </AbsoluteFill>
  );
};

const RotuloRen: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 70 }}>
    <Interactive.Div
      name="Nombre Ren"
      style={{
        backgroundColor: "#6a3fa0",
        color: "white",
        padding: "24px 56px",
        rotate: "3deg",
        fontFamily: "Impact, 'Arial Black', sans-serif",
        fontSize: 130,
        lineHeight: 1,
        border: "8px solid #1b1b24",
        textAlign: "center",
        translate: interpolate(frame, [0, 0.4 * fps], ["0px -400px", "0px 0px"], {
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      REN
      <div style={{ fontSize: 46, fontFamily: "Helvetica, Arial, sans-serif", fontWeight: 700, marginTop: 8 }}>
        La sombra del viento
      </div>
    </Interactive.Div>
  </AbsoluteFill>
  );
};

const Onomatopeya: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 120 }}>
    <Interactive.Div
      name="¡PAM!"
      style={{
        fontFamily: "Impact, 'Arial Black', sans-serif",
        fontSize: 220,
        color: "#ffd23f",
        WebkitTextStroke: "10px #1b1b24",
        rotate: "-8deg",
        scale: interpolate(frame, [0, 0.25 * fps], [2, 1], {
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          output: "perceptual-scale",
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        opacity: interpolate(frame, [0.7 * fps, 1 * fps], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      ¡PAM!
    </Interactive.Div>
  </AbsoluteFill>
  );
};

const TituloFinal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 70 }}>
    <Interactive.Div
      name="Amigos y rivales"
      style={{
        fontFamily: "Impact, 'Arial Black', sans-serif",
        fontSize: 150,
        color: "white",
        WebkitTextStroke: "8px #1b1b24",
        rotate: "-2deg",
        scale: interpolate(frame, [0, 0.5 * fps], [0, 1], {
          easing: Easing.spring({ damping: 12 }),
          output: "perceptual-scale",
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      AMIGOS Y RIVALES
    </Interactive.Div>
  </AbsoluteFill>
  );
};

export const Saludo: React.FC = () => {

  return (
    <>
      <Fondo />
      <Personajes />

      <Track name="Rótulos">
        <Sequence name="Rótulo Kaito" from={20} durationInFrames={85}>
          <RotuloKaito />
        </Sequence>
        <Sequence name="Rótulo Ren" from={ENTRA_REN + 20} durationInFrames={TENSION - ENTRA_REN - 27}>
          <RotuloRen />
        </Sequence>
      </Track>

      <Sequence name="Destello" from={GOLPE} durationInFrames={30}>
        <Destello />
      </Sequence>

      <Track name="Textos">
        <Sequence name="Onomatopeya" from={GOLPE} durationInFrames={30}>
          <Onomatopeya />
        </Sequence>
        <Sequence name="Título final" from={SALUDO} durationInFrames={105}>
          <TituloFinal />
        </Sequence>
      </Track>

      <Audio name="Música" src={staticFile("musica-saludo.wav")} />
    </>
  );
};
