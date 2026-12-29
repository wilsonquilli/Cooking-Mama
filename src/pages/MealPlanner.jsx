import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, ShoppingBasket } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import FamilyNews from '../components/FamilyNews.jsx';
import ListPicker from '../components/ListPicker.jsx';
import MealSheet from '../components/MealSheet.jsx';
import { MEAL_TYPES, addGroceries, plannedCalories, useStore } from '../lib/store.js';
import { notify } from '../lib/toast.js';
import { viewDay } from '../lib/account.js';
import { usePhoto } from '../lib/images.js';
import { toItems } from '../lib/groceries.js';
import { addDays, formatDay, isKey, todayKey, weekOf } from '../lib/dates.js';

function MealSlot({ type, meal, onOpen }) {
  const photo = usePhoto(meal?.photo);

  return (
    <li>
      <button type="button" className={`meal-slot ${meal ? '' : 'is-empty'}`} onClick={onOpen}>
        <span className="meal-type">{type}</span>
        {meal ? (
          <>
            <span className="meal-name">{meal.name}</span>
            {meal.calories && <span className="muted">{meal.calories} kcal</span>}
            {meal.lastEdit && <span className="last-edit">{meal.lastEdit.text}</span>}
            {photo && <img src={photo} alt="" />}
          </>
        ) : (
          <span className="meal-name"><Plus aria-hidden="true" /> Add meal</span>
        )}
      </button>
    </li>
  );
}

function MealPlanner() {
  const { meals, recipes } = useStore();
  const [params, setParams] = useSearchParams();
  const [sheet, setSheet] = useState(null);
  const navigate = useNavigate();

  const today = todayKey();
  const selected = isKey(params.get('day')) ? params.get('day') : today;
  const select = (day) => setParams({ day }, { replace: true });
  useEffect(() => viewDay(selected), [selected]);
  const week = weekOf(selected);
  const calories = plannedCalories(meals, selected);
  const planned = week.flatMap((day) => Object.values(meals[day] || {}));

  const createGroceryList = () => {
    const linked = planned.map((meal) => recipes.find((r) => r.id === meal.recipeId));
    const added = addGroceries(toItems(linked.flatMap((r) => r?.ingredients || [])));
    const missing = linked.filter((r) => !r).length;
    const note = missing
      ? ` ${missing} ${missing === 1 ? 'meal has' : 'meals have'} no recipe, so add those by hand.`
      : '';
    notify(`Added ${added} ${added === 1 ? 'item' : 'items'}.${note}`);
    navigate('/grocerylist');
  };

  return (
    <div className="page">
      <PageHeader title="Meal Planner">
        <button type="button" className="button" onClick={() => setSheet({ day: selected, type: 'Dinner', days: week })}>
          <Plus aria-hidden="true" /> Quick Add
        </button>
      </PageHeader>

      <ListPicker />
      <FamilyNews area="meals" />

      <div className="week-nav">
        <button type="button" className="icon-button" aria-label="Previous week" onClick={() => select(addDays(selected, -7))}>
          <ChevronLeft aria-hidden="true" />
        </button>
        <p aria-live="polite">
          {formatDay(week[0], { month: 'short', day: 'numeric' })} to {formatDay(week[6], { month: 'short', day: 'numeric', year: 'numeric' })}
        </p>
        <button type="button" className="icon-button" aria-label="Next week" onClick={() => select(addDays(selected, 7))}>
          <ChevronRight aria-hidden="true" />
        </button>
        {selected !== today && <button type="button" className="text-button" onClick={() => select(today)}>Today</button>}
      </div>

      <div className="day-strip" role="group" aria-label="Choose a day">
        {week.map((day) => {
          const count = Object.keys(meals[day] || {}).length;
          return (
            <button
              type="button"
              key={day}
              aria-pressed={day === selected}
              aria-current={day === today ? 'date' : undefined}
              aria-label={`${formatDay(day, { weekday: 'long', month: 'long', day: 'numeric' })}, ${count} planned`}
              onClick={() => select(day)}
            >
              <span>{formatDay(day, { weekday: 'short' })}</span>
              <strong>{formatDay(day, { day: 'numeric' })}</strong>
              <span className="dots" aria-hidden="true">{MEAL_TYPES.map((t) => <i key={t} className={meals[day]?.[t] ? 'on' : ''} />)}</span>
            </button>
          );
        })}
      </div>

      <section>
        <div className="section-head">
          <h2>{formatDay(selected, { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
          {calories > 0 && <p>{calories.toLocaleString()} kcal planned</p>}
        </div>
        <ul className="meal-day">
          {MEAL_TYPES.map((type) => (
            <MealSlot key={type} type={type} meal={meals[selected]?.[type]} onOpen={() => setSheet({ day: selected, type })} />
          ))}
        </ul>
      </section>

      <section>
        <h2>Weekly Overview</h2>
        <div className="week-table">
          <table>
            <thead>
              <tr>
                <th scope="col">Day</th>
                {MEAL_TYPES.map((type) => <th scope="col" key={type}>{type}</th>)}
              </tr>
            </thead>
            <tbody>
              {week.map((day) => (
                <tr key={day} aria-current={day === today ? 'date' : undefined}>
                  <th scope="row">{formatDay(day, { weekday: 'long' })}</th>
                  {MEAL_TYPES.map((type) => {
                    const name = meals[day]?.[type]?.name;
                    return (
                      <td key={type} className={name ? '' : 'is-empty'} data-label={type}>
                        <button
                          type="button"
                          aria-label={name ? undefined : `Add ${type.toLowerCase()} on ${formatDay(day, { weekday: 'long' })}`}
                          onClick={() => setSheet({ day, type })}
                        >
                          {name || <Plus aria-hidden="true" />}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="actions">
          <button type="button" className="button" disabled={!planned.length} onClick={createGroceryList}>
            <ShoppingBasket aria-hidden="true" /> Create grocery list for the week
          </button>
        </div>
        {!planned.length && <p className="hint">Plan a meal this week to create its grocery list.</p>}
      </section>

      {sheet && <MealSheet {...sheet} onClose={() => setSheet(null)} />}
    </div>
  );
}

export default MealPlanner;
