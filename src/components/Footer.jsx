import { Link } from 'react-router-dom';
import Logo from '../assets/logo-face.png';

function Footer() {
  return (
    <footer className="footer">
      <p><img src={Logo} alt="" width="36" height="36" /> &copy; {new Date().getFullYear()} Cooking Mama</p>
      <nav aria-label="Footer">
        <Link to="/privacy">Privacy</Link>
        <a href="mailto:wilo240105@gmail.com">Contact</a>
        <a href="https://github.com/wilsonquilli" target="_blank" rel="noreferrer">GitHub</a>
      </nav>
    </footer>
  );
}

export default Footer;
