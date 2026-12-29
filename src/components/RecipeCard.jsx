import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { usePhoto } from '../lib/images.js';
import { toggleFavorite } from '../lib/store.js';

export function FavoriteButton({ recipe }) {
  return (
    <button
      type="button"
      className="icon-button favorite"
      aria-pressed={recipe.favorite}
      aria-label={`Favorite ${recipe.title}`}
      onClick={() => toggleFavorite(recipe.id)}
    >
      <Heart aria-hidden="true" />
    </button>
  );
}

// Without a photo, the card shows its ingredients like a handwritten index card.
function RecipeCard({ recipe }) {
  const url = usePhoto(recipe.photo);
  const count = recipe.ingredients.length;

  return (
    <li className="recipe-card">
      {url ? (
        <img className="recipe-photo" src={url} alt="" />
      ) : (
        <div className="index-card" aria-hidden="true">
          {recipe.ingredients.slice(0, 4).map((item, i) => <span key={i}>{item}</span>)}
        </div>
      )}
      <div className="recipe-info">
        <h3><Link to={`/recipes/${recipe.id}`}>{recipe.title}</Link></h3>
        <p>
          {count} {count === 1 ? 'ingredient' : 'ingredients'}
          {recipe.calories && `, ${recipe.calories} kcal`}
        </p>
        {recipe.isMine === false && <p>From {recipe.owner.name}</p>}
      </div>
      <FavoriteButton recipe={recipe} />
    </li>
  );
}

export default RecipeCard;
