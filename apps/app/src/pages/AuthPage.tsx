import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { signInWithEmail, signUpWithEmail } from '../lib/auth/authService';

interface AuthPageProps {
  mode: 'login' | 'signup';
}

export function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate();
  const { configured, setSessionUser, enterDemoMode } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSignup = mode === 'signup';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = isSignup
        ? await signUpWithEmail(name, email, password)
        : await signInWithEmail(email, password);

      if (!res.access_token) {
        setError('Please check your email to confirm your account, then log in.');
        return;
      }

      await setSessionUser(res.user, res.access_token);
      navigate(isSignup ? '/onboarding' : '/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="zc-shell" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <div className="zc-card" style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <img
            src="/icons/web/icon-192.png"
            alt="ZOLA"
            width={34}
            height={34}
            style={{ borderRadius: 10, objectFit: 'cover' }}
          />
          <h1 style={{ margin: 0, fontSize: 28, color: 'var(--zc-primary)' }}>
            ZOLA
          </h1>
        </div>
        <p style={{ margin: '0 0 20px', fontSize: 14, color: 'var(--zc-text-muted)' }}>
          {isSignup ? 'Create your account to start tracking' : 'Welcome back'}
        </p>

        {!configured && (
          <div className="zc-error">
            Backend API URL is not configured. Set <code>VITE_API_URL</code> in <code>.env</code>.
          </div>
        )}

        {error && <div className="zc-error">{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {isSignup && (
            <input
              className="zc-input"
              type="text"
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}
          <input
            className="zc-input"
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className="zc-input"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
          <button type="submit" className="zc-btn-primary" disabled={submitting || !configured}>
            {submitting ? 'Please wait...' : isSignup ? 'Create Account' : 'Log In'}
          </button>
        </form>

        <button
          type="button"
          className="zc-btn-outline"
          style={{ width: '100%', marginTop: 10 }}
          onClick={() => {
            enterDemoMode();
            navigate('/dashboard');
          }}
        >
          Preview Demo (Dummy Data)
        </button>

        <div style={{ textAlign: 'center', marginTop: 16, fontSize: 14, color: 'var(--zc-text-muted)' }}>
          {isSignup ? (
            <>
              Already have an account?{' '}
              <Link to="/auth/login" style={{ color: 'var(--zc-primary)', fontWeight: 600 }}>
                Log in
              </Link>
            </>
          ) : (
            <>
              New here?{' '}
              <Link to="/auth/signup" style={{ color: 'var(--zc-primary)', fontWeight: 600 }}>
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
