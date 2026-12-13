import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Camera } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BottomNavBar } from '../components/BottomNavBar';
import { useAuth } from '../context/AuthContext';
import {
  calculateDailyTargets,
  cmToFeetInches,
  feetInchesToCm,
  kgToLbs,
  lbsToKg,
  type ActivityLevel,
  type GoalType,
  type Sex,
} from '../lib/nutrition/goals';
import { upsertUserProfile } from '../lib/profile/profileService';

export function OnboardingPage({ isSettings = false }: { isSettings?: boolean }) {
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useAuth();

  const [fullName, setFullName] = useState(
    profile?.full_name || user?.full_name || '',
  );
  const [sex, setSex] = useState<Sex>(profile?.sex ?? 'male');
  const [age, setAge] = useState(profile?.age ?? 25);
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft'>('cm');
  const [heightCm, setHeightCm] = useState(profile?.height_cm ?? 170);
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg');
  const [weightKg, setWeightKg] = useState(profile?.weight_kg ?? 60);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    profile?.activity_level ?? 'moderate',
  );
  const [goal, setGoal] = useState<GoalType>(profile?.goal ?? 'maintain');

  const computed = calculateDailyTargets({
    sex,
    age,
    height_cm: heightCm,
    weight_kg: weightKg,
    activity_level: activityLevel,
    goal,
  });

  const [manualOverride, setManualOverride] = useState(false);
  const [targetCalories, setTargetCalories] = useState(
    profile?.target_calories ?? computed.target_calories,
  );
  const [targetCarbs, setTargetCarbs] = useState(
    profile?.target_carbs_g ?? computed.target_carbs_g,
  );
  const [targetProtein, setTargetProtein] = useState(
    profile?.target_protein_g ?? computed.target_protein_g,
  );
  const [targetFat, setTargetFat] = useState(profile?.target_fat_g ?? computed.target_fat_g);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const avatarRef = useRef<HTMLInputElement>(null);
  const [avatarUrl, setAvatarUrl] = useState<string>(() => {
    try {
      return localStorage.getItem('zola_avatar_url') || '/icons/web/icon-192.png';
    } catch {
      return '/icons/web/icon-192.png';
    }
  });
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('zola_notifications') !== 'false';
    } catch {
      return true;
    }
  });

  const handleAvatarChange = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
        try {
          localStorage.setItem('zola_avatar_url', reader.result);
        } catch {
          // ignore
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleNotifications = () => {
    const next = !notificationsEnabled;
    setNotificationsEnabled(next);
    try {
      localStorage.setItem('zola_notifications', String(next));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!manualOverride) {
      setTargetCalories(computed.target_calories);
      setTargetCarbs(computed.target_carbs_g);
      setTargetProtein(computed.target_protein_g);
      setTargetFat(computed.target_fat_g);
    }
  }, [
    manualOverride,
    computed.target_calories,
    computed.target_carbs_g,
    computed.target_protein_g,
    computed.target_fat_g,
  ]);

  const { feet, inches } = cmToFeetInches(heightCm);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setSaving(true);
    try {
      await upsertUserProfile(user.id, {
        full_name: fullName.trim() || 'User',
        sex,
        age,
        height_cm: heightCm,
        weight_kg: weightKg,
        activity_level: activityLevel,
        goal,
        target_calories: targetCalories,
        target_carbs_g: targetCarbs,
        target_protein_g: targetProtein,
        target_fat_g: targetFat,
      });
      await refreshProfile();
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="zc-shell">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        {isSettings && (
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            aria-label="Back"
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 4 }}
          >
            <ArrowLeft size={22} />
          </button>
        )}
        <h1 style={{ margin: 0, fontSize: 20 }}>
          {isSettings ? 'My Profile & Goals' : 'Set Up Your Goals'}
        </h1>
      </div>

      {error && <div className="zc-error">{error}</div>}

      <form onSubmit={handleSave}>
        <div className="zc-card">
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 12 }}>Physical Profile</div>

          {isSettings && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
              <img
                src={avatarUrl}
                alt="Profile"
                width={56}
                height={56}
                style={{ borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--zc-border)' }}
              />
              <div>
                <input
                  ref={avatarRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleAvatarChange(e.target.files?.[0])}
                />
                <button
                  type="button"
                  className="zc-btn-outline"
                  onClick={() => avatarRef.current?.click()}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', fontSize: 13 }}
                >
                  <Camera size={14} /> Change Photo
                </button>
              </div>
            </div>
          )}

          <label style={labelStyle}>Full Name</label>
          <input
            className="zc-input"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            style={{ marginBottom: 12 }}
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <label style={labelStyle}>Height</label>
            <div className="zc-pill-group">
              <button
                type="button"
                className={`zc-pill ${heightUnit === 'cm' ? 'active' : ''}`}
                onClick={() => setHeightUnit('cm')}
              >
                cm
              </button>
              <button
                type="button"
                className={`zc-pill ${heightUnit === 'ft' ? 'active' : ''}`}
                onClick={() => setHeightUnit('ft')}
              >
                ft / in
              </button>
            </div>
          </div>

          {heightUnit === 'cm' ? (
            <input
              className="zc-input"
              type="number"
              value={heightCm}
              onChange={(e) => setHeightCm(Number(e.target.value) || 0)}
              style={{ marginBottom: 12 }}
            />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
              <input
                className="zc-input"
                type="number"
                value={feet}
                aria-label="Feet"
                onChange={(e) => setHeightCm(feetInchesToCm(Number(e.target.value) || 0, inches))}
              />
              <input
                className="zc-input"
                type="number"
                value={inches}
                aria-label="Inches"
                onChange={(e) => setHeightCm(feetInchesToCm(feet, Number(e.target.value) || 0))}
              />
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <label style={labelStyle}>Weight</label>
            <div className="zc-pill-group">
              <button
                type="button"
                className={`zc-pill ${weightUnit === 'kg' ? 'active' : ''}`}
                onClick={() => setWeightUnit('kg')}
              >
                kg
              </button>
              <button
                type="button"
                className={`zc-pill ${weightUnit === 'lb' ? 'active' : ''}`}
                onClick={() => setWeightUnit('lb')}
              >
                lb
              </button>
            </div>
          </div>

          <input
            className="zc-input"
            type="number"
            step="0.1"
            value={weightUnit === 'kg' ? weightKg : kgToLbs(weightKg)}
            onChange={(e) => {
              const v = Number(e.target.value) || 0;
              setWeightKg(weightUnit === 'kg' ? v : lbsToKg(v));
            }}
            style={{ marginBottom: 12 }}
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
            <div>
              <label style={labelStyle}>Age</label>
              <input
                className="zc-input"
                type="number"
                min={13}
                max={120}
                value={age}
                onChange={(e) => setAge(Number(e.target.value) || 25)}
              />
            </div>
            <div>
              <label style={labelStyle}>Gender</label>
              <div className="zc-pill-group" style={{ width: '100%', justifyContent: 'space-between' }}>
                <button
                  type="button"
                  className={`zc-pill ${sex === 'male' ? 'active' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setSex('male')}
                >
                  Male
                </button>
                <button
                  type="button"
                  className={`zc-pill ${sex === 'female' ? 'active' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setSex('female')}
                >
                  Female
                </button>
              </div>
            </div>
          </div>

          <label style={labelStyle}>Activity Level</label>
          <select
            className="zc-input"
            value={activityLevel}
            onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
            style={{ marginBottom: 12 }}
          >
            <option value="sedentary">Sedentary (little or no exercise)</option>
            <option value="light">Light (1–3 days/week)</option>
            <option value="moderate">Moderate (3–5 days/week)</option>
            <option value="active">Active (6–7 days/week)</option>
            <option value="very_active">Very Active (physical job / 2x/day)</option>
          </select>

          <label style={labelStyle}>Goal</label>
          <select
            className="zc-input"
            value={goal}
            onChange={(e) => setGoal(e.target.value as GoalType)}
          >
            <option value="lose">Lose Weight (-500 kcal/day)</option>
            <option value="maintain">Maintain Weight</option>
            <option value="gain">Gain Muscle (+300 kcal/day)</option>
          </select>
        </div>

        <div className="zc-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div style={{ fontWeight: 700, fontSize: 16 }}>Daily Targets (Mifflin-St Jeor)</div>
            <button
              type="button"
              onClick={() => setManualOverride((m) => !m)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--zc-primary)',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              {manualOverride ? 'Use Auto' : 'Customize'}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
            <div>
              <label style={labelStyle}>Calories (kcal)</label>
              <input
                className="zc-input"
                type="number"
                disabled={!manualOverride}
                value={targetCalories}
                onChange={(e) => setTargetCalories(Number(e.target.value) || 1200)}
              />
            </div>
            <div>
              <label style={labelStyle}>Carbs (g)</label>
              <input
                className="zc-input"
                type="number"
                disabled={!manualOverride}
                value={targetCarbs}
                onChange={(e) => setTargetCarbs(Number(e.target.value) || 0)}
              />
            </div>
            <div>
              <label style={labelStyle}>Protein (g)</label>
              <input
                className="zc-input"
                type="number"
                disabled={!manualOverride}
                value={targetProtein}
                onChange={(e) => setTargetProtein(Number(e.target.value) || 0)}
              />
            </div>
            <div>
              <label style={labelStyle}>Fat (g)</label>
              <input
                className="zc-input"
                type="number"
                disabled={!manualOverride}
                value={targetFat}
                onChange={(e) => setTargetFat(Number(e.target.value) || 0)}
              />
            </div>
          </div>
        </div>

        {isSettings && (
          <div
            className="zc-card"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>Meal Reminders</div>
              <div style={{ fontSize: 12, color: 'var(--zc-text-muted)' }}>
                Gentle daily notifications to log meals
              </div>
            </div>
            <button
              type="button"
              onClick={toggleNotifications}
              className={`zc-pill ${notificationsEnabled ? 'active' : ''}`}
              style={{ border: '1px solid var(--zc-border)' }}
            >
              {notificationsEnabled ? 'On' : 'Off'}
            </button>
          </div>
        )}

        <button type="submit" className="zc-btn-primary" disabled={saving}>
          {saving ? 'Saving...' : 'Save Goals'}
        </button>
      </form>

      {isSettings && <BottomNavBar onAddClick={() => navigate('/dashboard')} />}
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 600,
  color: 'var(--zc-text-muted)',
  marginBottom: 4,
};
