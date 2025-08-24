import Home from "./pages/Home.jsx";
import About from "./pages/About.jsx";
import Recipes from "./pages/Recipes.jsx";
import MealPlanner from "./pages/MealPlanner.jsx";
import GroceryList from "./pages/GroceryList.jsx";
import NutritionHelper from "./pages/NutritionHelper.jsx";
import Forums from "./pages/Forums.jsx";
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

function App() {
  return (
    <Router>
      <Routes>
        <Route path = "/" element = {<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/recipes" element={<Recipes />} />
        <Route path = "/mealplanner" element = {<MealPlanner /> } />
        <Route path = "/grocerylist" element = {<GroceryList />} />
        <Route path = "/nutritionhelper" element = {<NutritionHelper />} />
        <Route path = "/forums" element = {<Forums />} />
      </Routes>
    </Router>
  );
}

export default App;