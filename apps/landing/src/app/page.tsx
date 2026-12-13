export default function HomePage() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://127.0.0.1:5173';

  return (
    <>
      <section className="zola-hero">
        <div className="zola-hero-grid" aria-hidden="true" />

        <nav className="zola-nav" aria-label="Primary">
          <a href="#" className="zola-brand">
            ZOLA
          </a>

          <div className="zola-nav-links">
            <a href="#product">Product</a>
            <a href="#use-cases">Use Cases</a>
            <a href="#about">About</a>
          </div>

          <a href={appUrl} className="zola-get-started">
            <span>Get Started</span>
            <span className="zola-get-started-dot" aria-hidden="true">
              ↗
            </span>
          </a>
        </nav>

        <div className="zola-hero-content">
          <h1 className="zola-hero-title">
            Hi, I&apos;m ZOLA—
            <br />
            Your Personal <span>AI Companion</span>
          </h1>

          <p className="zola-hero-sub">
            I can track your meals and macros by text or photo today, and help
            you plan your day, check in on your mood, and log workouts as we
            grow together.
          </p>

          <div className="zola-hero-ctas">
            <a href={appUrl} className="zola-btn-dark">
              Open Web App
            </a>
            <a href="#use-cases" className="zola-btn-light">
              Explore Roadmap
            </a>
          </div>
        </div>

        <div className="zola-phone-wrap" aria-hidden="true">
          <div className="zola-phone">
            <div className="zola-phone-notch" />
            <div className="zola-phone-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 10,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                <span>Today</span>
                <span style={{ color: '#5a8b1b' }}>770 / 2,391 kcal</span>
              </div>
              <div
                style={{
                  background: '#ffffff',
                  borderRadius: 12,
                  padding: 12,
                  fontSize: 13,
                  marginBottom: 8,
                }}
              >
                <div style={{ fontWeight: 700 }}>Paneer bhurji &amp; 3 phulka</div>
                <div style={{ color: '#52605d', fontSize: 12, marginTop: 4 }}>
                  560 kcal · C 58g · P 29g · F 22g
                </div>
              </div>
              <div
                style={{
                  background: '#ffffff',
                  borderRadius: 999,
                  padding: '9px 14px',
                  fontSize: 12,
                  color: '#52605d',
                }}
              >
                What did you eat?
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="use-cases" className="zola-section">
        <h2 className="zola-section-title">One calm assistant, built in stages</h2>
        <p className="zola-section-sub">
          Starting with effortless AI nutrition tracking—expanding thoughtfully
          into everyday wellness and productivity.
        </p>

        <div className="zola-grid-4">
          <div className="zola-card" id="product">
            <span className="zola-badge zola-badge-live">Live Now</span>
            <h3>Food &amp; Macros</h3>
            <p>
              Log home-cooked or restaurant meals by plain text or photo. Get
              itemized calories, carbs, protein, and fat in seconds.
            </p>
          </div>

          <div className="zola-card">
            <span className="zola-badge zola-badge-soon">Coming Next</span>
            <h3>Mental Health &amp; Mood</h3>
            <p>
              Quick, zero-guilt daily mood check-ins and gentle reflection notes
              to spot patterns over weeks.
            </p>
          </div>

          <div className="zola-card">
            <span className="zola-badge zola-badge-soon">Coming Next</span>
            <h3>Plan My Day</h3>
            <p>
              Turn scattered thoughts into a calm, realistic daily plan without
              overwhelming task lists.
            </p>
          </div>

          <div className="zola-card">
            <span className="zola-badge zola-badge-soon">Coming Next</span>
            <h3>Gym &amp; Movement</h3>
            <p>
              Log workouts in plain language alongside your meals to see your
              full energy balance.
            </p>
          </div>
        </div>
      </section>

      <section id="about" className="zola-section" style={{ paddingTop: 0 }}>
        <div
          className="zola-card"
          style={{
            textAlign: 'center',
            padding: '36px 24px',
            background: '#ffffff',
          }}
        >
          <h2 style={{ margin: '0 0 10px', fontSize: 22 }}>
            Ready to try ZOLA?
          </h2>
          <p
            style={{
              margin: '0 auto 20px',
              maxWidth: 460,
              color: 'var(--zola-ink-muted)',
              fontSize: 14,
              lineHeight: 1.6,
            }}
          >
            Start with AI calorie &amp; macro tracking in your browser or on
            Android.
          </p>
          <a href={appUrl} className="zola-btn-dark">
            Open ZOLA App
          </a>
        </div>
      </section>

      <footer className="zola-footer">
        ZOLA · Your Personal AI Companion
      </footer>
    </>
  );
}
