import {
  Bell,
  Dumbbell,
  Flame,
  HeartPulse,
  LogOut,
  Moon,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

interface NavDrawerProps {
  open: boolean;
  fullName: string;
  email: string;
  onClose: () => void;
}

export function NavDrawer({ open, fullName, email, onClose }: NavDrawerProps) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [notifOn, setNotifOn] = useState(() => {
    try {
      return localStorage.getItem('zola_notifications') !== 'false';
    } catch {
      return true;
    }
  });

  if (!open) return null;

  const avatarSrc = (() => {
    try {
      return localStorage.getItem('zola_avatar_url') || '/icons/web/icon-192.png';
    } catch {
      return '/icons/web/icon-192.png';
    }
  })();

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  const toggleNotif = () => {
    const next = !notifOn;
    setNotifOn(next);
    try {
      localStorage.setItem('zola_notifications', String(next));
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    logout();
    onClose();
    navigate('/auth/login');
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(20, 23, 26, 0.4)',
        zIndex: 60,
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 292,
          background: 'var(--zc-surface)',
          height: '100%',
          padding: 'calc(20px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom))',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          borderLeft: '1px solid var(--zc-border)',
          boxShadow: '-8px 0 30px rgba(0, 0, 0, 0.14)',
        }}
      >
        <div>
          <div
            style={{
              background: 'var(--zc-surface-muted)',
              borderRadius: 16,
              padding: 14,
              marginBottom: 18,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img
                src={avatarSrc}
                alt="ZOLA"
                width={38}
                height={38}
                style={{ borderRadius: '50%', objectFit: 'cover' }}
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>
                  {fullName || 'ZOLA User'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--zc-text-muted)' }}>{email}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
            >
              <X size={18} />
            </button>
          </div>

          <div style={sectionLabel}>ZOLA Spaces</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 18 }}>
            <button type="button" onClick={() => go('/dashboard')} style={spaceBtnActive}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <Flame size={17} color="var(--zc-coral)" /> Nutrition Space
              </span>
              <span style={liveBadge}>Live</span>
            </button>

            <div style={spaceBtnSoon}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <Dumbbell size={17} /> Gym Buddy
              </span>
              <span style={soonBadge}>Soon</span>
            </div>

            <div style={spaceBtnSoon}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <HeartPulse size={17} /> Medi Buddy
              </span>
              <span style={soonBadge}>Soon</span>
            </div>
          </div>

          <div style={sectionLabel}>Settings</div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <button type="button" onClick={() => go('/settings/goals')} style={navBtnStyle}>
              <User size={18} /> Edit Profile &amp; Goals
            </button>
            <button
              type="button"
              onClick={toggleNotif}
              style={{ ...navBtnStyle, justifyContent: 'space-between' }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
                <Bell size={18} /> Notifications
              </span>
              <span style={{ fontSize: 12, color: notifOn ? 'var(--zc-primary)' : 'var(--zc-text-muted)', fontWeight: 700 }}>
                {notifOn ? 'On' : 'Off'}
              </span>
            </button>
            <button type="button" onClick={toggleTheme} style={navBtnStyle}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </button>
          </nav>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          style={{ ...navBtnStyle, color: 'var(--zc-danger)' }}
        >
          <LogOut size={18} /> Log Out
        </button>
      </aside>
    </div>
  );
}

const sectionLabel: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  color: 'var(--zc-text-muted)',
  margin: '0 6px 8px',
};

const navBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '11px 10px',
  background: 'transparent',
  border: 'none',
  borderRadius: 12,
  fontSize: 14,
  fontWeight: 500,
  color: 'var(--zc-text)',
  cursor: 'pointer',
  textAlign: 'left',
};

const spaceBtnActive: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '10px 12px',
  background: 'var(--zc-primary-soft)',
  border: '1px solid var(--zc-primary)',
  borderRadius: 14,
  fontSize: 14,
  fontWeight: 600,
  color: 'var(--zc-text)',
  cursor: 'pointer',
};

const spaceBtnSoon: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '10px 12px',
  background: 'var(--zc-surface-muted)',
  borderRadius: 14,
  fontSize: 14,
  fontWeight: 500,
  color: 'var(--zc-text-muted)',
};

const liveBadge: React.CSSProperties = {
  fontSize: 10,
  fontWeight: 700,
  padding: '2px 8px',
  borderRadius: 999,
  background: 'var(--zc-primary)',
  color: '#ffffff',
};

const soonBadge: React.CSSProperties = {
  fontSize: 10,
  fontWeight: 700,
  padding: '2px 8px',
  borderRadius: 999,
  background: 'var(--zc-surface)',
  color: 'var(--zc-text-muted)',
};
