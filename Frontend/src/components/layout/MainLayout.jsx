import ParticleBackground from "../landing/ParticleBackground";

export default function MainLayout({ children, workspace = false }) {
  return (
    <div className={`app-shell${workspace ? " workspace-shell" : ""}`}>
      {workspace && <ParticleBackground />}
      <main className={`main-content${workspace ? " workspace-content" : ""}`}>
        {children}
      </main>
    </div>
  );
}
