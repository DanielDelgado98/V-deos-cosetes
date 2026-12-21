import { Track, useVideoConfig } from "remotion";
import { Escena } from "./Escena";

export const VideoPrueba: React.FC = () => {
  const { fps } = useVideoConfig();

  return (
    <Track name="Escenas">
      <Escena
        name="Apertura"
        durationInFrames={3 * fps}
        titulo="¡Hola!"
        subtitulo="Esto es un vídeo de prueba"
        style={{
          backgroundColor: "#1d3557",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
        }}
      />
      <Escena
        name="Cierre"
        from={3 * fps}
        durationInFrames={3 * fps}
        titulo="Hecho con Remotion"
        subtitulo="React + código = vídeo"
        style={{
          backgroundColor: "#e63946",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
        }}
      />
    </Track>
  );
};
