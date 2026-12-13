import { useState } from 'react';
import { ChevronDown, ChevronUp, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import type { MealWithItems } from '../lib/supabase/types';

interface MealCardProps {
  meal: MealWithItems;
  targetCalories: number;
  targetCarbs: number;
  targetProtein: number;
  targetFat: number;
  onEdit: (meal: MealWithItems) => void;
  onDelete: (mealId: string) => void;
}

function pct(val: number, target: number): number {
  if (target <= 0) return 0;
  return Math.round((val / target) * 100);
}

export function MealCard({
  meal,
  targetCalories,
  targetCarbs,
  targetProtein,
  targetFat,
  onEdit,
  onDelete,
}: MealCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const timeLabel = new Date(meal.logged_at).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <div className="zc-card" style={{ position: 'relative' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 15 }}>{meal.title}</div>
          {meal.raw_text && (
            <div style={{ fontSize: 12, color: 'var(--zc-text-muted)', marginTop: 2 }}>
              {meal.raw_text}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Meal options"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--zc-text-muted)',
            cursor: 'pointer',
            padding: 4,
          }}
        >
          <MoreVertical size={18} />
        </button>
      </div>

      {menuOpen && (
        <div
          style={{
            position: 'absolute',
            right: 14,
            top: 42,
            background: 'var(--zc-surface)',
            border: '1px solid var(--zc-border)',
            borderRadius: 12,
            boxShadow: '0 6px 20px rgba(0,0,0,0.12)',
            zIndex: 20,
            minWidth: 150,
            overflow: 'hidden',
          }}
        >
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onEdit(meal);
            }}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 14px',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            <Pencil size={15} /> Edit Entry
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onDelete(meal.id);
            }}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 14px',
              background: 'transparent',
              border: 'none',
              color: 'var(--zc-danger)',
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            <Trash2 size={15} /> Delete
          </button>
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          textAlign: 'center',
          marginTop: 12,
          paddingTop: 10,
          borderTop: '1px solid var(--zc-surface-muted)',
          gap: 6,
        }}
      >
        <div>
          <div style={{ fontSize: 10, color: 'var(--zc-text-muted)', fontWeight: 600 }}>CALORIES</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--zc-primary)' }}>
            {meal.total_calories}
          </div>
          <div style={{ fontSize: 11, color: 'var(--zc-text-muted)' }}>
            {pct(meal.total_calories, targetCalories)}%
          </div>
        </div>
        <div>
          <div style={{ fontSize: 10, color: 'var(--zc-text-muted)', fontWeight: 600 }}>CARBS</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--zc-carbs)' }}>
            {Math.round(meal.total_carbs_g)}g
          </div>
          <div style={{ fontSize: 11, color: 'var(--zc-text-muted)' }}>
            {pct(meal.total_carbs_g, targetCarbs)}%
          </div>
        </div>
        <div>
          <div style={{ fontSize: 10, color: 'var(--zc-text-muted)', fontWeight: 600 }}>PROTEIN</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--zc-protein)' }}>
            {Math.round(meal.total_protein_g)}g
          </div>
          <div style={{ fontSize: 11, color: 'var(--zc-text-muted)' }}>
            {pct(meal.total_protein_g, targetProtein)}%
          </div>
        </div>
        <div>
          <div style={{ fontSize: 10, color: 'var(--zc-text-muted)', fontWeight: 600 }}>FAT</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--zc-fat)' }}>
            {Math.round(meal.total_fat_g)}g
          </div>
          <div style={{ fontSize: 11, color: 'var(--zc-text-muted)' }}>
            {pct(meal.total_fat_g, targetFat)}%
          </div>
        </div>
      </div>

      {meal.nutrition_note && (
        <div style={{ fontSize: 12, color: 'var(--zc-text-muted)', marginTop: 10 }}>
          {meal.nutrition_note}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: 10,
          fontSize: 12,
          color: 'var(--zc-text-muted)',
        }}
      >
        <span>{timeLabel}</span>
        {meal.meal_items.length > 0 && (
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              background: 'transparent',
              border: 'none',
              color: 'var(--zc-primary)',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {expanded ? 'Hide items' : `${meal.meal_items.length} items`}
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        )}
      </div>

      {expanded && meal.meal_items.length > 0 && (
        <div
          style={{
            marginTop: 10,
            paddingTop: 10,
            borderTop: '1px solid var(--zc-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          {meal.meal_items.map((item) => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 13,
                color: 'var(--zc-text)',
              }}
            >
              <span>
                {item.name}{' '}
                <span style={{ color: 'var(--zc-text-muted)' }}>({item.estimated_grams}g)</span>
              </span>
              <span style={{ fontWeight: 600 }}>{item.calories} kcal</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
