import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarPlus, Pencil, ShoppingBasket, Timer, Trash2 } from 'lucide-react';
import MealSheet from '../components/MealSheet.jsx';
import RecipeSheet from '../components/RecipeSheet.jsx';
import { FavoriteButton } from '../components/RecipeCard.jsx';
import { usePhoto } from '../lib/images.js';
import { addDays, todayKey } from '../lib/dates.js';
import { toItems } from '../lib/groceries.js';
import { addGroceries, deleteRecipe, useStore } from '../lib/store.js';
import { notify } from '../lib/toast.js';

function RecipeDetail() {
  const { id } = useParams();
  const { recipes, families } = useStore();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState(null);
  const recipe = recipes.find((r) => r.id === id);
  const photo = usePhoto(recipe?.photo);

  if (!recipe) {
    return (
      <div className="page">
        <title>Recipe not found | Cooking Mama</title>
        <section className="empty">
          <h1>Recipe not found</h1>
          <p>It may have been deleted, or saved in a different browser.</p>
          <Link className="button" to="/recipes">See all recipes</Link>
        </section>
      </div>
    );
  }

  const sharedWith = families.filter((family) => recipe.familyIds?.includes(family.id)).map((family) => family.name);
  const nextTwoWeeks = Array.from({ length: 14 }, (_, i) => addDays(todayKey(), i));

  const handleShop = () => {
    const added = addGroceries(toItems(recipe.ingredients));
    notify(added
      ? `Added ${added} ${added === 1 ? 'item' : 'items'} to your grocery list.`
      : 'Everything here is already on your grocery list.');
  };

  const handleDelete = () => {
    deleteRecipe(recipe);
    navigate('/recipes');
  };

  return (
    <article className="page recipe-detail">
      <title>{`${recipe.title} | Cooking Mama`}</title>
      <Link className="back-link" to="/recipes"><ArrowLeft aria-hidden="true" /> Recipes</Link>

      <header className={photo ? 'recipe-head has-photo' : 'recipe-head'}>
        {photo && <img src={photo} alt={recipe.title} />}
        <div>
          <div className="page-title">
            <h1>{recipe.title}</h1>
            <FavoriteButton recipe={recipe} />
          </div>
          {recipe.calories && <p>{recipe.calories} kcal per serving</p>}
          {recipe.tags.length > 0 && <p className="muted">{recipe.tags.join(', ')}</p>}
          {recipe.isMine === false && <p className="muted">Added by {recipe.owner.name}</p>}
          {sharedWith.length > 0 && <p className="muted">Shared with {sharedWith.join(' and ')}</p>}
          {recipe.lastEdit && <p className="muted">{recipe.lastEdit.text}</p>}
          <div className="actions">
            <button type="button" className="button" onClick={() => setSheet('plan')}><CalendarPlus aria-hidden="true" /> Plan this meal</button>
            <button type="button" className="button button-quiet" onClick={handleShop}><ShoppingBasket aria-hidden="true" /> Add to groceries</button>
          </div>
        </div>
      </header>

      <div className="recipe-columns">
        <section>
          <h2>Ingredients</h2>
          <ul className="check-list">
            {recipe.ingredients.map((item, i) => (
              <li key={i}><label><input type="checkbox" /><span>{item}</span></label></li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Instructions</h2>
          <ol className="steps">
            {recipe.steps.map(({ text, minutes }, i) => (
              <li key={i}>
                <div>{text}{minutes && <span className="step-time"><Timer aria-hidden="true" /> {minutes} min</span>}</div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="actions">
        {recipe.canEdit !== false && <button type="button" className="text-button" onClick={() => setSheet('edit')}><Pencil aria-hidden="true" /> Edit recipe</button>}
        {recipe.isMine !== false && <button type="button" className="text-button danger" onClick={handleDelete}><Trash2 aria-hidden="true" /> Delete recipe</button>}
      </div>

      {sheet === 'plan' && <MealSheet recipe={recipe} day={todayKey()} type="Dinner" days={nextTwoWeeks} onClose={() => setSheet(null)} />}
      {sheet === 'edit' && <RecipeSheet recipe={recipe} onClose={() => setSheet(null)} />}
    </article>
  );
}

export default RecipeDetail;
