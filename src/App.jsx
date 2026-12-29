import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Recipes from './pages/Recipes.jsx';
import RecipeDetail from './pages/RecipeDetail.jsx';
import MealPlanner from './pages/MealPlanner.jsx';
import GroceryList from './pages/GroceryList.jsx';
import NutritionHelper from './pages/NutritionHelper.jsx';
import Forums from './pages/Forums.jsx';
import Family from './pages/Family.jsx';
import Account from './pages/Account.jsx';
import { ForgotPassword, LogIn, ResetPassword, SignUp } from './pages/Auth.jsx';
import { NotFound, Privacy } from './pages/Info.jsx';

function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/recipes" element={<Recipes />} />
          <Route path="/recipes/:id" element={<RecipeDetail />} />
          <Route path="/mealplanner" element={<MealPlanner />} />
          <Route path="/grocerylist" element={<GroceryList />} />
          <Route path="/nutritionhelper" element={<NutritionHelper />} />
          <Route path="/forums" element={<Forums />} />
          <Route path="/family" element={<Family />} />
          <Route path="/account" element={<Account />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/login" element={<LogIn />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
