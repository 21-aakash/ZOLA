interface PhoneShowcaseProps {
  variant?: 'hero' | 'full';
}

export function PhoneShowcase({ variant = 'hero' }: PhoneShowcaseProps) {
  const isHero = variant === 'hero';

  return (
    <div className={`zola-showcase ${isHero ? 'is-hero' : 'is-full'}`} aria-hidden={isHero}>
      {/* Floating Left Callout */}
      <div className="zola-float-badge zola-float-left">
        <div className="zola-float-dot" />
        <div>
          <strong>Text &amp; Photo AI</strong>
          <span>Logs home-cooked meals in seconds</span>
        </div>
      </div>

      {/* Left Phone: Dark Mode AI Scanner */}
      <div className="zola-device zola-device-side zola-device-left">
        <div className="zola-bezel zola-bezel-dark">
          <div className="zola-island" />
          <div className="zola-screen zola-screen-dark">
            <div className="zola-status-row">
              <span>11:37</span>
              <span>5G</span>
            </div>
            <div className="zola-mini-head">
              <img src="/zola-icon.png" alt="" width={22} height={22} style={{ borderRadius: 6 }} />
              <span style={{ fontWeight: 700, fontSize: 12 }}>Ask ZOLA AI</span>
            </div>
            <div className="zola-dark-scan">
              <img src="/meal-scan.jpg" alt="Scanned meal" />
              <div className="zola-scan-line" />
              <span className="zola-scan-tag">Scanning plate...</span>
            </div>
            <div className="zola-dark-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 11 }}>
                <span>Salmon &amp; Avocado</span>
                <span style={{ color: '#2dd4bf' }}>520 kcal</span>
              </div>
              <div style={{ fontSize: 10, color: '#9aa4b2', marginTop: 3 }}>
                P 38g · C 44g · F 21g · 420g
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Center Phone: Real ZOLA Nutrition Dashboard */}
      <div className="zola-device zola-device-center">
        <div className="zola-bezel">
          <div className="zola-island" />
          <div className="zola-screen">
            <div className="zola-status-row">
              <span>11:37</span>
              <span>5G</span>
            </div>

            <div className="zola-app-top">
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <img src="/zola-icon.png" alt="ZOLA" width={24} height={24} style={{ borderRadius: '50%' }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 11, lineHeight: 1.1 }}>ZOLA</div>
                  <div style={{ fontSize: 9, color: '#6b7280' }}>Nutrition Space</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <span className="zola-mini-ico">☾</span>
                <span className="zola-mini-ico">↻</span>
                <span className="zola-mini-ico">⊞</span>
              </div>
            </div>

            <div className="zola-date-pill">
              <span>Today · Sun, Dec 13</span>
              <span>⌄</span>
            </div>

            <div className="zola-week-row">
              {['7', '8', '9', '10', '11', '12', '13'].map((d, i) => (
                <span key={d} className={`zola-day ${i === 6 ? 'active' : ''}`}>
                  {d}
                </span>
              ))}
            </div>

            <div className="zola-cal-card">
              <div>
                <div style={{ fontWeight: 800, fontSize: 18, lineHeight: 1.1 }}>
                  770 <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>/2,391</span>
                </div>
                <div style={{ fontSize: 9, color: '#6b7280', marginTop: 2 }}>Calories Today</div>
              </div>
              <div className="zola-ring-badge" style={{ borderColor: '#ff6b4a' }}>
                🔥
              </div>
            </div>

            <div className="zola-macro-row">
              <div className="zola-macro-mini">
                <strong>117g</strong>
                <span>Protein Left</span>
                <div className="zola-mini-ring" style={{ borderTopColor: '#ff6b4a' }} />
              </div>
              <div className="zola-macro-mini">
                <strong>187g</strong>
                <span>Carbs Left</span>
                <div className="zola-mini-ring" style={{ borderTopColor: '#f59e0b', borderRightColor: '#f59e0b' }} />
              </div>
              <div className="zola-macro-mini">
                <strong>43g</strong>
                <span>Fat Left</span>
                <div className="zola-mini-ring" style={{ borderTopColor: '#18a49e', borderRightColor: '#18a49e' }} />
              </div>
            </div>

            <div className="zola-meal-mini">
              <div style={{ fontWeight: 700, fontSize: 11 }}>Bananas (2 pieces)</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 10 }}>
                <span style={{ color: '#18a49e', fontWeight: 700 }}>210 kcal</span>
                <span style={{ color: '#6b7280' }}>C 54g · P 3g · F 1g</span>
              </div>
            </div>

            <div className="zola-bottom-dock">
              <div className="zola-dock-pill">
                <span className="active">Home</span>
                <span>History</span>
                <span>Profile</span>
              </div>
              <div className="zola-dock-plus">+</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Phone: Goals, Consistency & Future ZOLA Spaces */}
      <div className="zola-device zola-device-side zola-device-right">
        <div className="zola-bezel">
          <div className="zola-island" />
          <div className="zola-screen">
            <div className="zola-status-row">
              <span>11:37</span>
              <span>5G</span>
            </div>
            <div style={{ fontWeight: 700, fontSize: 13, margin: '6px 0 8px' }}>ZOLA Spaces</div>

            <div className="zola-space-card is-live">
              <span className="zola-space-tag">Live</span>
              <strong>Nutrition &amp; Macros</strong>
              <p>Mifflin-St Jeor · 2,391 kcal</p>
            </div>

            <div className="zola-space-card">
              <span className="zola-space-tag soon">Next</span>
              <strong>Gym &amp; Consistency</strong>
              <p>Exercise plan &amp; streaks</p>
            </div>

            <div className="zola-space-card">
              <span className="zola-space-tag soon">Next</span>
              <strong>Second Brain &amp; Plan</strong>
              <p>Todos, links &amp; ontology</p>
            </div>

            <div className="zola-space-card">
              <span className="zola-space-tag soon">Next</span>
              <strong>Mental Wellbeing</strong>
              <p>Mood &amp; calm reflection</p>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Right Callout */}
      <div className="zola-float-badge zola-float-right">
        <span className="zola-float-pill">Web &amp; Android</span>
        <span className="zola-float-sub">Light &amp; Dark Mode Built-in</span>
      </div>
    </div>
  );
}
