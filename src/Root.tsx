import { Composition } from "remotion";
import { Quiz } from "./quiz/Quiz";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="QuizCultura"
        component={Quiz}
        durationInFrames={1230}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
