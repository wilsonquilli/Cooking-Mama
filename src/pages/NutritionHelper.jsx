import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import Placeholder from "../assets/Placeholder_Cooking_Mama_Logo.png";
import "./Pages.css";
import Card from "../components/Card.jsx";
import WeightIcon from "../assets/weight.png";
import StepsIcon from "../assets/steps.png";
import WaterIcon from "../assets/water.png";
import CaloriesIcon from "../assets/calories.png";
import ProteinsIcon from "../assets/proteins.png";
import CarbsIcon from "../assets/carbs.png";
import ExerciseIcon from "../assets/exercise.png";
import SleepIcon from "../assets/sleep.png";

function NutritionHelper() {
    return(
        <>
            <Navbar />
                <main>
                    <section>
                    <div className="nh-header">
                            <img src={Placeholder} alt="Nutrition" />
                                <div className="nh-text">
                                    <h1> "Let food be thy medicine, and medicine be thy food." - Hippocrates </h1>
                                        <button> Get Started! </button>
                                </div>
                        </div>
                    </section>

                    <section className = "nh-goals"> {/* Goals Card Section*/}
                        <Card 
                            title = "Weight Goal"
                            description = "Target: 180 lbs"
                            image = {WeightIcon}
                            variant = "goals"
                        />
                        <Card 
                            title = "Step Goal"
                            description = "10,000 Steps a Day"
                            image = {StepsIcon}
                            variant = "goals"
                        />
                        <Card 
                            title = "Water Intake"
                            description = "3L a Day"
                            image = {WaterIcon}
                            variant = "goals"
                        />
                    </section>

                    <section className = "nh-macros"> {/* Calories/Macros/Heart Healthy/Low Carb Card Section*/}
                        <Card 
                            title = "Calories"
                            description = "2,200 Calories a Day"
                            image = {CaloriesIcon}
                            variant = "macros"
                        />
                        <Card 
                            title = "Proteins"
                            description = "150g a Day"
                            image = {ProteinsIcon}
                            variant = "macros"
                        />
                        <Card 
                            title = "Carbs"
                            description = "250g a Day"
                            image = {CarbsIcon}
                            variant = "macros"
                        />
                    </section>

                    <section className = "nh-exercise"> {/* Steps and Exercise Tracker Section*/}
                        <Card 
                            title = "Steps"
                            description = "10,000 Steps a Day"
                            image = {StepsIcon}
                            variant = "exercise"
                        />
                        <Card 
                            title = "Exercise"
                            description = "2 Hours a Day"
                            image = {ExerciseIcon}
                            variant = "exercise"
                        />
                    </section>

                    <section className = "nh-weight"> {/* Weight Tracker Section*/}
                        <Card 
                            title = "Weight"
                            description = "Today 220lbs"
                            image = {WeightIcon}
                            variant = "weight"
                        />
                    </section>

                    <section className = "nh-sleep"> {/* Sleep Tracker Section*/}
                        <Card 
                            title = "Sleep"
                            description = "8 Hours a Day"
                            image = {SleepIcon}
                            variant = "sleep"
                        />
                    </section>

                </main>
            <Footer />
        </>
    );
}

export default NutritionHelper