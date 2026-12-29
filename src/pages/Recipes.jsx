import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Heart, Plus, Search } from 'lucide-react';
import FamilyNews from '../components/FamilyNews.jsx';
import Mascot from '../components/Mascot.jsx';
import PageHeader from '../components/PageHeader.jsx';
import RecipeCard from '../components/RecipeCard.jsx';
import RecipeSheet from '../components/RecipeSheet.jsx';
import { saveRecipe, useStore } from '../lib/store.js';
import { SAMPLE_RECIPES } from '../lib/samples.js';

function Recipes() {
  const { recipes } = useStore();
  const [params, setParams] = useSearchParams();
  const [tag, setTag] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [adding, setAdding] = useState(false);

  const query = params.get('q') || '';
  const setQuery = (q) => setParams(q ? { q } : {}, { replace: true });

  const tags = [...new Set(recipes.flatMap((r) => r.tags))].sort();
  const activeTag = tags.includes(tag) ? tag : '';
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = recipes.filter((r) => {
    const text = [r.title, ...r.ingredients, ...r.tags].join(' ').toLowerCase();
    return words.every((word) => text.includes(word))
      && (!activeTag || r.tags.includes(activeTag))
      && (!onlyFavorites || r.favorite);
  });

  const clearFilters = () => {
    setQuery('');
    setTag('');
    setOnlyFavorites(false);
  };

  return (
    <div className="page">
      <PageHeader title="Recipes">
        <button type="button" className="button" onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" /> Upload recipe
        </button>
      </PageHeader>

      <FamilyNews area="recipes" />

      {recipes.length === 0 ? (
        <section className="empty">
          <Mascot />
          <h2>Start your cookbook</h2>
          <p>Upload a family recipe with its ingredients, steps and a photo. Or load three samples to see how it works.</p>
          <div className="actions">
            <button type="button" className="button" onClick={() => setAdding(true)}>Upload a recipe</button>
            <button type="button" className="button button-quiet" onClick={() => [...SAMPLE_RECIPES].reverse().forEach(saveRecipe)}>
              Load samples
            </button>
          </div>
        </section>
      ) : (
        <>
          <div className="filters">
            <div className="search">
              <Search aria-hidden="true" />
              <input
                type="search"
                aria-label="Search your recipes"
                placeholder="Search by name, ingredient or tag"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="chips" role="group" aria-label="Filter recipes">
              <button type="button" className="chip" aria-pressed={onlyFavorites} onClick={() => setOnlyFavorites(!onlyFavorites)}>
                <Heart aria-hidden="true" /> Favorites
              </button>
              {tags.map((t) => (
                <button type="button" key={t} className="chip" aria-pressed={t === activeTag} onClick={() => setTag(t === activeTag ? '' : t)}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          <h2 className="sr-only">All Recipes</h2>
          {shown.length ? (
            <ul className="recipe-grid">
              {shown.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}
            </ul>
          ) : (
            <section className="empty">
              <h2>No recipes match</h2>
              <p>Try a different word, or clear the filters to see all {recipes.length}.</p>
              <button type="button" className="button button-quiet" onClick={clearFilters}>Clear filters</button>
            </section>
          )}
        </>
      )}

      {adding && <RecipeSheet onClose={() => setAdding(false)} />}
    </div>
  );
}

export default Recipes;
