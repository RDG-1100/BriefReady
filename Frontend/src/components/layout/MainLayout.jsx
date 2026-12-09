export default function MainLayout({ children }) {
  return (
    <div className="app-shell">
      <main className="main-content">{children}</main>
    </div>
  );
}
