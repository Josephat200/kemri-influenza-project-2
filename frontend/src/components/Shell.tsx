import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../auth';
import { Footer } from './Footer';

export function Shell({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <p className="eyebrow">KEMRI-CGHR</p>
          <h1>Influenza Program</h1>
        </div>
        <nav className="nav-links">
          <NavLink to="/">Dashboard</NavLink>
          <NavLink to="/screening">Screening</NavLink>
          <NavLink to="/enrolment">Enrolment</NavLink>
          <NavLink to="/delivery">Delivery</NavLink>
          <NavLink to="/closeout">Closeout</NavLink>
        </nav>
        <div className="user-card">
          <span>{user?.initials}</span>
          <div>
            <strong>{user?.username}</strong>
            <p>{user?.role}</p>
          </div>
        </div>
        <button className="ghost" onClick={signOut}>Sign out</button>
      </aside>
      <main className="content">
        <header className="topbar">
          <div>
            <p className="eyebrow">Workflow</p>
            <h2>Screening to closeout in one controlled system</h2>
          </div>
          <Link className="ghost-link" to="/">Home</Link>
        </header>
        <div className="content-body">{children}</div>
        <Footer />
      </main>
    </div>
  );
}