import { dismissNews } from '../lib/account.js';
import { useStore } from '../lib/store.js';

// Changes other family members made since you last pressed "Got it".
function FamilyNews({ area }) {
  const { news, families, listId } = useStore();
  const shown = news.filter((edit) => edit.area === area
    && (area === 'recipes' || area === 'family' || edit.familyId === listId));
  if (!shown.length) return null;

  const familyName = (id) => families.find((family) => family.id === id)?.name;

  return (
    <section className="news" aria-label="New from your family">
      <h2>New from your family</h2>
      <ul>
        {shown.slice(0, 5).map((edit) => (
          <li key={edit.id}>
            {edit.text}
            {families.length > 1 && (area === 'recipes' || area === 'family') && <span className="muted"> in {familyName(edit.familyId)}</span>}
          </li>
        ))}
      </ul>
      {shown.length > 5 && <p className="muted">And {shown.length - 5} more</p>}
      <button type="button" className="button button-quiet" onClick={() => dismissNews(shown.map((edit) => edit.id))}>Got it</button>
    </section>
  );
}

export default FamilyNews;
