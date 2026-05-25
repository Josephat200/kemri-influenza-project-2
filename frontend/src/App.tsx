import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import { Shell } from './components/Shell';
import DashboardPage from './pages/Dashboard';
import ScreeningPage from './pages/Screening';
import EnrolmentPage from './pages/Enrolment';
import DeliveryPage from './pages/Delivery';
import CloseoutPage from './pages/Closeout';

function LoginScreen() {
  const { signIn } = useAuth();
  const [username, setUsername] = React.useState('admin');
  const [password, setPassword] = React.useState('admin123');
  const [message, setMessage] = React.useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage('');
    try {
      await signIn(username, password);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Sign in failed.');
    }
  }

  return (
    <div className="login-screen">
      <div className="login-panel">
        <p className="eyebrow">Protected access</p>
        <h1>KEMRI Influenza Program</h1>
        <p>Data collection workflow for screening, enrolment, delivery, and closeout.</p>
        <form className="form-grid" onSubmit={submit}>
          <label>Username<input value={username} onChange={(event) => setUsername(event.target.value)} /></label>
          <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          <button type="submit">Sign in</button>
        </form>
        {message && <p className="message">{message}</p>}
      </div>
    </div>
  );
}

function ProtectedApp() {
  const { user } = useAuth();
  if (!user) return <LoginScreen />;

  return (
    <Shell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/screening" element={<ScreeningPage />} />
        <Route path="/enrolment" element={<EnrolmentPage />} />
        <Route path="/delivery" element={<DeliveryPage />} />
        <Route path="/closeout" element={<CloseoutPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ProtectedApp />
    </AuthProvider>
  );
}
