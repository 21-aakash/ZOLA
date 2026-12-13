import { Calendar, Grid3X3, Home, Plus, User } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

interface BottomNavBarProps {
  onAddClick: () => void;
}

export function BottomNavBar({ onAddClick }: BottomNavBarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const tabs = [
    { label: 'Home', path: '/dashboard', icon: Home },
    { label: 'History', path: '/history', icon: Calendar },
    { label: 'Year', path: '/year', icon: Grid3X3 },
    { label: 'Profile', path: '/settings/goals', icon: User },
  ];

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 'calc(14px + env(safe-area-inset-bottom))',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 32px)',
        maxWidth: 448,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        zIndex: 40,
      }}
    >
      <nav
        aria-label="Bottom navigation"
        style={{
          flex: 1,
          background: 'var(--zc-surface-glass)',
          backdropFilter: 'blur(12px)',
          border: '1px solid var(--zc-border)',
          borderRadius: 999,
          padding: 5,
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          boxShadow: '0 8px 28px rgba(17, 24, 39, 0.08)',
        }}
      >
        {tabs.map(({ label, path, icon: Icon }) => {
          const active = pathname === path;
          return (
            <button
              key={path}
              type="button"
              onClick={() => navigate(path)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                padding: '7px 4px',
                borderRadius: 999,
                border: 'none',
                background: active ? 'var(--zc-surface-muted)' : 'transparent',
                color: active ? 'var(--zc-text)' : 'var(--zc-text-muted)',
                fontWeight: active ? 700 : 500,
                fontSize: 11,
                cursor: 'pointer',
              }}
            >
              <Icon size={18} strokeWidth={active ? 2.4 : 2} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={onAddClick}
        aria-label="Log meal"
        style={{
          width: 54,
          height: 54,
          borderRadius: '50%',
          border: 'none',
          background: 'var(--zc-btn-bg)',
          color: 'var(--zc-btn-fg)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 8px 24px rgba(20, 23, 26, 0.25)',
          cursor: 'pointer',
          flexShrink: 0,
        }}
      >
        <Plus size={24} strokeWidth={2.5} />
      </button>
    </div>
  );
}
