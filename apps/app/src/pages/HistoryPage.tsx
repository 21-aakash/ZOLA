import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BottomNavBar } from '../components/BottomNavBar';
import { MealCard } from '../components/MealCard';
import { MealReviewModal } from '../components/MealReviewModal';
import { WeekCalendarStrip } from '../components/WeekCalendarStrip';
import { useAuth } from '../context/AuthContext';
import type { AnalyzedMealItem } from '../lib/ai/mealAnalyzer';
import {
  computeDailyTotals,
  deleteMeal,
  getLoggedDatesForMonth,
  getMealsByDate,
  updateMeal,
} from '../lib/meals/mealService';
import type { MealWithItems } from '../lib/supabase/types';

function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
}

export function HistoryPage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [loggedDates, setLoggedDates] = useState<string[]>([]);
  const [meals, setMeals] = useState<MealWithItems[]>([]);
  const [editingMeal, setEditingMeal] = useState<MealWithItems | null>(null);
  const [saving, setSaving] = useState(false);

  const loadHistory = useCallback(async () => {
    if (!user) return;
    const [dayMeals, monthDates] = await Promise.all([
      getMealsByDate(user.id, selectedDate),
      getLoggedDatesForMonth(user.id, selectedDate.slice(0, 7)),
    ]);
    setMeals(dayMeals);
    setLoggedDates(monthDates);
  }, [user, selectedDate]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const shiftMonth = (delta: number) => {
    const [y, m] = selectedDate.split('-').map(Number);
    const next = new Date(y, m - 1 + delta, 1);
    setSelectedDate(
      `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`,
    );
  };

  const handleSaveEdit = async (
    title: string,
    items: AnalyzedMealItem[],
    logDate?: string,
  ) => {
    if (!editingMeal) return;
    setSaving(true);
    try {
      await updateMeal(editingMeal.id, {
        title,
        log_date: logDate || editingMeal.log_date,
        items,
      });
      setEditingMeal(null);
      await loadHistory();
    } finally {
      setSaving(false);
    }
  };

  const monthLabel = new Date(
    Number(selectedDate.slice(0, 4)),
    Number(selectedDate.slice(5, 7)) - 1,
    1,
  ).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  const totals = computeDailyTotals(meals);

  return (
    <div className="zc-shell">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          aria-label="Back"
          style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 4 }}
        >
          <ArrowLeft size={22} />
        </button>
        <h1 style={{ margin: 0, fontSize: 18 }}>Meal History</h1>
        <div style={{ width: 30 }} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          aria-label="Previous month"
          className="zc-btn-outline"
          style={{ padding: '6px 10px' }}
        >
          <ChevronLeft size={16} />
        </button>
        <strong>{monthLabel}</strong>
        <button
          type="button"
          onClick={() => shiftMonth(1)}
          aria-label="Next month"
          className="zc-btn-outline"
          style={{ padding: '6px 10px' }}
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <WeekCalendarStrip
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        loggedDates={loggedDates}
        expanded={true}
      />

      <div className="zc-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--zc-text-muted)' }}>{selectedDate}</div>
          <div style={{ fontWeight: 700, fontSize: 18, color: 'var(--zc-primary)' }}>
            {totals.calories} kcal
          </div>
        </div>
        <div style={{ fontSize: 13, color: 'var(--zc-text-muted)' }}>
          C {totals.carbs_g}g · P {totals.protein_g}g · F {totals.fat_g}g
        </div>
      </div>

      {meals.length === 0 ? (
        <div className="zc-card" style={{ textAlign: 'center', color: 'var(--zc-text-muted)', fontSize: 14 }}>
          No meals logged on {selectedDate}.
        </div>
      ) : (
        meals.map((meal) => (
          <MealCard
            key={meal.id}
            meal={meal}
            targetCalories={profile?.target_calories ?? 2100}
            targetCarbs={profile?.target_carbs_g ?? 260}
            targetProtein={profile?.target_protein_g ?? 130}
            targetFat={profile?.target_fat_g ?? 60}
            onEdit={(m) => setEditingMeal(m)}
            onDelete={async (id) => {
              await deleteMeal(id);
              await loadHistory();
            }}
          />
        ))
      )}

      {editingMeal && (
        <MealReviewModal
          initialTitle={editingMeal.title}
          initialDate={editingMeal.log_date}
          initialItems={editingMeal.meal_items.map((i) => ({
            name: i.name,
            estimated_grams: i.estimated_grams,
            calories: i.calories,
            carbs_g: i.carbs_g,
            protein_g: i.protein_g,
            fat_g: i.fat_g,
          }))}
          nutritionNote={editingMeal.nutrition_note}
          saving={saving}
          onCancel={() => setEditingMeal(null)}
          onSave={handleSaveEdit}
        />
      )}

      <BottomNavBar onAddClick={() => navigate('/dashboard')} />
    </div>
  );
}
