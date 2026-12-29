import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Beef, Dumbbell, Flame, Footprints, GlassWater, Moon, Scale, Target, Wheat } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import Sheet from '../components/Sheet.jsx';
import { logValue, plannedCalories, saveGoals, useStore } from '../lib/store.js';
import { notify } from '../lib/toast.js';
import { formatDay, todayKey } from '../lib/dates.js';

const GROUPS = [
  ['Food and water', [
    { key: 'calories', label: 'Calories', unit: 'kcal', steps: [100, 250], icon: Flame },
    { key: 'protein', label: 'Protein', unit: 'g', steps: [10, 25], icon: Beef },
    { key: 'carbs', label: 'Carbs', unit: 'g', steps: [10, 25], icon: Wheat },
    { key: 'water', label: 'Water', unit: 'L', steps: [0.25, 0.5], icon: GlassWater },
  ]],
  ['Movement and rest', [
    { key: 'steps', label: 'Steps', unit: 'steps', steps: [500, 1000], icon: Footprints },
    { key: 'exercise', label: 'Exercise', unit: 'min', steps: [15, 30], icon: Dumbbell },
    { key: 'sleep', label: 'Sleep', unit: 'hours', steps: [0.5, 1], icon: Moon },
  ]],
];
const METRICS = GROUPS.flatMap(([, metrics]) => metrics);
const WEIGHT = { key: 'weight', label: 'Weight', unit: 'lbs' };

const toNumber = (text) => Math.max(0, Number(text) || 0);

function MetricRow({ metric, value, goal, onChange, children }) {
  const { label, unit, steps, icon } = metric;
  const Icon = icon;
  const reached = goal > 0 && value >= goal;

  return (
    <li className={`metric ${reached ? 'is-reached' : ''}`}>
      <span className="metric-icon"><Icon aria-hidden="true" /></span>
      <div className="metric-main">
        <label>
          <span className="metric-label">{label}</span>
          <input
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            placeholder="0"
            value={value || ''}
            onChange={(e) => onChange(toNumber(e.target.value))}
          />
          <span className="muted">of {goal.toLocaleString()} {unit}</span>
        </label>
        <div className="bar" aria-hidden="true"><span style={{ transform: `scaleX(${goal ? Math.min(1, value / goal) : 0})` }} /></div>
        {children}
      </div>
      <div className="metric-steps">
        {steps.map((step) => (
          <button
            type="button"
            key={step}
            className="chip"
            aria-label={`Add ${step} ${unit} to ${label.toLowerCase()}`}
            onClick={() => onChange(Math.round((value + step) * 100) / 100)}
          >
            +{step.toLocaleString()}
          </button>
        ))}
      </div>
    </li>
  );
}

function GoalsSheet({ goals, onClose }) {
  const [form, setForm] = useState(goals);

  const handleSubmit = (e) => {
    e.preventDefault();
    saveGoals(Object.fromEntries(Object.entries(form).map(([key, value]) => [key, toNumber(value)])));
    notify('Goals saved.');
    onClose();
  };

  return (
    <Sheet title="Your goals" onClose={onClose}>
      <form className="form" onSubmit={handleSubmit}>
        <div className="goal-fields">
          {[WEIGHT, ...METRICS].map(({ key, label, unit }) => (
            <label key={key}>
              {label === 'Steps' ? label : `${label} (${unit})`}
              <input
                type="number"
                min="0"
                step="any"
                required
                inputMode="decimal"
                value={form[key]}
                onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
              />
            </label>
          ))}
        </div>
        <div className="actions"><button type="submit" className="button">Save goals</button></div>
      </form>
    </Sheet>
  );
}

function NutritionHelper() {
  const { log, goals, meals } = useStore();
  const [editing, setEditing] = useState(false);
  const [params] = useSearchParams();
  const fasting = params.get('tab') === 'fasting';

  const today = todayKey();
  const entry = log[today] || {};
  const planned = plannedCalories(meals, today);
  const lastWeighed = Object.keys(log).filter((day) => day <= today && log[day].weight).sort().at(-1);
  const weight = lastWeighed ? log[lastWeighed].weight : 0;
  const difference = Math.round(Math.abs(weight - goals.weight) * 10) / 10;

  let weightNote = 'Enter your weight to see how far you are from your goal.';
  if (weight) {
    weightNote = difference ? `${difference} lbs from your goal of ${goals.weight} lbs.` : 'You are at your goal.';
    if (lastWeighed !== today) weightNote += ` Last entered ${formatDay(lastWeighed, { month: 'short', day: 'numeric' })}.`;
  }

  return (
    <div className="page">
      <PageHeader title="Nutrition Helper">
        {!fasting && <button type="button" className="button" onClick={() => setEditing(true)}><Target aria-hidden="true" /> Edit goals</button>}
      </PageHeader>

      <nav className="page-tabs" aria-label="Nutrition Helper sections">
        <Link to="/nutritionhelper" replace aria-current={fasting ? undefined : 'page'}>Tracker</Link>
        <Link to="/nutritionhelper?tab=fasting" replace aria-current={fasting ? 'page' : undefined}>Fasting</Link>
      </nav>

      {fasting ? (
        <section className="empty">
          <h2>Fasting is coming later</h2>
          <p>This tab will show the effects of fasting.</p>
        </section>
      ) : (
      <div className="nutrition-columns">
        {GROUPS.map(([title, metrics]) => (
          <section key={title}>
            <h2>{title}</h2>
            <ul className="metrics">
              {metrics.map((metric) => (
                <MetricRow
                  key={metric.key}
                  metric={metric}
                  value={entry[metric.key] || 0}
                  goal={goals[metric.key]}
                  onChange={(value) => logValue(today, metric.key, value)}
                >
                  {metric.key === 'calories' && planned > 0 && planned !== entry.calories && (
                    <button type="button" className="text-button" onClick={() => logValue(today, 'calories', planned)}>
                      Use today&rsquo;s meal plan ({planned.toLocaleString()} kcal)
                    </button>
                  )}
                </MetricRow>
              ))}
            </ul>
            {title === 'Movement and rest' && (
              <div className="weight">
                <span className="metric-icon"><Scale aria-hidden="true" /></span>
                <label>
                  <span className="metric-label">Weight today</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    placeholder={weight || '0'}
                    value={entry.weight || ''}
                    onChange={(e) => logValue(today, 'weight', toNumber(e.target.value))}
                  />
                  <span className="muted">lbs</span>
                </label>
                <p>{weightNote}</p>
              </div>
            )}
          </section>
        ))}
      </div>
      )}

      {editing && <GoalsSheet goals={goals} onClose={() => setEditing(false)} />}
    </div>
  );
}

export default NutritionHelper;
