import fruits from '../assets/fruits.png';
import vegetables from '../assets/vegetables.png';
import grains from '../assets/grains.png';
import protein from '../assets/protein.png';
import household from '../assets/household.png';
import frozen from '../assets/frozen.png';
import beverages from '../assets/beverages.png';
import meat from '../assets/meat.png';
import canned from '../assets/canned.png';
import snacks from '../assets/snacks.png';
import sauces from '../assets/sauces.png';
import extra from '../assets/extra.png';

export const CATEGORIES = [
  { name: 'Fruits', icon: fruits },
  { name: 'Vegetables', icon: vegetables },
  { name: 'Grains', icon: grains },
  { name: 'Protein', icon: protein },
  { name: 'Household', icon: household },
  { name: 'Frozen', icon: frozen },
  { name: 'Beverages', icon: beverages },
  { name: 'Meat', icon: meat },
  { name: 'Canned Goods', icon: canned },
  { name: 'Snacks', icon: snacks },
  { name: 'Sauces', icon: sauces },
  { name: 'Extra', icon: extra },
];

// First match wins, so packaged forms ("chicken broth") come before raw ones ("chicken").
const RULES = [
  ['Frozen', 'frozen|ice cream|popsicles?'],
  ['Canned Goods', 'canned|cans?|tins?|broth|stock|beans?|chickpeas?|lentils?|crushed tomatoes'],
  ['Sauces', 'sauce|ketchup|mustard|mayo|mayonnaise|salsa|vinegar|dressing|oil|paste|syrup|honey'],
  ['Household', 'soap|detergent|paper|towels?|foil|bags?|sponges?|bleach|wipes'],
  ['Snacks', 'chips|crackers?|cookies?|popcorn|pretzels?|candy|chocolate|nuts?|almonds?|peanuts?'],
  ['Beverages', 'juice|coffee|tea|soda|water|beer|wine|lemonade'],
  ['Meat', 'chicken|beef|pork|steak|turkey|bacon|sausages?|ham|lamb|ribs|chorizo'],
  ['Protein', 'eggs?|tofu|fish|salmon|tuna|shrimp|cheese|feta|yogurt|milk|butter|cream'],
  ['Vegetables', 'onions?|garlic|tomato(es)?|potato(es)?|carrots?|lettuce|spinach|kale|broccoli|celery|cucumbers?|mushrooms?|zucchini|corn|cabbage|cilantro|parsley|basil|scallions?|peas|jalapeños?|(bell|red|green|yellow) peppers?|ginger'],
  ['Fruits', 'apples?|bananas?|oranges?|limes?|lemons?|berries|strawberries|blueberries|grapes?|mangos?|mangoes|pineapple|avocados?|peach(es)?|pears?|melon|watermelon'],
  ['Grains', 'rice|pasta|spaghetti|noodles?|bread|flour|oats|oatmeal|cereal|quinoa|tortillas?|buns?|bagels?|granola'],
].map(([category, words]) => [category, new RegExp(`(^|[^a-z])(${words})(?![a-z])`, 'i')]);

export function guessCategory(name) {
  return RULES.find(([, pattern]) => pattern.test(name))?.[0] || 'Extra';
}

export const toItems = (names) => names.map((name) => ({ name, category: guessCategory(name) }));
