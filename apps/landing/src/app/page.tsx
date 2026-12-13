import { PhoneShowcase } from '../components/PhoneShowcase';

export default function HomePage() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://127.0.0.1:5173';

  return (
    <>
      <section className="zola-hero">
        <div className="zola-hero-grid" aria-hidden="true" />

        <nav className="zola-nav" aria-label="Primary">
          <a href="#" className="zola-brand">
            <img
              src="/zola-icon.png"
              alt="ZOLA"
              width={28}
              height={28}
              style={{ borderRadius: 8, objectFit: 'cover' }}
            />
            <span>ZOLA</span>
          </a>

          <div className="zola-nav-links">
            <a href="#product">Product</a>
            <a href="#use-cases">Use Cases</a>
            <a href="#footer">About</a>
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
            Hi, I&apos;m ZOLA. Your Personal <em>AI Companion</em>
          </h1>

          <p className="zola-hero-sub">
            Start with AI calorie and macro tracking by text or photo today,
            and grow with ZOLA into daily planning, gym consistency,
            second-brain links, and mental wellbeing.
          </p>

          <div className="zola-store-row">
            <a href={appUrl} className="zola-store-btn">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M3.61 1.814L13.793 12 3.61 22.186a1.75 1.75 0 0 1-.61-1.334V3.148c0-.517.224-.998.61-1.334zm11.244 11.246l2.63 2.63-9.84 5.612 7.21-8.242zm3.572-3.572l2.92 1.666c.872.497.872 1.195 0 1.692l-2.92 1.666-2.924-2.512 2.924-2.512zM7.644 2.698l9.84 5.612-2.63 2.63-7.21-8.242z" />
              </svg>
              <span>
                <span className="zola-store-small">Get it on</span>
                <span className="zola-store-big">Google Play</span>
              </span>
            </a>

            <a href={appUrl} className="zola-store-btn">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
              </svg>
              <span>
                <span className="zola-store-small">Download on the</span>
                <span className="zola-store-big">App Store</span>
              </span>
            </a>
          </div>
        </div>

        <PhoneShowcase variant="hero" />
      </section>

      <section id="use-cases" className="zola-section">
        <h2 className="zola-section-title">One calm assistant, built in stages</h2>
        <p className="zola-section-sub">
          Starting with AI nutrition tracking, and expanding thoughtfully into
          habits, workouts, second-brain planning, and wellbeing.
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
            <h3>Gym &amp; Consistency</h3>
            <p>
              Follow your preferred exercise plan, track workout consistency,
              and get calm AI guidance.
            </p>
          </div>

          <div className="zola-card">
            <span className="zola-badge zola-badge-soon">Coming Next</span>
            <h3>Productivity &amp; Brain</h3>
            <p>
              Plan your day, manage work to-dos, save links, and organize your
              personal ontology in one place.
            </p>
          </div>

          <div className="zola-card">
            <span className="zola-badge zola-badge-soon">Coming Next</span>
            <h3>Wellbeing &amp; Medical</h3>
            <p>
              Mental wellbeing spaces and a calm medical assistant to help
              interpret reports and daily health context.
            </p>
          </div>
        </div>
      </section>

      <footer id="footer" className="zola-footer">
        <div className="zola-footer-inner">
          <div className="zola-footer-brand">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <img
                src="/zola-icon.png"
                alt="ZOLA"
                width={26}
                height={26}
                style={{ borderRadius: 7, objectFit: 'cover' }}
              />
              <span style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic', fontSize: 24, color: 'var(--zola-ink)' }}>
                ZOLA
              </span>
            </div>
            <p style={{ margin: '8px 0 0', maxWidth: 300, lineHeight: 1.5 }}>
              Your calm personal AI companion for nutrition, habits, and daily clarity.
            </p>
          </div>

          <div className="zola-footer-links">
            <a href="#product">Product</a>
            <a href="#use-cases">Use Cases</a>
            <a href={appUrl}>Open Web App</a>
          </div>
        </div>

        <div className="zola-footer-bottom">
          <span>© {new Date().getFullYear()} ZOLA. Built for Web &amp; Android.</span>
        </div>
      </footer>
    </>
  );
}
