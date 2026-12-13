import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Flame,
  ImageOff,
  LayoutGrid,
  Moon,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { MacroRing } from '../components/MacroRing';
import { MealCard } from '../components/MealCard';
import { BottomNavBar } from '../components/BottomNavBar';
import { MealReviewModal } from '../components/MealReviewModal';
import { NavDrawer } from '../components/NavDrawer';
import { QuickLogSheet } from '../components/QuickLogSheet';
import { WeekCalendarStrip } from '../components/WeekCalendarStrip';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  analyzeMeal,
  UnrecognizedFoodError,
  type AnalyzedMealItem,
  type AnalyzeMealResponse,
} from '../lib/ai/mealAnalyzer';
import {
  computeDailyTotals,
  createMeal,
  deleteMeal,
  getLoggedDatesForMonth,
  getMealsByDate,
  updateMeal,
} from '../lib/meals/mealService';
import type { InputType, MealWithItems } from '../lib/supabase/types';

function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
}

function formatDayPill(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const formatted = new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return iso === todayIso() ? `Today · ${formatted}` : formatted;
}

export function DashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, profile } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [calendarExpanded, setCalendarExpanded] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quickLogOpen, setQuickLogOpen] = useState(false);

  const [meals, setMeals] = useState<MealWithItems[]>([]);
  const [loggedDates, setLoggedDates] = useState<string[]>([]);
  const [loadingMeals, setLoadingMeals] = useState(true);

  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [unrecognizedMsg, setUnrecognizedMsg] = useState<string | null>(null);

  const [pendingReview, setPendingReview] = useState<{
    mode: 'create' | 'edit';
    mealId?: string;
    logDate: string;
    inputType: InputType;
    rawText?: string | null;
    imageBase64?: string | null;
    mimeType?: string;
    analysis: AnalyzeMealResponse;
  } | null>(null);
  const [savingMeal, setSavingMeal] = useState(false);

  const targetCalories = profile?.target_calories ?? 2100;
  const targetCarbs = profile?.target_carbs_g ?? 260;
  const targetProtein = profile?.target_protein_g ?? 130;
  const targetFat = profile?.target_fat_g ?? 60;

  const loadDay = useCallback(async () => {
    if (!user) return;
    setLoadingMeals(true);
    try {
      const [dayMeals, monthDates] = await Promise.all([
        getMealsByDate(user.id, selectedDate),
        getLoggedDatesForMonth(user.id, selectedDate.slice(0, 7)),
      ]);
      setMeals(dayMeals);
      setLoggedDates(monthDates);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load meals.');
    } finally {
      setLoadingMeals(false);
    }
  }, [user, selectedDate]);

  useEffect(() => {
    loadDay();
  }, [loadDay]);

  const dailyTotals = computeDailyTotals(meals);
  const calRatio = targetCalories > 0 ? Math.min(1, dailyTotals.calories / targetCalories) : 0;
  const calCircumference = 2 * Math.PI * 26;

  const handleAnalyzeText = async (text: string) => {
    setErrorMsg(null);
    setUnrecognizedMsg(null);
    setAnalyzing(true);
    try {
      const analysis = await analyzeMeal({ input_type: 'text', text });
      setPendingReview({
        mode: 'create',
        logDate: selectedDate,
        inputType: 'text',
        rawText: text,
        analysis,
      });
    } catch (err) {
      if (err instanceof UnrecognizedFoodError) {
        setUnrecognizedMsg(err.message);
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Could not analyze meal.');
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAnalyzePhoto = async (base64: string, mimeType: string) => {
    setErrorMsg(null);
    setUnrecognizedMsg(null);
    setAnalyzing(true);
    try {
      const analysis = await analyzeMeal({
        input_type: 'photo',
        image_base64: base64,
        mime_type: mimeType,
      });
      setPendingReview({
        mode: 'create',
        logDate: selectedDate,
        inputType: 'photo',
        imageBase64: base64,
        mimeType,
        analysis,
      });
    } catch (err) {
      if (err instanceof UnrecognizedFoodError) {
        setUnrecognizedMsg('No food or drink found in this image.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Could not analyze photo.');
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveReview = async (
    title: string,
    items: AnalyzedMealItem[],
    logDate?: string,
  ) => {
    if (!user || !pendingReview) return;
    setSavingMeal(true);
    try {
      if (pendingReview.mode === 'create') {
        await createMeal(user.id, {
          log_date: logDate || pendingReview.logDate,
          input_type: pendingReview.inputType,
          raw_text: pendingReview.rawText ?? null,
          image_base64: pendingReview.imageBase64 ?? null,
          mime_type: pendingReview.mimeType,
          title,
          nutrition_note: pendingReview.analysis.nutrition_note ?? null,
          items,
        });
      } else if (pendingReview.mealId) {
        await updateMeal(pendingReview.mealId, {
          title,
          log_date: logDate || pendingReview.logDate,
          items,
        });
      }
      setPendingReview(null);
      await loadDay();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save meal.');
    } finally {
      setSavingMeal(false);
    }
  };

  const handleEditMeal = (meal: MealWithItems) => {
    setPendingReview({
      mode: 'edit',
      mealId: meal.id,
      logDate: meal.log_date,
      inputType: meal.input_type,
      rawText: meal.raw_text,
      analysis: {
        title: meal.title,
        items: meal.meal_items.map((i) => ({
          name: i.name,
          estimated_grams: i.estimated_grams,
          calories: i.calories,
          carbs_g: i.carbs_g,
          protein_g: i.protein_g,
          fat_g: i.fat_g,
        })),
        totals: {
          estimated_grams: meal.meal_items.reduce((s, i) => s + i.estimated_grams, 0),
          calories: meal.total_calories,
          carbs_g: meal.total_carbs_g,
          protein_g: meal.total_protein_g,
          fat_g: meal.total_fat_g,
        },
        nutrition_note: meal.nutrition_note,
        confidence: 'medium',
      },
    });
  };

  const handleDeleteMeal = async (mealId: string) => {
    try {
      await deleteMeal(mealId);
      await loadDay();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete meal.');
    }
  };

  const displayName = profile?.full_name || user?.full_name || 'ZOLA User';

  return (
    <div className="zc-shell">
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img
            src="/icons/web/icon-192.png"
            alt="ZOLA"
            width={36}
            height={36}
            style={{ borderRadius: '50%', objectFit: 'cover' }}
          />
          <div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{displayName}</div>
            <div style={{ fontSize: 11, color: 'var(--zc-text-muted)' }}>Nutrition Space</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            style={iconCircleBtn}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            type="button"
            onClick={() => {
              queryClient.invalidateQueries();
              loadDay();
            }}
            aria-label="Refresh meals"
            style={iconCircleBtn}
          >
            <RefreshCw size={16} />
          </button>
          <button
            type="button"
            onClick={() => navigate('/history')}
            aria-label="Meal history"
            style={iconCircleBtn}
          >
            <Calendar size={16} />
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            style={iconCircleBtn}
          >
            <LayoutGrid size={16} />
          </button>
        </div>
      </header>

      <button
        type="button"
        onClick={() => setCalendarExpanded((e) => !e)}
        className="zc-card"
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '11px 16px',
          cursor: 'pointer',
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Calendar size={15} color="var(--zc-coral)" />
          {formatDayPill(selectedDate)}
        </span>
        {calendarExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      <WeekCalendarStrip
        selectedDate={selectedDate}
        onSelectDate={(d) => {
          setSelectedDate(d);
          setCalendarExpanded(false);
        }}
        loggedDates={loggedDates}
        expanded={calendarExpanded}
      />

      {/* Hero Calories Card */}
      <div
        className="zc-card"
        onClick={() => navigate('/settings/goals')}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          padding: '18px 20px',
        }}
      >
        <div>
          <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>
            {dailyTotals.calories.toLocaleString()}
            <span style={{ fontSize: 18, fontWeight: 600, color: 'var(--zc-text-muted)' }}>
              {' '}
              /{targetCalories.toLocaleString()}
            </span>
          </div>
          <div style={{ fontSize: 13, color: 'var(--zc-text-muted)', marginTop: 4 }}>
            Calories Today · Tap to edit goal
          </div>
        </div>

        <div style={{ position: 'relative', width: 64, height: 64 }}>
          <svg width={64} height={64} viewBox="0 0 64 64">
            <circle cx={32} cy={32} r={26} fill="none" stroke="var(--zc-ring-track)" strokeWidth={6} />
            <circle
              cx={32}
              cy={32}
              r={26}
              fill="none"
              stroke="var(--zc-coral)"
              strokeWidth={6}
              strokeDasharray={calCircumference}
              strokeDashoffset={calCircumference * (1 - calRatio)}
              strokeLinecap="round"
              transform="rotate(-90 32 32)"
            />
          </svg>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Flame size={20} color="var(--zc-coral)" />
          </div>
        </div>
      </div>

      {/* 3-Column Macro Left Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 10,
          marginBottom: 14,
        }}
      >
        <MacroRing
          compactCard
          label="Protein"
          consumed={dailyTotals.protein_g}
          target={targetProtein}
          color="var(--zc-protein)"
        />
        <MacroRing
          compactCard
          label="Carbs"
          consumed={dailyTotals.carbs_g}
          target={targetCarbs}
          color="var(--zc-carbs)"
        />
        <MacroRing
          compactCard
          label="Fat"
          consumed={dailyTotals.fat_g}
          target={targetFat}
          color="var(--zc-fat)"
        />
      </div>

      {errorMsg && <div className="zc-error">{errorMsg}</div>}

      {unrecognizedMsg && (
        <div
          className="zc-card"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            color: 'var(--zc-text-muted)',
            fontSize: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ImageOff size={18} />
            <span>{unrecognizedMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setUnrecognizedMsg(null)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--zc-primary)',
              fontWeight: 600,
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            Dismiss
          </button>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          margin: '16px 4px 10px',
        }}
      >
        <span style={{ fontWeight: 700, fontSize: 15 }}>Today&apos;s Meals</span>
        <button
          type="button"
          onClick={() => navigate('/history')}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--zc-text-muted)',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          See history
        </button>
      </div>

      {loadingMeals ? (
        <div className="zc-card" style={{ textAlign: 'center', color: 'var(--zc-text-muted)' }}>
          Loading meals...
        </div>
      ) : meals.length === 0 ? (
        <div className="zc-card" style={{ textAlign: 'center', color: 'var(--zc-text-muted)', fontSize: 14 }}>
          No meals logged yet. Type what you ate or snap a photo below.
        </div>
      ) : (
        meals.map((meal) => (
          <MealCard
            key={meal.id}
            meal={meal}
            targetCalories={targetCalories}
            targetCarbs={targetCarbs}
            targetProtein={targetProtein}
            targetFat={targetFat}
            onEdit={handleEditMeal}
            onDelete={handleDeleteMeal}
          />
        ))
      )}

      <BottomNavBar onAddClick={() => setQuickLogOpen(true)} />

      <QuickLogSheet
        open={quickLogOpen}
        analyzing={analyzing}
        onClose={() => setQuickLogOpen(false)}
        onSubmitText={handleAnalyzeText}
        onSubmitPhoto={handleAnalyzePhoto}
      />

      <NavDrawer
        open={drawerOpen}
        fullName={profile?.full_name ?? ''}
        email={user?.email ?? ''}
        onClose={() => setDrawerOpen(false)}
      />

      {pendingReview && (
        <MealReviewModal
          initialTitle={pendingReview.analysis.title}
          initialDate={pendingReview.logDate}
          initialItems={pendingReview.analysis.items}
          nutritionNote={pendingReview.analysis.nutrition_note}
          saving={savingMeal}
          onCancel={() => setPendingReview(null)}
          onSave={handleSaveReview}
        />
      )}
    </div>
  );
}

const iconCircleBtn: React.CSSProperties = {
  width: 36,
  height: 36,
  borderRadius: '50%',
  background: 'var(--zc-surface)',
  border: '1px solid var(--zc-border)',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  color: 'var(--zc-text)',
};
