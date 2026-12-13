import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Flame, ImageOff, Menu, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { MacroRing } from '../components/MacroRing';
import { MealCard } from '../components/MealCard';
import { MealLogBar } from '../components/MealLogBar';
import { MealReviewModal } from '../components/MealReviewModal';
import { NavDrawer } from '../components/NavDrawer';
import { WeekCalendarStrip } from '../components/WeekCalendarStrip';
import { useAuth } from '../context/AuthContext';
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

function formatDayHeading(iso: string): string {
  if (iso === todayIso()) return 'Today';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function DashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, profile } = useAuth();

  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [calendarExpanded, setCalendarExpanded] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [caloriesOpen, setCaloriesOpen] = useState(true);
  const [macrosOpen, setMacrosOpen] = useState(true);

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
  const remainingCalories = Math.max(0, targetCalories - dailyTotals.calories);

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

  return (
    <div className="zc-shell">
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
        }}
      >
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 4 }}
        >
          <Menu size={22} />
        </button>

        <button
          type="button"
          onClick={() => setCalendarExpanded((e) => !e)}
          style={{
            background: 'transparent',
            border: 'none',
            fontSize: 17,
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            cursor: 'pointer',
          }}
        >
          {formatDayHeading(selectedDate)}{' '}
          {calendarExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        <button
          type="button"
          onClick={() => {
            queryClient.invalidateQueries();
            loadDay();
          }}
          aria-label="Refresh meals"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--zc-primary)',
            cursor: 'pointer',
            padding: 4,
          }}
        >
          <RefreshCw size={18} />
        </button>
      </header>

      <WeekCalendarStrip
        selectedDate={selectedDate}
        onSelectDate={(d) => {
          setSelectedDate(d);
          setCalendarExpanded(false);
        }}
        loggedDates={loggedDates}
        expanded={calendarExpanded}
      />

      <div className="zc-card">
        <div
          onClick={() => setCaloriesOpen((o) => !o)}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 15 }}>
            <Flame size={18} color="var(--zc-primary)" /> Calories
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              navigate('/settings/goals');
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--zc-primary)',
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            Goal: {targetCalories.toLocaleString()} kcal ›
          </button>
        </div>

        {caloriesOpen && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              textAlign: 'center',
              marginTop: 14,
              paddingTop: 12,
              borderTop: '1px solid var(--zc-surface-muted)',
            }}
          >
            <div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--zc-primary)' }}>
                {dailyTotals.calories.toLocaleString()}
              </div>
              <div style={{ fontSize: 12, color: 'var(--zc-text-muted)' }}>Food</div>
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 700 }}>
                {remainingCalories.toLocaleString()}
              </div>
              <div style={{ fontSize: 12, color: 'var(--zc-text-muted)' }}>Remaining</div>
            </div>
          </div>
        )}
      </div>

      <div className="zc-card">
        <div
          onClick={() => setMacrosOpen((o) => !o)}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 15 }}>Macros</div>
          {!macrosOpen && (
            <div style={{ fontSize: 13, color: 'var(--zc-text-muted)' }}>
              C {Math.round(dailyTotals.carbs_g)}g · P {Math.round(dailyTotals.protein_g)}g · F{' '}
              {Math.round(dailyTotals.fat_g)}g
            </div>
          )}
        </div>

        {macrosOpen && (
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14 }}>
            <MacroRing
              label="Carbs (g)"
              consumed={dailyTotals.carbs_g}
              target={targetCarbs}
              color="var(--zc-carbs)"
            />
            <MacroRing
              label="Protein (g)"
              consumed={dailyTotals.protein_g}
              target={targetProtein}
              color="var(--zc-protein)"
            />
            <MacroRing
              label="Fat (g)"
              consumed={dailyTotals.fat_g}
              target={targetFat}
              color="var(--zc-fat)"
            />
          </div>
        )}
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

      <div style={{ fontWeight: 700, fontSize: 15, margin: '14px 4px 10px', color: 'var(--zc-primary)' }}>
        Meals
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

      <MealLogBar
        analyzing={analyzing}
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
