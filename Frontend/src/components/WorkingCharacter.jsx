import { useEffect, useRef, useState } from "react";

const ARRIVAL_DURATION_MS = 8800; // 88 frames at 100 ms each.
let nextAnimationRun = 0;

function WorkingCharacter() {
  const [isTyping, setIsTyping] = useState(false);
  const [runId, setRunId] = useState(null);
  const timeoutRef = useRef(null);

  useEffect(() => {
    setRunId(`${Date.now()}-${++nextAnimationRun}`);

    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleArrivalLoad = () => {
    if (timeoutRef.current !== null) return;
    timeoutRef.current = window.setTimeout(() => {
      timeoutRef.current = null;
      setIsTyping(true);
    }, ARRIVAL_DURATION_MS);
  };

  return (
    <div className="working-character">
      {runId && (
        <>
          <img
            className={`working-character-image${isTyping ? "" : " is-visible"}`}
            src={`/animations/walk-and-type-arrival.gif?run=${runId}`}
            alt={isTyping ? "" : "Character walking to a desk and typing"}
            aria-hidden={isTyping}
            onLoad={handleArrivalLoad}
            onError={() => console.error("Failed to load the arrival animation")}
          />
          <img
            className={`working-character-image${isTyping ? " is-visible" : ""}`}
            src={`/animations/walk-and-type-typing-loop.gif?run=${runId}`}
            alt={isTyping ? "Character typing on a laptop" : ""}
            aria-hidden={!isTyping}
            onError={() => console.error("Failed to load the typing loop")}
          />
        </>
      )}
    </div>
  );
}

export default WorkingCharacter;
