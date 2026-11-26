"use client";

// Last-resort boundary for failures in the root layout itself. Must render its
// own <html>/<body> and can't rely on app CSS having loaded.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#f7f5f0", color: "#1b1a17", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <div style={{ textAlign: "center", maxWidth: 360, padding: 16 }}>
          <h1 style={{ fontSize: 22, fontWeight: 600 }}>The app failed to load</h1>
          <p style={{ fontSize: 14, color: "#57534b" }}>Please refresh. If it keeps happening, contact support{error.digest ? ` with reference ${error.digest}` : ""}.</p>
          <button onClick={reset} style={{ marginTop: 12, padding: "8px 14px", borderRadius: 8, border: "1px solid #d3ccbe", background: "#fff", cursor: "pointer" }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
