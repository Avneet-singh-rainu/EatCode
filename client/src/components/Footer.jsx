import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="ec-app-footer" data-app-chrome>
    <div className="ec-app-footer-inner">
      <div className="ec-app-footer-brand">
        <Link to="/" aria-label="EatCode home">
          Eat<span>Code</span>
        </Link>
        <p>Learn with intent. Improve with practice.</p>
      </div>

      <nav className="ec-app-footer-links" aria-label="Footer navigation">
        <Link to="/topics">Explore</Link>
        <Link to="/about">About</Link>
        <Link to="/contact">Contact</Link>
      </nav>

      <p className="ec-app-footer-copyright">
        © {new Date().getFullYear()} EatCode
      </p>
    </div>
  </footer>
);

export default Footer;
