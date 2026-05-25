import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="app-footer">
      <div className="footer-brand">
        <p className="eyebrow">KEMRI-CGHR</p>
        <p className="footer-title">Influenza Data Collection Platform</p>
        <small>© {new Date().getFullYear()} KEMRI. All rights reserved.</small>
      </div>
      <nav className="footer-links" aria-label="Footer navigation">
        <Link to="/">Dashboard</Link>
        <Link to="/screening">Screening</Link>
        <Link to="/enrolment">Enrolment</Link>
        <Link to="/delivery">Delivery</Link>
        <Link to="/closeout">Closeout</Link>
      </nav>
      <div className="footer-meta">
        <span>Version 1.0</span>
        <span>Secure research workflow</span>
      </div>
    </footer>
  );
}