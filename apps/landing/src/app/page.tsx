export default function HomePage() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:5173';

  return (
    <main style={{ maxWidth: 880, margin: '0 auto', padding: '4rem 1.5rem', textAlign: 'center' }}>
      <p style={{ color: '#5a8b1b', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', fontSize: 13 }}>
        Calm AI Calorie Tracking
      </p>
      <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3.25rem)', lineHeight: 1.15, margin: '0.5rem 0 1rem' }}>
        Describe your meal or snap a photo. Get calories &amp; macros in seconds.
      </h1>
      <p style={{ color: '#4d5b42', fontSize: 18, maxWidth: 600, margin: '0 auto 2rem', lineHeight: 1.6 }}>
        No giant food databases to search. Built for real home-cooked meals, daily macro clarity, and calm tracking.
      </p>
      <a
        href={appUrl}
        style={{
          display: 'inline-block',
          background: '#5a8b1b',
          color: '#ffffff',
          padding: '0.9rem 2rem',
          borderRadius: 999,
          textDecoration: 'none',
          fontWeight: 600,
          fontSize: 16,
        }}
      >
        Open Web App
      </a>
    </main>
  );
}
