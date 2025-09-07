import { motion } from "framer-motion";
import Footer from "../components/Footer.jsx";
import Navbar from "../components/Navbar.jsx";
import './Pages.css';
import about_pic from "../assets/about_pic.png.jpeg";
import { useNavigate } from "react-router-dom";
import HeaderQuote from "../components/HeaderQuote.jsx";
import PlaceHolder from '../assets/Placeholder_Cooking_Mama_Logo.png';

const InfoBlock = ({ title, children }) => (
  <motion.div
    className="info-block-card"
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5 }}
  >
    <h2>{title}</h2>
    <p>{children}</p>
  </motion.div>
);


const FeatureLayer = ({ title, description, buttonText, link }) => {
  const navigate = useNavigate();

  return (
    <motion.section
      className="layer"
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      aria-labelledby={`${title.toLowerCase().replace(/\s+/g, '-')}-title`}
    >
      <div className="layer_text">
        <h3 id={`${title.toLowerCase().replace(/\s+/g, '-')}-title`}>{title}</h3>
        <p>{description}</p>
        <motion.button
          whileHover={{ scale: 1.05, backgroundColor: "#ee9356" }}
          whileTap={{ scale: 0.95 }}
          className="feature-button"
          onClick={() => navigate(link)}
        >
          {buttonText}
        </motion.button>
      </div>
      <div className="layer_images">
        <img src={PlaceHolder} alt={`${title} feature illustration`} />
      </div>
    </motion.section>
  );
};

export default function Home() {
  return (
    <>
      <Navbar />

      <section>
        <HeaderQuote pageKey = "about" button = "All About Me"/>
      </section>

      <motion.header
        className="headers"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        <motion.h1
          initial={{ y: -30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.6 }}
        >
          Cooking Mama
        </motion.h1>
        <motion.h2
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.6 }}
        >
          Where Love Meets Flavor
        </motion.h2>
        <motion.h4
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.6 }}
        >
          Cook smarter. Plan better. Live healthier.
        </motion.h4>
      </motion.header>

      <hr />

      <section className="about_section" id = "about">
        <article className="about_creator">
          <motion.img
            src={about_pic}
            alt="Me and Katty (Mom)"
            className="about_img"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.7 }}
          />
          <motion.div
            className="about_text"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.8 }}
          >
            <p>
              Hello everyone, my name is Wilson Quilli, and I am currently a Junior at Penn State University.
              I have a passion for developing web applications that are not only widely accessible but also provide an enjoyable user experience.
              You can explore my credentials, including my academic background, detailed below.
            </p>
            <p>
              A brief background on Cooking Mama: Growing up, my siblings and I would frequently ask our mother what was for dinner, a daily occurrence that, over the course of 18 years, I can only imagine became quite challenging for her.
              Inspired by this dynamic, I created Cooking Mama to streamline our family's meal planning.
              Through this application, we no longer need to ask repeatedly, and it even allows us to suggest weekly dinner ideas for my mother.
            </p>
            <p>
              Understanding that everyone has unique recipes, I incorporated a feature enabling users to upload and save their own recipes, fostering a community where individuals can share and explore diverse culinary creations.
              Additionally, having personally faced challenges with weight management during my youth, I designed the Nutrition Helper feature modeled in part after apps like MyFitnessPal to promote healthier eating habits.
            </p>
            <p>
              Cooking Mama represents a labor of love and dedication, and I sincerely hope you find value and enjoyment in using it.
            </p>
            <p>
              <strong>
                This project is lovingly dedicated to&nbsp; 
                <span className="katty-quilli"> Katty Quilli
                  <div className="heart"></div>
                </span>.
              </strong>
            </p>
          </motion.div>
        </article>

        <section className="about_sub">
          <InfoBlock title="Education">
            Penn State University 2023-2027: Bachelors in Computer Science
          </InfoBlock>
          <InfoBlock title="Skills">
            <ul>
                <li>
                    Python
                </li>
                <li>
                    C++
                </li>  
                <li>
                   HTML/CSS
                </li>  
                <li>
                    JavaScript
                </li>  
                <li>
                    React
                </li>  
                <li>
                    Git
                </li>      
            </ul>     
          </InfoBlock>
          <InfoBlock title="Hobbies/Interests">
            I enjoy spending time with my family and friends, playing video games such as Call of Duty, watching and playing soccer/football, creating YouTube and TikTok videos with friends, and coding web applications like this one!
          </InfoBlock>
          <InfoBlock title="Certifications">
            Meta Front-End Developer Professional Certificate. Issued by Meta, in August 2025.
          </InfoBlock>

          <InfoBlock title = "Contact">
             <div className="contact">
            <button>
              <a href="mailto:wilo240105@gmail.com" target="_blank">Email: wilo240105@gmail.com</a>
            </button>
            <button>
              <a href="https://www.linkedin.com/in/wilson-quilli-8469b4291/" target="_blank">LinkedIn:  Wilson Quilli</a>
            </button>
            <button>
              <a href="https://github.com/wilsonquilli" target="_blank"> GitHub: wilsonquilli</a>
            </button>
          </div>
          </InfoBlock>
        </section>
      </section>

      <hr />

      <FeatureLayer
        title="Recipes"
        description="Contribute your own culinary creations by uploading custom recipes, complete with ingredients, instructions, images, and tags.
        Bookmark and organize your favorite recipes for easy access, enabling a personalized digital cookbook experience."
        buttonText="View Recipes!"
        link = "/recipes"
      />

      <FeatureLayer
        title="Meal Planner"
        description="Invite family members to join a shared Family Plan using a unique family code. Collaboratively schedule meals for the week, such as planning dinners or special occasions together."
        buttonText="Plan Meals!"
        link = "/mealplanner"
      />
      <FeatureLayer
        title="Grocery List"
        description="Automatically generate grocery lists based on selected recipes or meal plans, helping you stay organized while shopping."
        buttonText="Create List!"
        link = "/grocerylist"
      />
      
      <FeatureLayer
        title="Nutrition Helper"
        description="Track calories per recipe or meal to support users in meeting their nutritional and health goals. Log fasting windows, receive reminders, and monitor progress for various fasting schedules such as 16:8 or 5:2 protocols."
        buttonText= "Help Your Nutrition!"
        link = "/nutritionhelper"
      />
      <FeatureLayer
        title="Forums"
        description="Engage with the Cooking Mama community by leaving comments on recipes, sharing tips, and joining discussions in dedicated forums."
        buttonText="Discuss!"
        link = "/forums"
      />
      <hr />
      <Footer />
    </>
  );
}