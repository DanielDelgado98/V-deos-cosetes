import { Composition } from "remotion";
import { Saludo } from "./saludo/Saludo";
import { VideoPrueba } from "./VideoPrueba";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="VideoPrueba"
        component={VideoPrueba}
        durationInFrames={180}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="Saludo"
        component={Saludo}
        durationInFrames={450}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
