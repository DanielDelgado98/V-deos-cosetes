import { Composition } from "remotion";
import { Quiz } from "./quiz/Quiz";
import tiempos from "./quiz/tiempos.json";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="QuizCultura"
        component={Quiz}
        durationInFrames={tiempos.total}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
