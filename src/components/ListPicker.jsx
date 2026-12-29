import { useState } from 'react';
import { showList } from '../lib/account.js';
import { useStore } from '../lib/store.js';

// Switches meals and groceries between your own and each family's.
function ListPicker() {
  const { families, listId } = useStore();
  const [loading, setLoading] = useState(false);
  if (!families.length) return null;

  const choose = async (id) => {
    if (id === listId) return;
    setLoading(true);
    await showList(id);
    setLoading(false);
  };

  return (
    <div className="chips list-picker" role="group" aria-label="Meal plan and grocery list to show" aria-busy={loading}>
      {[{ id: null, name: 'Personal' }, ...families].map((list) => (
        <button type="button" key={list.id} className="chip" aria-pressed={list.id === listId} disabled={loading} onClick={() => choose(list.id)}>
          {list.name}
        </button>
      ))}
    </div>
  );
}

export default ListPicker;
