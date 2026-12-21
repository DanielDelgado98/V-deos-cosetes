import {
  Easing,
  Interactive,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const Titulo: React.FC<{ readonly children: React.ReactNode }> = ({
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <Interactive.Div
      name="Título"
      style={{
        fontFamily: "Helvetica, Arial, sans-serif",
        fontSize: 140,
        fontWeight: 800,
        color: "white",
        textAlign: "center",
        scale: interpolate(frame, [0, 1 * fps], [0.6, 1], {
          easing: Easing.spring({ damping: 200 }),
          output: "perceptual-scale",
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        opacity: interpolate(frame, [0, 0.5 * fps], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      {children}
    </Interactive.Div>
  );
};

const Subtitulo: React.FC<{ readonly children: React.ReactNode }> = ({
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <Interactive.Div
      name="Subtítulo"
      style={{
        fontFamily: "Helvetica, Arial, sans-serif",
        fontSize: 64,
        fontWeight: 400,
        color: "rgba(255, 255, 255, 0.8)",
        textAlign: "center",
        marginTop: 32,
        translate: interpolate(frame, [0.4 * fps, 1.4 * fps], ["0px 60px", "0px 0px"], {
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        opacity: interpolate(frame, [0.4 * fps, 1.2 * fps], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      {children}
    </Interactive.Div>
  );
};

const EscenaInner: React.FC<{
  readonly titulo: string;
  readonly subtitulo: string;
}> = ({ titulo, subtitulo }) => (
  <>
    <Titulo>{titulo}</Titulo>
    <Subtitulo>{subtitulo}</Subtitulo>
  </>
);

export const Escena = Interactive.create({
  Component: EscenaInner,
  layout: "absolute-fill",
  schema: {
    ...Interactive.backgroundSchema,
    titulo: { type: "string", default: "", description: "Título" },
    subtitulo: { type: "string", default: "", description: "Subtítulo" },
  },
});
