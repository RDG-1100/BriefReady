import { useLayoutEffect, useRef } from "react";
import Button from "../components/common/Button";

export default function NotFoundPage({ onBackToDashboard, onGoBack }) {
  const videoRef = useRef(null);

  useLayoutEffect(() => {
    videoRef.current?.load();
  }, []);

  return (
    <main className="not-found-page">
      <section className="not-found-layout" aria-labelledby="not-found-title">
        <div className="not-found-copy">
          <h1 id="not-found-title">Oops! You&apos;ve lost the brief.</h1>
          <p>Looks like this page didn&apos;t make it into the project scope.</p>
          <div className="not-found-actions">
            <Button onClick={onBackToDashboard}>Back to Dashboard</Button>
            <Button variant="secondary" onClick={onGoBack}>
              Go Back
            </Button>
          </div>
        </div>
        <video
          ref={videoRef}
          className="error-video"
          src="/animations/404error.webm"
          autoPlay
          muted
          playsInline
          onEnded={(event) => event.currentTarget.pause()}
          aria-label="BriefReady mascot animation"
        />
      </section>
    </main>
  );
}
