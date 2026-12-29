import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, Printer, Trash2 } from 'lucide-react';
import FamilyNews from '../components/FamilyNews.jsx';
import ListPicker from '../components/ListPicker.jsx';
import Mascot from '../components/Mascot.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { CATEGORIES, guessCategory } from '../lib/groceries.js';
import { addGroceries, removeGroceries, updateGrocery, useStore } from '../lib/store.js';
import { notify } from '../lib/toast.js';

function GroceryList() {
  const { groceries, recipes } = useStore();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [editing, setEditing] = useState(false);

  const add = (item, itemCategory) => {
    if (!addGroceries([{ name: item, category: itemCategory || guessCategory(item) }])) {
      notify(`${item.trim()} is already on your list.`);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    add(name, category);
    setName('');
  };

  const done = groceries.filter((g) => g.done);
  const onList = new Set(groceries.map((g) => g.name.toLowerCase()));
  const suggestions = [...new Set(recipes.flatMap((r) => r.ingredients))]
    .filter((item) => !onList.has(item.toLowerCase()))
    .slice(0, 8);

  return (
    <div className="page">
      <PageHeader title="Grocery List" />
      <ListPicker />
      <FamilyNews area="groceries" />

      <div className="grocery-columns">
        <section className="grocery-add no-print">
          <form className="add-item" onSubmit={handleSubmit}>
            <input
              type="text"
              aria-label="Item to add"
              placeholder={category ? `Add to ${category}` : 'Add an item'}
              value={name}
              maxLength="120"
              enterKeyHint="done"
              onChange={(e) => setName(e.target.value)}
            />
            <button type="submit" className="button"><Plus aria-hidden="true" /> Add</button>
          </form>
          <p className="hint">Items are sorted for you, or tap a category to choose where they go.</p>
          <div className="category-tiles" role="group" aria-label="Category for new items">
            {CATEGORIES.map((c) => (
              <button
                type="button"
                key={c.name}
                aria-pressed={c.name === category}
                onClick={() => setCategory(c.name === category ? '' : c.name)}
              >
                <img src={c.icon} alt="" width="40" height="40" />
                {c.name}
              </button>
            ))}
          </div>
        </section>

        <section className="grocery-items">
          {groceries.length === 0 ? (
            <div className="empty">
              <Mascot />
              <h2>Nothing to buy yet</h2>
              <p>Add an item, or plan your week and create the list from your meals.</p>
              <Link className="button button-quiet" to="/mealplanner">Go to Meal Planner</Link>
            </div>
          ) : (
            <>
              <div className="section-head">
                <h2>{groceries.length - done.length} left to buy</h2>
                <button type="button" className="text-button no-print" aria-pressed={editing} onClick={() => setEditing(!editing)}>
                  {editing ? 'Done editing' : 'Edit List'}
                </button>
              </div>

              {CATEGORIES.map((c) => {
                const items = groceries.filter((g) => g.category === c.name);
                if (!items.length) return null;
                return (
                  <div className="grocery-group" key={c.name}>
                    <h3><img src={c.icon} alt="" width="28" height="28" /> {c.name}</h3>
                    <ul className="check-list">
                      {items.map((item) => (
                        <li key={item.id}>
                          {editing ? (
                            <div className="edit-item">
                              <input
                                type="text"
                                maxLength="120"
                                aria-label={`Name of ${item.name}`}
                                defaultValue={item.name}
                                onBlur={(e) => {
                                  const next = e.target.value.trim();
                                  if (!next) e.target.value = item.name;
                                  else if (next !== item.name) updateGrocery(item.id, { name: next });
                                }}
                              />
                              <select
                                aria-label={`Category of ${item.name}`}
                                value={item.category}
                                onChange={(e) => updateGrocery(item.id, { category: e.target.value })}
                              >
                                {CATEGORIES.map((option) => <option key={option.name}>{option.name}</option>)}
                              </select>
                              <button type="button" className="icon-button" aria-label={`Remove ${item.name}`} onClick={() => removeGroceries([item.id])}>
                                <Trash2 aria-hidden="true" />
                              </button>
                            </div>
                          ) : (
                            <label>
                              <input type="checkbox" checked={item.done} onChange={() => updateGrocery(item.id, { done: !item.done })} />
                              <span>{item.name}{item.lastEdit && <small>{item.lastEdit.text}</small>}</span>
                            </label>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}

              <div className="actions no-print">
                <button type="button" className="button button-quiet" onClick={() => window.print()}>
                  <Printer aria-hidden="true" /> Print or save as PDF
                </button>
                {done.length > 0 && (
                  <button type="button" className="button button-quiet" onClick={() => removeGroceries(done.map((g) => g.id))}>
                    Clear {done.length} checked
                  </button>
                )}
              </div>
            </>
          )}

          {suggestions.length > 0 && (
            <div className="suggestions no-print">
              <h2>Suggestions from your recipes</h2>
              <div className="chips">
                {suggestions.map((item) => (
                  <button type="button" className="chip" key={item} onClick={() => add(item)}><Plus aria-hidden="true" /> {item}</button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <Link className="back-link no-print" to="/mealplanner"><ArrowLeft aria-hidden="true" /> Back to Meal Planner</Link>
    </div>
  );
}

export default GroceryList;
