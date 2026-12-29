import { NavLink } from 'react-router-dom';
import { Apple, BookOpen, CalendarDays, House, ShoppingBasket } from 'lucide-react';
import { useStore } from '../lib/store.js';

const TABS = [
  ['/', 'Home', House],
  ['/recipes', 'Recipes', BookOpen],
  ['/mealplanner', 'Planner', CalendarDays],
  ['/grocerylist', 'Groceries', ShoppingBasket],
  ['/nutritionhelper', 'Nutrition', Apple],
];

function TabBar() {
  const { groceries } = useStore();
  const toBuy = groceries.filter((g) => !g.done).length;

  return (
    <nav className="tab-bar" aria-label="Main">
      {TABS.map(([to, label, icon]) => {
        const Icon = icon;
        const count = to === '/grocerylist' ? toBuy : 0;
        return (
          <NavLink key={to} to={to} end={to === '/'}>
            <span className="tab-icon">
              <Icon aria-hidden="true" />
              {count > 0 && <span className="badge">{count}<span className="sr-only"> to buy</span></span>}
            </span>
            {label}
          </NavLink>
        );
      })}
    </nav>
  );
}

export default TabBar;
