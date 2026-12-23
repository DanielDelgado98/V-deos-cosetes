import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  staticFile,
  Track,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { fontFamily, Pregunta } from "./Pregunta";

// Tiempos (deben coincidir con scripts/generar_audio_quiz.py):
// portada 0-3 s, 5 preguntas de 7 s, cierre 38-41 s.

// Círculos decorativos que flotan en el fondo
const Burbujas: React.FC = () => {
  const frame = useCurrentFrame();
  const burbujas = [
    { x: 120, y: 300, r: 90 },
    { x: 950, y: 520, r: 130 },
    { x: 200, y: 1500, r: 110 },
    { x: 880, y: 1700, r: 70 },
    { x: 540, y: 1150, r: 160 },
  ];
  return (
    <AbsoluteFill>
      {burbujas.map((b, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: b.x - b.r,
            top: b.y - b.r + Math.sin(frame / 25 + i) * 30,
            width: b.r * 2,
            height: b.r * 2,
            borderRadius: b.r,
            backgroundColor: "rgba(255, 255, 255, 0.07)",
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

const TituloPortada: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <>
      <Interactive.Div
        name="Título portada"
        style={{
          fontFamily,
          fontWeight: 800,
          fontSize: 150,
          lineHeight: 1,
          color: "white",
          textAlign: "center",
          textShadow: "0 10px 0 rgba(0, 0, 0, 0.25)",
          scale: interpolate(frame, [0, 0.6 * fps], [0.3, 1], {
            easing: Easing.spring({ damping: 10 }),
            output: "perceptual-scale",
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        QUIZ DE CULTURA
      </Interactive.Div>
      <Interactive.Div
        name="Subtítulo portada"
        style={{
          marginTop: 50,
          backgroundColor: "#ffd23f",
          color: "#1b1b2f",
          fontFamily,
          fontWeight: 800,
          fontSize: 60,
          padding: "18px 44px",
          borderRadius: 999,
          rotate: "-3deg",
          opacity: interpolate(frame, [0.5 * fps, 0.8 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [0.5 * fps, 0.9 * fps], ["0px 60px", "0px 0px"], {
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        ¿Cuántas aciertas de 5?
      </Interactive.Div>
    </>
  );
};

const Portada = Interactive.create({
  Component: TituloPortada,
  layout: "absolute-fill",
  schema: { ...Interactive.backgroundSchema },
});

const TextoCierre: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <>
      <Interactive.Div
        name="Título cierre"
        style={{
          fontFamily,
          fontWeight: 800,
          fontSize: 120,
          lineHeight: 1.05,
          color: "white",
          textAlign: "center",
          padding: "0 90px",
          textShadow: "0 10px 0 rgba(0, 0, 0, 0.25)",
          scale: interpolate(frame, [0, 0.5 * fps], [0.4, 1], {
            easing: Easing.spring({ damping: 11 }),
            output: "perceptual-scale",
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        ¿Cuántas has acertado?
      </Interactive.Div>
      <Interactive.Div
        name="Llamada a la acción"
        style={{
          marginTop: 60,
          fontFamily,
          fontWeight: 600,
          fontSize: 56,
          color: "#1b1b2f",
          backgroundColor: "white",
          padding: "20px 48px",
          borderRadius: 999,
          opacity: interpolate(frame, [0.6 * fps, 0.9 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        Déjalo en los comentarios
      </Interactive.Div>
    </>
  );
};

const Cierre = Interactive.create({
  Component: TextoCierre,
  layout: "absolute-fill",
  schema: { ...Interactive.backgroundSchema },
});

export const Quiz: React.FC = () => {
  const { fps } = useVideoConfig();

  return (
    <>
      <Track name="Escenas">
        <Portada
          name="Portada"
          durationInFrames={3 * fps}
          style={{ backgroundColor: "#5b3cc4", flexDirection: "column", justifyContent: "center", alignItems: "center" }}
        />
        <Pregunta
          name="Pregunta 1"
          from={3 * fps}
          durationInFrames={7 * fps}
          numero={1}
          pregunta="¿Cuál es el planeta más grande del sistema solar?"
          opcionA="Saturno"
          opcionB="Júpiter"
          opcionC="Neptuno"
          opcionD="La Tierra"
          correcta={1}
          dato="Su diámetro es unas 11 veces el de la Tierra"
          style={{ backgroundColor: "#2b6cb0", flexDirection: "column" }}
        />
        <Pregunta
          name="Pregunta 2"
          from={10 * fps}
          durationInFrames={7 * fps}
          numero={2}
          pregunta="¿Quién pintó «La noche estrellada»?"
          opcionA="Claude Monet"
          opcionB="Pablo Picasso"
          opcionC="Vincent van Gogh"
          opcionD="Salvador Dalí"
          correcta={2}
          dato="La pintó en 1889, en Saint-Rémy-de-Provence"
          style={{ backgroundColor: "#c2410c", flexDirection: "column" }}
        />
        <Pregunta
          name="Pregunta 3"
          from={17 * fps}
          durationInFrames={7 * fps}
          numero={3}
          pregunta="¿Cuál es el río más largo de Europa?"
          opcionA="Danubio"
          opcionB="Rin"
          opcionC="Volga"
          opcionD="Sena"
          correcta={2}
          dato="Recorre unos 3.500 km por Rusia"
          style={{ backgroundColor: "#0f766e", flexDirection: "column" }}
        />
        <Pregunta
          name="Pregunta 4"
          from={24 * fps}
          durationInFrames={7 * fps}
          numero={4}
          pregunta="¿En qué año pisó el ser humano la Luna por primera vez?"
          opcionA="1965"
          opcionB="1969"
          opcionC="1972"
          opcionD="1975"
          correcta={1}
          dato="Fue con la misión Apolo 11, el 20 de julio"
          style={{ backgroundColor: "#be185d", flexDirection: "column" }}
        />
        <Pregunta
          name="Pregunta 5"
          from={31 * fps}
          durationInFrames={7 * fps}
          numero={5}
          pregunta="¿Cuál es el símbolo químico del oro?"
          opcionA="Ag"
          opcionB="Or"
          opcionC="Au"
          opcionD="Go"
          correcta={2}
          dato="Viene del latín «aurum»"
          style={{ backgroundColor: "#a16207", flexDirection: "column" }}
        />
        <Cierre
          name="Cierre"
          from={38 * fps}
          durationInFrames={3 * fps}
          style={{ backgroundColor: "#5b3cc4", flexDirection: "column", justifyContent: "center", alignItems: "center" }}
        />
      </Track>
      <Burbujas />
      <Audio name="Música y efectos" src={staticFile("quiz-audio.wav")} />
    </>
  );
};
