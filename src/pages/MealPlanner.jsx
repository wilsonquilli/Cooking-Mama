import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import HeaderQuote from "../components/HeaderQuote.jsx";
import "./Pages.css"; 

function MealPlanner() {
  const today = new Date();
  const options = { weekday: "long", year: "numeric", month: "long", day: "numeric" };
  const formattedDate = today.toLocaleDateString(undefined, options);

  const [dayIndex, setDayIndex] = useState(0);
  const days = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const currentDay = days[(today.getDay() + dayIndex + 7) % 7];

  const mealTypes = ["Breakfast", "Lunch", "Dinner", "Snack"];
  const emptyMeal = { name: "", image: "", calories: "" };

  const initialMeals = Object.fromEntries(
    days.map(day => [day, Object.fromEntries(mealTypes.map(type => [type, { ...emptyMeal }]))])
  );
  const [meals, setMeals] = useState(initialMeals);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCell, setSelectedCell] = useState({ day: "", mealType: "" });

  const handleInputChange = (day, mealType, field, value) => {
    setMeals(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [mealType]: {
          ...prev[day][mealType],
          [field]: value
        }
      }
    }));
  };

  const openModal = (day, mealType) => {
    setSelectedCell({ day, mealType });
    setModalOpen(true);
  };

  return (
    <>
      <Navbar />

      <section>
        <HeaderQuote pageKey = "mealplanner" button = "Plan Now!" />
      </section>

      {/* Daily Card View */}
      <header className="meal-header">
        <h2>{formattedDate}</h2>
        <motion.button 
          className="quick-add"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          + Quick Add
        </motion.button>
      </header>

      <div className="day-nav">
        <motion.button 
          onClick={() => setDayIndex(dayIndex - 1)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          ⬅ Yesterday
        </motion.button>
        <h3>{currentDay}</h3>
        <motion.button 
          onClick={() => setDayIndex(dayIndex + 1)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          Tomorrow ➡
        </motion.button>
      </div>

      <motion.div 
  className="meal-cards"
  initial="hidden"
  animate="visible"
  variants={{
    visible: { transition: { staggerChildren: 0.1 } }
  }}
>
        {mealTypes.map(mealType => (
          <motion.div 
            key={mealType} 
            className="card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ scale: 1.05, boxShadow: "0px 5px 15px rgba(0,0,0,0.2)" }}
            transition={{ duration: 0.3 }}
          >
            <h4>{mealType}</h4>
            <input
              type="text"
              placeholder="Dish Name"
              value={meals[currentDay][mealType]?.name || ""}
              onChange={e => handleInputChange(currentDay, mealType, "name", e.target.value)}
            />
            <input
              type="number"
              placeholder="Calories"
              value={meals[currentDay][mealType]?.calories || ""}
              onChange={e => handleInputChange(currentDay, mealType, "calories", e.target.value)}
            />
            <input
              type="file"
              accept="image/*"
              onChange={e =>
                handleInputChange(
                  currentDay,
                  mealType,
                  "image",
                  URL.createObjectURL(e.target.files[0])
                )
              }
            />
            {meals[currentDay][mealType]?.image && (
              <motion.img 
                src={meals[currentDay][mealType].image} 
                alt="Preview"
                whileHover={{ scale: 1.1, rotate: 2 }}
                transition={{ duration: 0.3 }}
              />
            )}
            <p>{meals[currentDay][mealType]?.calories ? meals[currentDay][mealType].calories + " kcal" : ""}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Weekly Grid View */}
      <h2 style={{ marginTop: "2rem", textAlign: "center" }}>Weekly Overview</h2>
      <div className="meal-grid">
        <table>
          <thead>
            <tr>
              <th>Meal</th>
              {days.map(day => (
                <th key={day}>{day}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {mealTypes.map(mealType => (
              <tr key={mealType}>
                <td className="meal-type">{mealType}</td>
                {days.map(day => {
                  const meal = meals[day][mealType];
                  return (
                    <motion.td 
                      key={day + mealType} 
                      className="meal-cell"
                      whileHover={{ scale: 1.02, backgroundColor: "#f1faff" }}
                      transition={{ duration: 0.2 }}
                    >
                      {meal?.image && <motion.img src={meal.image} alt="meal" whileHover={{ scale: 1.1 }} />}
                      <p>{meal?.name || ""}</p>
                      <motion.button
                        className="add-meal-btn"
                        onClick={() => openModal(day, mealType)}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        {meal?.name ? "Edit Meal" : "Add Meal"}
                      </motion.button>
                    </motion.td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div 
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div 
              className="modal"
              initial={{ y: -50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -50, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
            >
              <motion.button 
                className="modal-close"
                onClick={() => setModalOpen(false)}
                whileHover={{ rotate: 90 }}
              >
                ✖
              </motion.button>

              <h3>{selectedCell.mealType} - {selectedCell.day}</h3>
              <input
                type="text"
                placeholder="Dish Name"
                value={meals[selectedCell.day][selectedCell.mealType]?.name || ""}
                onChange={e => handleInputChange(selectedCell.day, selectedCell.mealType, "name", e.target.value)}
              />
              <input
                type="number"
                placeholder="Calories"
                value={meals[selectedCell.day][selectedCell.mealType]?.calories || ""}
                onChange={e => handleInputChange(selectedCell.day, selectedCell.mealType, "calories", e.target.value)}
              />
              <input
                type="file"
                accept="image/*"
                onChange={e => handleInputChange(selectedCell.day, selectedCell.mealType, "image", URL.createObjectURL(e.target.files[0]))}
              />
              <motion.button
                onClick={() => setModalOpen(false)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Save
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        className="planner-grocery-list"
        whileHover={{ scale: 1.05, boxShadow: "0px 5px 15px rgba(0,0,0,0.3)" }}
        whileTap={{ scale: 0.95 }}
      >
        Create Your Grocery List for the Week!
      </motion.button>

      <Footer />
    </>
  );
}

export default MealPlanner;