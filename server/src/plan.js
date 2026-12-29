// Daily calorie and macro plan for reaching a goal weight.
// Resting calories: Mifflin-St Jeor equation, for adults.
const ACTIVITY = { sedentary: 1.2, light: 1.375, moderate: 1.55, very: 1.725 };
// Commonly used daily minimums without medical supervision.
const MINIMUM = { female: 1200, male: 1500 };
const KCAL_PER_LB = 3500;
const MAX_GAIN_PACE = 1;
const HEALTHY_BMI_MIN = 18.5;

export function ageOn(birthDate, today) {
  const hadBirthday = today.slice(5) >= birthDate.slice(5);
  return Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4)) - (hadBirthday ? 0 : 1);
}

const unavailable = (reason, message) => ({ available: false, reason, message });

export function buildPlan(profile, weightLb, today) {
  const { sex, birthDate, heightIn, activityLevel, goalWeightLb, paceLbPerWeek } = profile ?? {};
  if (!sex || !birthDate || !heightIn || !activityLevel || !goalWeightLb || !weightLb) {
    return unavailable('incomplete', 'Add your weight, goal weight, height, birth date, sex and activity level to see a plan.');
  }
  const age = ageOn(birthDate, today);
  if (age < 18) {
    return unavailable('age', 'Plans are for adults. If you are under 18, talk to a doctor about healthy eating while you are growing.');
  }

  const lowestHealthy = Math.ceil((HEALTHY_BMI_MIN * heightIn ** 2) / 703);
  if (goalWeightLb < lowestHealthy && goalWeightLb < weightLb) {
    return unavailable('goal', `For your height, a healthy goal is at least ${lowestHealthy} lbs. Choose a higher goal, or talk to a doctor.`);
  }

  const kg = weightLb * 0.45359237;
  const resting = 10 * kg + 6.25 * heightIn * 2.54 - 5 * age + (sex === 'male' ? 5 : -161);
  const maintenance = resting * ACTIVITY[activityLevel];
  const difference = goalWeightLb - weightLb;
  const direction = Math.abs(difference) < 1 ? 'maintain' : difference < 0 ? 'lose' : 'gain';

  let target = maintenance;
  if (direction === 'lose') target = maintenance - (paceLbPerWeek * KCAL_PER_LB) / 7;
  if (direction === 'gain') target = maintenance + (Math.min(paceLbPerWeek, MAX_GAIN_PACE) * KCAL_PER_LB) / 7;
  const atMinimum = direction === 'lose' && target < MINIMUM[sex];
  // Never raise someone above maintenance just because the minimum is higher.
  if (atMinimum) target = Math.min(MINIMUM[sex], maintenance);

  const calories = Math.round(target / 10) * 10;
  const weeklyChange = ((calories - maintenance) * 7) / KCAL_PER_LB;
  const reachable = direction !== 'maintain' && Math.abs(weeklyChange) >= 0.1;

  // Protein from goal weight, 30% of calories from fat, and carbs for the rest.
  const protein = Math.min(Math.round(goalWeightLb * 0.7), Math.round((calories * 0.35) / 4));
  const fat = Math.round((calories * 0.3) / 9);
  const carbs = Math.round((calories - protein * 4 - fat * 9) / 4);

  return {
    available: true,
    direction,
    restingCalories: Math.round(resting),
    maintenanceCalories: Math.round(maintenance),
    calories,
    protein,
    carbs,
    fat,
    weeklyChangeLb: direction === 'maintain' ? 0 : Math.round(weeklyChange * 10) / 10,
    weeks: reachable ? Math.ceil(difference / weeklyChange) : null,
    atMinimum,
    note: 'This is an estimate, not medical advice. Talk to a doctor first if you are pregnant, breastfeeding, or have a health condition or a history of an eating disorder.',
  };
}
