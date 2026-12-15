import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="ec-app-footer" data-app-chrome>
    <div className="ec-app-footer-inner">
      <div className="ec-app-footer-main">
        <div className="ec-app-footer-brand">
          <Link to="/" aria-label="EatCode home">
            Eat<span>Code</span>
          </Link>
          <p>Learn with intent. Improve with practice.</p>
          <p className="ec-app-footer-description">
            A focused space to understand data structures, build problem-solving
            skills, and practise coding one step at a time.
          </p>
        </div>

        <div className="ec-app-footer-column">
          <h2>Explore</h2>
          <nav className="ec-app-footer-links" aria-label="Explore EatCode">
            <Link to="/topics">All topics</Link>
            <Link to="/topics/arrays">DSA practice</Link>
            <Link to="/about">How EatCode works</Link>
          </nav>
        </div>

        <div className="ec-app-footer-column">
          <h2>Your space</h2>
          <nav className="ec-app-footer-links" aria-label="Your account">
            <Link to="/profile">My progress</Link>
            <Link to="/settings">Settings</Link>
            <Link to="/signup">Create account</Link>
          </nav>
        </div>

        <div className="ec-app-footer-column">
          <h2>Get in touch</h2>
          <nav className="ec-app-footer-links" aria-label="Contact and project links">
            <Link to="/about">About us</Link>
            <Link to="/contact">Contact</Link>
            <a href="mailto:avneetsingh.8979@gmail.com">Email EatCode</a>
            <a href="https://github.com/Avneet-singh-rainu/EatCode" target="_blank" rel="noreferrer">
              GitHub repository ↗
            </a>
          </nav>
        </div>
      </div>

      <div className="ec-app-footer-bottom">
        <p>Keep learning. Keep building. Keep solving.</p>
        <p className="ec-app-footer-copyright">
          © {new Date().getFullYear()} EatCode. All rights reserved.
        </p>
      </div>
    </div>
  </footer>
);

export default Footer;
