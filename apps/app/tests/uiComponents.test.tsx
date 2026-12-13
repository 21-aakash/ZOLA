import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BottomNavBar } from '../src/components/BottomNavBar';
import { MacroRing } from '../src/components/MacroRing';
import { ThemeProvider, useTheme } from '../src/context/ThemeContext';
import { MealCard } from '../src/components/MealCard';
import { MealLogBar } from '../src/components/MealLogBar';
import type { MealWithItems } from '../src/lib/supabase/types';

describe('Core UI components', () => {
  it('renders MacroRing with consumed and target values', () => {
    render(<MacroRing label="Carbs (g)" consumed={54} target={299} color="#2e7cf6" />);
    expect(screen.getByText('54')).toBeInTheDocument();
    expect(screen.getByText('/299')).toBeInTheDocument();
    expect(screen.getByText('Carbs (g)')).toBeInTheDocument();
  });

  it('renders MealCard and expands itemized breakdown', () => {
    const meal: MealWithItems = {
      id: 'm1',
      user_id: 'u1',
      log_date: '2026-12-08',
      input_type: 'text',
      raw_text: '2 banana',
      image_url: null,
      title: 'Bananas (2 pieces)',
      total_calories: 210,
      total_carbs_g: 54,
      total_protein_g: 3,
      total_fat_g: 1,
      nutrition_note: 'Quick natural carbohydrates.',
      logged_at: '2026-12-08T11:15:00Z',
      meal_items: [
        {
          id: 'i1',
          meal_id: 'm1',
          name: 'Banana',
          estimated_grams: 236,
          calories: 210,
          carbs_g: 54,
          protein_g: 3,
          fat_g: 1,
        },
      ],
    };

    render(
      <MealCard
        meal={meal}
        targetCalories={2391}
        targetCarbs={299}
        targetProtein={149}
        targetFat={66}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText('Bananas (2 pieces)')).toBeInTheDocument();
    expect(screen.getByText('210')).toBeInTheDocument();

    fireEvent.click(screen.getByText('1 items'));
    expect(screen.getByText(/236/)).toBeInTheDocument();
    expect(screen.getByText('210 kcal')).toBeInTheDocument();
  });

  it('submits text meal from MealLogBar', () => {
    const onSubmitText = vi.fn();
    render(
      <MealLogBar analyzing={false} onSubmitText={onSubmitText} onSubmitPhoto={vi.fn()} />,
    );

    const input = screen.getByPlaceholderText('What did you eat?');
    fireEvent.change(input, { target: { value: '2 eggs and toast' } });
    fireEvent.submit(input.closest('form')!);

    expect(onSubmitText).toHaveBeenCalledWith('2 eggs and toast');
  });

  it('renders BottomNavBar tabs and triggers + action', () => {
    const onAdd = vi.fn();
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <BottomNavBar onAddClick={onAdd} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('History')).toBeInTheDocument();
    expect(screen.getByText('Profile')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Log meal'));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('toggles light and dark theme on documentElement', () => {
    function ThemeProbe() {
      const { theme, toggleTheme } = useTheme();
      return (
        <button type="button" onClick={toggleTheme}>
          {theme}
        </button>
      );
    }

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );

    const btn = screen.getByRole('button');
    expect(btn).toHaveTextContent('light');
    fireEvent.click(btn);
    expect(btn).toHaveTextContent('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
