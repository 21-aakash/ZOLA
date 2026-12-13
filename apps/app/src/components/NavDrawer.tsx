import { Calendar, Home, LogOut, Moon, Sun, User, X } from 'lucide-react';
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

  if (!open) return null;

  const go = (path: string) => {
    onClose();
    navigate(path);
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
        background: 'rgba(27, 36, 19, 0.35)',
        zIndex: 60,
        display: 'flex',
      }}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 280,
          background: 'var(--zc-surface)',
          height: '100%',
          padding: 'calc(20px + env(safe-area-inset-top)) 16px 24px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div
            style={{
              background: 'var(--zc-bg)',
              borderRadius: 14,
              padding: 14,
              marginBottom: 16,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img
                src="/icons/web/icon-192.png"
                alt="ZOLA"
                width={32}
                height={32}
                style={{ borderRadius: 9, objectFit: 'cover' }}
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--zc-primary)' }}>
                  ZOLA
                </div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>
                  {fullName || 'User'}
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

          <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <button
              type="button"
              onClick={() => go('/dashboard')}
              style={navBtnStyle}
            >
              <Home size={18} /> Dashboard
            </button>
            <button
              type="button"
              onClick={() => go('/history')}
              style={navBtnStyle}
            >
              <Calendar size={18} /> Meal History
            </button>
            <button
              type="button"
              onClick={() => go('/settings/goals')}
              style={navBtnStyle}
            >
              <User size={18} /> My Profile &amp; Goals
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              style={navBtnStyle}
            >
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

const navBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '12px 10px',
  background: 'transparent',
  border: 'none',
  borderRadius: 10,
  fontSize: 15,
  fontWeight: 500,
  color: 'var(--zc-text)',
  cursor: 'pointer',
  textAlign: 'left',
};
