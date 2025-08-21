import About from "./pages/About.jsx";
import Upload from "./pages/Upload.jsx";
import MealPlanner from "./pages/MealPlanner.jsx";
import GroceryList from "./pages/GroceryList.jsx";
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<About />} />
        <Route path="/upload" element={<Upload />} />
        <Route path = "/mealplanner" element = {<MealPlanner /> } />
        <Route path = "/grocerylist" element = {<GroceryList />} />
      </Routes>
    </Router>
  );
}

export default App;