import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Sheet from './Sheet.jsx';
import PhotoField from './PhotoField.jsx';
import { saveRecipe, useStore } from '../lib/store.js';
import { lines } from '../lib/browserData.js';
import { notify } from '../lib/toast.js';

// Keys keep each step's text with its own box when one above it is removed.
let nextKey = 0;
const toRow = (step) => ({ key: nextKey++, text: step?.text || '', minutes: step?.minutes || '' });

function RecipeSheet({ recipe, onClose }) {
  const { families, listId } = useStore();
  const [steps, setSteps] = useState(() => (recipe?.steps.length ? recipe.steps : [null]).map(toRow));
  const [familyIds, setFamilyIds] = useState(recipe?.familyIds || (listId ? [listId] : []));
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: recipe?.title || '',
    ingredients: recipe?.ingredients.join('\n') || '',
    tags: recipe?.tags.join(', ') || '',
    calories: recipe?.calories || '',
    photo: recipe?.photo || null,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const changeStep = (key, change) => setSteps((prev) => prev.map((s) => (s.key === key ? { ...s, ...change } : s)));

  const handleSubmit = (e) => {
    e.preventDefault();
    const ingredients = lines(form.ingredients);
    const filled = steps
      .map(({ text, minutes }) => ({ text: text.trim(), minutes: Number(minutes) || null }))
      .filter((s) => s.text);
    if (!form.title.trim()) return setError('Give the recipe a title.');
    if (!ingredients.length) return setError('Add at least one ingredient.');
    if (ingredients.length > 100) return setError('Keep it to 100 ingredients.');
    if (ingredients.some((item) => item.length > 200)) return setError('One ingredient is very long. Put each on its own line.');
    if (!filled.length) return setError('Add at least one step.');
    const tags = form.tags.toLowerCase().split(',').map((tag) => tag.trim().slice(0, 30)).filter(Boolean);
    saveRecipe({
      ...recipe,
      ...form,
      title: form.title.trim(),
      ingredients,
      steps: filled,
      tags: [...new Set(tags)].slice(0, 20),
      familyIds,
    });
    notify(`Saved ${form.title.trim()}.`);
    return onClose();
  };

  return (
    <Sheet title={recipe ? 'Edit recipe' : 'Upload a Recipe'} onClose={onClose}>
      <form className="form" onSubmit={handleSubmit}>
        <PhotoField photo={form.photo} onChange={(photo) => setForm((prev) => ({ ...prev, photo }))} />
        <label>
          Recipe title
          <input type="text" name="title" required maxLength="120" value={form.title} onChange={handleChange} />
        </label>
        <label>
          Ingredients, one per line
          <textarea name="ingredients" rows="5" required value={form.ingredients} onChange={handleChange} />
        </label>
        <fieldset className="step-fields">
          <legend>Steps</legend>
          <ol>
            {steps.map((step, i) => (
              <li key={step.key}>
                <textarea
                  rows="2"
                  maxLength="1000"
                  aria-label={`Step ${i + 1}`}
                  placeholder={i === 0 ? 'Leave in the oven until golden' : ''}
                  value={step.text}
                  onChange={(e) => changeStep(step.key, { text: e.target.value })}
                />
                <label>
                  <input
                    type="number"
                    min="1"
                    max="10080"
                    inputMode="numeric"
                    aria-label={`Minutes for step ${i + 1}, optional`}
                    value={step.minutes}
                    onChange={(e) => changeStep(step.key, { minutes: e.target.value })}
                  />
                  <span aria-hidden="true">min</span>
                </label>
                {steps.length > 1 && (
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Remove step ${i + 1}`}
                    onClick={() => setSteps((prev) => prev.filter((s) => s.key !== step.key))}
                  >
                    <Trash2 aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ol>
          {steps.length < 100 && (
            <button type="button" className="text-button" onClick={() => setSteps((prev) => [...prev, toRow()])}>
              <Plus aria-hidden="true" /> Add step
            </button>
          )}
        </fieldset>
        <div className="field-row">
          <label>
            Tags, separated by commas
            <input type="text" name="tags" value={form.tags} onChange={handleChange} />
          </label>
          <label>
            Calories per serving
            <input type="number" name="calories" min="0" inputMode="numeric" value={form.calories} onChange={handleChange} />
          </label>
        </div>
        {families.length > 0 && recipe?.isMine !== false && (
          <fieldset className="check-list share-fields">
            <legend>Share with</legend>
            {families.map((family) => (
              <label key={family.id}>
                <input
                  type="checkbox"
                  checked={familyIds.includes(family.id)}
                  onChange={(e) => setFamilyIds((prev) => (
                    e.target.checked ? [...prev, family.id] : prev.filter((familyId) => familyId !== family.id)))}
                />
                <span>{family.name}</span>
              </label>
            ))}
            <p className="hint">{familyIds.length ? 'They can view and edit it. Only you can delete it.' : 'Private: only you can see it.'}</p>
          </fieldset>
        )}
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="actions">
          <button type="submit" className="button">Save recipe</button>
        </div>
      </form>
    </Sheet>
  );
}

export default RecipeSheet;
