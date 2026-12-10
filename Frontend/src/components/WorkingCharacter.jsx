import { useEffect, useRef, useState } from "react";

const ARRIVAL_DURATION_MS = 3000; // 30 frames at 100 ms each.
let nextAnimationRun = 0;

function WorkingCharacter() {
  const [isWorking, setIsWorking] = useState(false);
  const [runId, setRunId] = useState(null);
  const timeoutRef = useRef(null);

  useEffect(
    () => {
      setRunId(`${Date.now()}-${++nextAnimationRun}`);
      return () => {
        if (timeoutRef.current !== null) {
          window.clearTimeout(timeoutRef.current);
        }
      };
    },
    [],
  );

  const handleArrivalLoad = () => {
    if (timeoutRef.current !== null) return;
    timeoutRef.current = window.setTimeout(() => {
      timeoutRef.current = null;
      setIsWorking(true);
    }, ARRIVAL_DURATION_MS);
  };

  return (
    <div className="working-character">
      {runId && (
        <img
          key={isWorking ? "typing" : "arrival"}
          src={
            isWorking
              ? "/animations/typing-loop.gif"
              : `/animations/anim.gif?v=2&run=${runId}`
          }
          alt="Character working on a laptop"
          onLoad={isWorking ? undefined : handleArrivalLoad}
        />
      )}
    </div>
  );
}

export default WorkingCharacter;
