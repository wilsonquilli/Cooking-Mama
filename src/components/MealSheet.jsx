import { useState } from 'react';
import Sheet from './Sheet.jsx';
import PhotoField from './PhotoField.jsx';
import { MEAL_TYPES, setMeal, useStore } from '../lib/store.js';
import { notify } from '../lib/toast.js';
import { formatDay } from '../lib/dates.js';

const BLANK = { name: '', calories: '', photo: null, recipeId: '' };

// Pass `days` to let the user choose the day and meal (used by Quick Add).
function MealSheet({ day: startDay, type: startType, days, recipe, onClose }) {
  const { meals, recipes } = useStore();
  const [day, setDay] = useState(startDay);
  const [type, setType] = useState(startType);
  const existing = meals[day]?.[type];

  const fromRecipe = (r) => ({ name: r.title, calories: r.calories || '', photo: r.photo || null, recipeId: r.id });
  const [form, setForm] = useState(() => {
    if (recipe) return fromRecipe(recipe);
    return days ? BLANK : { ...BLANK, ...existing };
  });
  const change = (values) => setForm((prev) => ({ ...prev, ...values }));

  const pickRecipe = (id) => {
    const picked = recipes.find((r) => r.id === id);
    change(picked ? fromRecipe(picked) : { recipeId: '' });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setMeal(day, type, { ...form, name: form.name.trim() });
    notify(`${form.name.trim()} is planned for ${formatDay(day, { weekday: 'long' })}.`);
    onClose();
  };

  const handleRemove = () => {
    setMeal(day, type, null);
    notify(`Removed ${existing.name}.`, () => setMeal(day, type, existing));
    onClose();
  };

  const title = days
    ? (recipe ? `Plan ${recipe.title}` : 'Quick Add')
    : `${type}, ${formatDay(day, { weekday: 'long' })}`;

  return (
    <Sheet title={title} onClose={onClose}>
      <form className="form" onSubmit={handleSubmit}>
        {days && (
          <div className="field-row">
            <label>
              Day
              <select value={day} onChange={(e) => setDay(e.target.value)}>
                {days.map((d) => (
                  <option key={d} value={d}>{formatDay(d, { weekday: 'long', month: 'short', day: 'numeric' })}</option>
                ))}
              </select>
            </label>
            <label>
              Meal
              <select value={type} onChange={(e) => setType(e.target.value)}>
                {MEAL_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
          </div>
        )}
        {days && existing && <p className="hint">This will replace {existing.name}.</p>}

        {recipes.length > 0 && !recipe && (
          <label>
            Saved recipe
            <select value={form.recipeId} onChange={(e) => pickRecipe(e.target.value)}>
              <option value="">None</option>
              {recipes.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
            </select>
          </label>
        )}
        <label>
          Dish name
          <input type="text" required maxLength="120" value={form.name} onChange={(e) => change({ name: e.target.value })} />
        </label>
        <label>
          Calories (optional)
          <input type="number" min="0" inputMode="numeric" value={form.calories} onChange={(e) => change({ calories: e.target.value })} />
        </label>
        <PhotoField photo={form.photo} onChange={(photo) => change({ photo })} />

        <div className="actions">
          {existing && !days && <button type="button" className="button button-quiet" onClick={handleRemove}>Remove</button>}
          <button type="submit" className="button">Save meal</button>
        </div>
      </form>
    </Sheet>
  );
}

export default MealSheet;
