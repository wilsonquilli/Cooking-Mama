import { useState } from 'react';
import { Link } from 'react-router-dom';
import ListPicker from '../components/ListPicker.jsx';
import MealSheet from '../components/MealSheet.jsx';
import RecipeCard from '../components/RecipeCard.jsx';
import { updateGrocery, useStore } from '../lib/store.js';
import { usePhoto } from '../lib/images.js';
import { formatDay, todayKey, weekOf } from '../lib/dates.js';

function Home() {
  const { meals, groceries, recipes } = useStore();
  const [planning, setPlanning] = useState(false);
  const today = todayKey();
  const dinner = meals[today]?.Dinner;
  const photo = usePhoto(dinner?.photo);
  const hasRecipe = recipes.some((r) => r.id === dinner?.recipeId);
  const toBuy = groceries.filter((g) => !g.done);

  return (
    <>
      <title>Cooking Mama: Where Love Meets Flavor</title>

      <section className="hero">
        <div className="hero-inner">
          <div className="hero-text">
            <h1>What&rsquo;s for dinner?</h1>
            <p>Cook smarter. Plan better. Live healthier.</p>
            <div className="actions">
              {hasRecipe && <Link className="button button-light" to={`/recipes/${dinner.recipeId}`}>Open recipe</Link>}
              <button type="button" className={`button ${hasRecipe ? 'button-ghost' : 'button-light'}`} onClick={() => setPlanning(true)}>
                {dinner ? 'Change dinner' : 'Plan dinner'}
              </button>
            </div>
          </div>

          <div className="place-setting">
            <svg className="fork" viewBox="0 0 40 200" aria-hidden="true">
              <path d="M8 6v44c0 12 5 18 9 20l-2 118a5 5 0 0 0 10 0l-2-118c4-2 9-8 9-20V6M16 6v40M24 6v40" />
            </svg>
            <div className={`plate ${dinner ? '' : 'plate-empty'}`} key={dinner?.name}>
              {photo && <img src={photo} alt="" />}
              {!photo && <p>{dinner ? dinner.name : 'Nothing planned yet'}</p>}
            </div>
            <svg className="knife" viewBox="0 0 40 200" aria-hidden="true">
              <path d="M15 112V8c14 14 18 60 14 104zM15 112v76a5 5 0 0 0 10 0v-76" />
            </svg>
            {photo && <p className="plate-label">{dinner.name}</p>}
          </div>
        </div>
      </section>

      <div className="page">
        <ListPicker />
        <section>
          <div className="section-head">
            <h2>Dinners this week</h2>
            <Link to="/mealplanner">Open planner</Link>
          </div>
          <ol className="week-dinners">
            {weekOf(today).map((day) => {
              const name = meals[day]?.Dinner?.name;
              return (
                <li key={day}>
                  <Link to={`/mealplanner?day=${day}`} aria-current={day === today ? 'date' : undefined}>
                    <span className="week-day">{formatDay(day, { weekday: 'short' })}</span>
                    <span className={name ? '' : 'muted'}>{name || 'Not planned'}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>

        <div className="home-columns">
          <section>
            <div className="section-head">
              <h2>Still to buy</h2>
              <Link to="/grocerylist">Open list</Link>
            </div>
            {toBuy.length ? (
              <ul className="check-list">
                {toBuy.slice(0, 5).map((item) => (
                  <li key={item.id}>
                    <label>
                      <input type="checkbox" checked={false} onChange={() => updateGrocery(item.id, { done: true })} />
                      <span>{item.name}</span>
                    </label>
                  </li>
                ))}
                {toBuy.length > 5 && <li className="muted">And {toBuy.length - 5} more</li>}
              </ul>
            ) : (
              <p className="muted">Your list is empty.</p>
            )}
          </section>

          <section>
            <div className="section-head">
              <h2>Latest recipes</h2>
              <Link to="/recipes">See all</Link>
            </div>
            {recipes.length ? (
              <ul className="recipe-grid">
                {recipes.slice(0, 3).map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}
              </ul>
            ) : (
              <p className="muted">Save your first recipe and it will show up here.</p>
            )}
          </section>
        </div>
      </div>

      {planning && <MealSheet day={today} type="Dinner" onClose={() => setPlanning(false)} />}
    </>
  );
}

export default Home;
