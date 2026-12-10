import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Landmark, ShieldCheck } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { saveSession } = useAuth();
  const navigate = useNavigate();

  function update(e) { setForm({ ...form, [e.target.name]: e.target.value }); }
  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const { data } = await api.post(endpoint, form);
      saveSession(data); navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to complete request. Check the server connection.');
    } finally { setBusy(false); }
  }

  return <div className="auth-page">
    <section className="auth-panel">
      <div className="auth-brand"><span className="brand-icon"><Landmark size={24}/></span> CIIT BANK</div>
      <div className="auth-copy"><div className="eyebrow">SIMPLE · SECURE · SMART</div><h1>Banking made<br/><em>straightforward.</em></h1><p>Manage your demo account, move funds, and keep track of every transaction in one place.</p></div>
      <div className="auth-assurance"><ShieldCheck size={18}/> Secure learning environment · Demo only</div>
    </section>
    <section className="auth-form-wrap">
      <form className="auth-form" onSubmit={submit}>
        <div className="eyebrow text-primary">{isRegister ? 'GET STARTED' : 'WELCOME BACK'}</div>
        <h2>{isRegister ? 'Create your account' : 'Sign in to your account'}</h2>
        <p className="text-muted mb-4">{isRegister ? 'Set up your demo savings account in a few steps.' : 'Enter your credentials to access your dashboard.'}</p>
        {error && <div className="alert alert-danger py-2">{error}</div>}
        {isRegister && <div className="mb-3"><label className="form-label">Full name</label><input className="form-control" name="fullName" value={form.fullName} onChange={update} required minLength="2" autoComplete="name"/></div>}
        <div className="mb-3"><label className="form-label">Email address</label><input className="form-control" type="email" name="email" value={form.email} onChange={update} required autoComplete="email"/></div>
        <div className="mb-4"><label className="form-label">Password</label><input className="form-control" type="password" name="password" value={form.password} onChange={update} required minLength="8" autoComplete={isRegister ? 'new-password' : 'current-password'}/>{isRegister && <small className="text-muted">Use at least 8 characters.</small>}</div>
        <button className="btn btn-primary w-100 py-2" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create demo account' : 'Sign in'}</button>
        <div className="text-center mt-4 small">{isRegister ? 'Already registered?' : "Don't have an account?"} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create account'}</Link></div>
        <div className="auth-demo-note mt-4">Demo account creation starts with a ₹10,000 sample balance. No actual funds are involved.</div>
      </form>
    </section>
  </div>;
}
