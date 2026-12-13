import { useState } from 'react';
import { X } from 'lucide-react';
import { recomputeMealTotals, type AnalyzedMealItem } from '../lib/ai/mealAnalyzer';

interface MealReviewModalProps {
  initialTitle: string;
  initialDate?: string;
  initialItems: AnalyzedMealItem[];
  nutritionNote?: string | null;
  saving: boolean;
  onCancel: () => void;
  onSave: (title: string, items: AnalyzedMealItem[], logDate?: string) => void;
}

export function MealReviewModal({
  initialTitle,
  initialDate,
  initialItems,
  nutritionNote,
  saving,
  onCancel,
  onSave,
}: MealReviewModalProps) {
  const [title, setTitle] = useState(initialTitle);
  const [logDate, setLogDate] = useState(initialDate ?? '');
  const [items, setItems] = useState<AnalyzedMealItem[]>(initialItems);
  const totals = recomputeMealTotals(items);

  const updateItemField = (
    idx: number,
    field: keyof AnalyzedMealItem,
    value: string,
  ) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        if (field === 'name') return { ...it, name: value };
        const num = Math.max(0, Number(value) || 0);
        return { ...it, [field]: field === 'calories' ? Math.round(num) : num };
      }),
    );
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(27, 36, 19, 0.45)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        zIndex: 50,
      }}
    >
      <div
        style={{
          background: 'var(--zc-surface)',
          width: '100%',
          maxWidth: 480,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          padding: 20,
          maxHeight: '85dvh',
          overflowY: 'auto',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Review Meal</h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 4 }}
          >
            <X size={20} />
          </button>
        </div>

        <label style={{ display: 'block', fontSize: 12, color: 'var(--zc-text-muted)', marginBottom: 4 }}>
          Meal Title
        </label>
        <input
          className="zc-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{ marginBottom: 12 }}
        />

        {initialDate !== undefined && (
          <>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--zc-text-muted)', marginBottom: 4 }}>
              Date
            </label>
            <input
              className="zc-input"
              type="date"
              value={logDate}
              onChange={(e) => setLogDate(e.target.value)}
              style={{ marginBottom: 14 }}
            />
          </>
        )}

        {nutritionNote && (
          <p style={{ fontSize: 13, color: 'var(--zc-text-muted)', margin: '0 0 14px' }}>
            {nutritionNote}
          </p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
          {items.map((item, idx) => (
            <div
              key={idx}
              style={{
                background: 'var(--zc-surface-muted)',
                borderRadius: 12,
                padding: 10,
              }}
            >
              <input
                className="zc-input"
                value={item.name}
                onChange={(e) => updateItemField(idx, 'name', e.target.value)}
                style={{ marginBottom: 8, background: 'var(--zc-surface)' }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                <div>
                  <span style={{ fontSize: 11, color: 'var(--zc-text-muted)' }}>kcal</span>
                  <input
                    className="zc-input"
                    type="number"
                    value={item.calories}
                    onChange={(e) => updateItemField(idx, 'calories', e.target.value)}
                    style={{ padding: '6px 8px', background: 'var(--zc-surface)' }}
                  />
                </div>
                <div>
                  <span style={{ fontSize: 11, color: 'var(--zc-text-muted)' }}>Carbs (g)</span>
                  <input
                    className="zc-input"
                    type="number"
                    value={item.carbs_g}
                    onChange={(e) => updateItemField(idx, 'carbs_g', e.target.value)}
                    style={{ padding: '6px 8px', background: 'var(--zc-surface)' }}
                  />
                </div>
                <div>
                  <span style={{ fontSize: 11, color: 'var(--zc-text-muted)' }}>Protein (g)</span>
                  <input
                    className="zc-input"
                    type="number"
                    value={item.protein_g}
                    onChange={(e) => updateItemField(idx, 'protein_g', e.target.value)}
                    style={{ padding: '6px 8px', background: 'var(--zc-surface)' }}
                  />
                </div>
                <div>
                  <span style={{ fontSize: 11, color: 'var(--zc-text-muted)' }}>Fat (g)</span>
                  <input
                    className="zc-input"
                    type="number"
                    value={item.fat_g}
                    onChange={(e) => updateItemField(idx, 'fat_g', e.target.value)}
                    style={{ padding: '6px 8px', background: 'var(--zc-surface)' }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontWeight: 700,
            fontSize: 15,
            marginBottom: 14,
          }}
        >
          <span>Total: {totals.calories} kcal</span>
          <span style={{ color: 'var(--zc-text-muted)', fontWeight: 500, fontSize: 13 }}>
            C {totals.carbs_g}g · P {totals.protein_g}g · F {totals.fat_g}g
          </span>
        </div>

        <button
          type="button"
          className="zc-btn-primary"
          disabled={saving || !title.trim() || items.length === 0}
          onClick={() => onSave(title.trim(), items, logDate || undefined)}
        >
          {saving ? 'Saving...' : 'Save Meal'}
        </button>
      </div>
    </div>
  );
}
