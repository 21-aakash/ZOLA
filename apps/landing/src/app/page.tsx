export default function HomePage() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://127.0.0.1:5173';

  return (
    <>
      <section className="zola-hero">
        <img
          src="/zola-hero.jpg"
          alt=""
          aria-hidden="true"
          className="zola-hero-bg"
        />
        <div className="zola-hero-scrim" aria-hidden="true" />

        <nav className="zola-nav" aria-label="Primary">
          <a href="#" className="zola-brand">
            <img
              src="/zola-mascot.jpg"
              alt="ZOLA"
              width={28}
              height={28}
              style={{ borderRadius: '50%', objectFit: 'cover' }}
            />
            <span>ZOLA</span>
          </a>

          <div className="zola-nav-links">
            <a href="#how">How it works</a>
            <a href="#why">Why ZOLA</a>
            <a href="#faq">FAQ</a>
          </div>

          <a href={appUrl} className="zola-pill-cta">
            Start tracking free
          </a>
        </nav>

        <div className="zola-hero-content">
          <h1 className="zola-hero-title">
            Calorie tracking that
            <br />
            <em>feels calm</em> every day
          </h1>

          <p className="zola-hero-sub">
            Describe what you ate in plain words or snap a photo. ZOLA identifies
            ingredients, estimates portions in grams, and returns calories, carbs,
            protein, and fat in seconds—built for real home-cooked meals.
          </p>

          <div className="zola-hero-actions">
            <a href={appUrl} className="zola-pill-cta zola-hero-btn">
              Open ZOLA App
            </a>
            <span className="zola-hero-meta">
              Available on Web &amp; Android · No database search required
            </span>
          </div>
        </div>
      </section>

      <section id="how" className="zola-section">
        <h2 className="zola-section-title">How ZOLA works</h2>
        <p className="zola-section-sub">
          Three quiet steps from plate to clarity—no barcode hunting, no red
          warnings, no clutter.
        </p>

        <div className="zola-grid-3">
          <div className="zola-card">
            <span className="zola-step-num">1</span>
            <h3>Set your body targets</h3>
            <p>
              Enter your height, weight, age, and activity level. ZOLA calculates
              your daily calorie and macro targets using the Mifflin-St Jeor
              equation, with full manual override anytime.
            </p>
          </div>

          <div className="zola-card">
            <span className="zola-step-num">2</span>
            <h3>Type or photograph a meal</h3>
            <p>
              Write &ldquo;paneer bhurji, 3 phulka and salad&rdquo; or snap a
              photo of your plate. AI breaks down each component with estimated
              grams and macros.
            </p>
          </div>

          <div className="zola-card">
            <span className="zola-step-num">3</span>
            <h3>Review your day &amp; history</h3>
            <p>
              Watch calories, carbs, protein, and fat fill gently across the day,
              adjust any entry by hand, and revisit past days on your calendar.
            </p>
          </div>
        </div>
      </section>

      <section id="why" className="zola-section" style={{ paddingTop: 16 }}>
        <h2 className="zola-section-title">Calm by design</h2>
        <p className="zola-section-sub">
          Built around how people actually cook and eat, not supermarket barcodes.
        </p>

        <div className="zola-grid-3">
          <div className="zola-card">
            <h3>Home-cooked &amp; regional food</h3>
            <p>
              Describe dishes in your own words without squeezing homemade meals
              into generic packaged database entries.
            </p>
          </div>

          <div className="zola-card">
            <h3>Editable down to the gram</h3>
            <p>
              Every AI estimate opens in a clean review sheet so you can tweak
              titles, grams, or macros before saving.
            </p>
          </div>

          <div className="zola-card">
            <h3>No guilt, no noise</h3>
            <p>
              Clear daily progress rings and neutral meal notes—focused purely on
              helping you see the pattern.
            </p>
          </div>
        </div>
      </section>

      <section id="faq" className="zola-section" style={{ paddingTop: 16 }}>
        <h2 className="zola-section-title">Questions</h2>
        <div className="zola-grid-3" style={{ marginTop: 28 }}>
          <div className="zola-card">
            <h3>How are targets calculated?</h3>
            <p>
              Using the Mifflin-St Jeor BMR formula multiplied by your activity
              level, adjusted for fat loss, maintenance, or muscle gain.
            </p>
          </div>
          <div className="zola-card">
            <h3>Can I edit AI estimates?</h3>
            <p>
              Yes. You can adjust any meal&apos;s title, date, or item calories
              and macros both before saving and from your history.
            </p>
          </div>
          <div className="zola-card">
            <h3>Does it work on mobile?</h3>
            <p>
              Yes—ZOLA is mobile-first in the browser and packaged for Android
              via Capacitor.
            </p>
          </div>
        </div>
      </section>

      <footer className="zola-footer">
        ZOLA · Calm AI Calorie &amp; Macro Tracker
      </footer>
    </>
  );
}
