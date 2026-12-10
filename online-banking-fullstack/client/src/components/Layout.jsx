import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Landmark, LayoutDashboard, ArrowLeftRight, History, Users, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const account = session?.account;
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-icon"><Landmark size={22}/></span><span>CIIT<span className="brand-light"> BANK</span></span></div>
        <div className="sidebar-label">BANKING</div>
        <nav className="nav flex-column">
          <NavLink to="/" end className="side-link"><LayoutDashboard size={18}/> Overview</NavLink>
          <NavLink to="/transactions" className="side-link"><History size={18}/> Transactions</NavLink>
          <NavLink to="/beneficiaries" className="side-link"><Users size={18}/> Beneficiaries</NavLink>
        </nav>
        <div className="sidebar-bottom">
          <div className="demo-note">DEMO ENVIRONMENT<br/><small>No real money is moved.</small></div>
          <button className="side-link logout-btn" onClick={() => { logout(); navigate('/login'); }}><LogOut size={18}/> Sign out</button>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div><div className="topbar-kicker">ONLINE BANKING</div><strong>Welcome, {session?.user?.full_name || 'Customer'}</strong></div>
          <div className="account-chip"><span className="online-dot"/> {account?.account_number || 'Your account'}</div>
        </header>
        <div className="page-content"><Outlet/></div>
        <footer className="footer">CIIT Online Banking · Educational demonstration project · INR</footer>
      </main>
    </div>
  );
}
