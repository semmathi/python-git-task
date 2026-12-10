import { useEffect, useState } from 'react';
import { Wallet, ArrowDownToLine, ArrowUpFromLine, Send, Receipt, RefreshCw, ShieldCheck } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import TransactionTable, { money } from '../components/TransactionTable';

function ActionModal({ type, onClose, onSuccess }) {
  const [form, setForm] = useState({ amount: '', toAccount: '', biller: '', billReference: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const config = {
    deposit: { title: 'Deposit funds', endpoint: '/banking/deposit', icon: <ArrowDownToLine/>, button: 'Deposit' },
    withdraw: { title: 'Withdraw funds', endpoint: '/banking/withdraw', icon: <ArrowUpFromLine/>, button: 'Withdraw' },
    transfer: { title: 'Transfer money', endpoint: '/banking/transfer', icon: <Send/>, button: 'Transfer now' },
    bill: { title: 'Pay a bill', endpoint: '/banking/pay-bill', icon: <Receipt/>, button: 'Pay bill' }
  }[type];
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const { data } = await api.post(config.endpoint, form);
      onSuccess(data.message); onClose();
    } catch (err) { setError(err.response?.data?.message || 'Transaction failed.'); }
    finally { setBusy(false); }
  }
  return <div className="modal-backdrop-custom" role="presentation" onMouseDown={onClose}>
    <div className="bank-modal" role="dialog" aria-modal="true" onMouseDown={e => e.stopPropagation()}>
      <div className="d-flex justify-content-between align-items-center mb-3"><div className="d-flex align-items-center gap-2"><span className="action-icon">{config.icon}</span><h5 className="mb-0">{config.title}</h5></div><button className="btn-close" onClick={onClose}/></div>
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <form onSubmit={submit}>
        {type === 'transfer' && <div className="mb-3"><label className="form-label">Recipient account number</label><input className="form-control" value={form.toAccount} onChange={e => setForm({...form, toAccount:e.target.value})} required placeholder="Enter recipient account number"/></div>}
        {type === 'bill' && <>
          <div className="mb-3"><label className="form-label">Biller / service provider</label><input className="form-control" value={form.biller} onChange={e => setForm({...form, biller:e.target.value})} required placeholder="e.g. Electricity board"/></div>
          <div className="mb-3"><label className="form-label">Bill / reference number</label><input className="form-control" value={form.billReference} onChange={e => setForm({...form, billReference:e.target.value})} required placeholder="Enter reference number"/></div>
        </>}
        <div className="mb-4"><label className="form-label">Amount (INR)</label><div className="input-group"><span className="input-group-text">₹</span><input className="form-control" type="number" min="0.01" max="10000000" step="0.01" value={form.amount} onChange={e => setForm({...form, amount:e.target.value})} required placeholder="0.00"/></div></div>
        <div className="small text-muted mb-3">This is a simulated transaction in the demo database. It does not move real money.</div>
        <div className="d-flex gap-2"><button type="button" className="btn btn-light flex-fill" onClick={onClose}>Cancel</button><button className="btn btn-primary flex-fill" disabled={busy}>{busy ? 'Processing…' : config.button}</button></div>
      </form>
    </div>
  </div>;
}

export default function Dashboard() {
  const { session, setSession } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [action, setAction] = useState(null);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const account = session?.account;

  async function load() {
    setLoading(true);
    try {
      const [me, tx] = await Promise.all([api.get('/auth/me'), api.get('/banking/transactions')]);
      setSession(prev => ({ ...prev, ...me.data }));
      setTransactions(tx.data.transactions);
    } catch { setNotice('Could not refresh account details.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  return <div>
    <div className="page-heading"><div><div className="eyebrow">ACCOUNT OVERVIEW</div><h1>Your finances, at a glance.</h1><p>Here is what is happening with your account today.</p></div><button className="btn btn-light refresh-btn" onClick={load}><RefreshCw size={16}/> Refresh</button></div>
    {notice && <div className="alert alert-success alert-dismissible">{notice}<button className="btn-close" onClick={() => setNotice('')}/></div>}
    <div className="balance-card">
      <div className="balance-card-top"><div><div className="balance-label">AVAILABLE BALANCE</div><div className="balance-value">{money(account?.balance)}</div></div><div className="balance-symbol"><Wallet size={27}/></div></div>
      <div className="balance-card-bottom"><div><small>ACCOUNT NUMBER</small><strong>{account?.account_number || '—'}</strong></div><div><small>ACCOUNT TYPE</small><strong>{account?.account_type || 'SAVINGS'} ACCOUNT</strong></div><div className="active-status"><span/> ACTIVE</div></div>
    </div>
    <div className="section-title-row"><div><div className="eyebrow">QUICK SERVICES</div><h3>What would you like to do?</h3></div></div>
    <div className="row g-3 action-grid">
      {[
        ['deposit','Deposit money','Add funds to your demo account',<ArrowDownToLine/>,'mint'],
        ['withdraw','Withdraw money','Withdraw from your balance',<ArrowUpFromLine/>,'peach'],
        ['transfer','Transfer funds','Send money to another account',<Send/>,'blue'],
        ['bill','Pay a bill','Record a bill payment',<Receipt/>,'violet']
      ].map(([key,title,desc,icon,color]) => <div className="col-12 col-sm-6 col-xl-3" key={key}><button className="service-card w-100 text-start" onClick={() => setAction(key)}><span className={`service-icon ${color}`}>{icon}</span><strong>{title}</strong><small>{desc}</small><span className="service-arrow">↗</span></button></div>)}
    </div>
    <div className="content-card mt-4">
      <div className="content-card-header"><div><div className="eyebrow">RECENT ACTIVITY</div><h3>Latest transactions</h3></div><a href="/transactions" className="view-all">View all transactions →</a></div>
      {loading ? <div className="empty-state">Loading transactions…</div> : <TransactionTable transactions={transactions.slice(0,5)}/>}
    </div>
    <div className="security-footnote"><ShieldCheck size={17}/> Transactions are recorded in your local demo database. Never enter real banking credentials.</div>
    {action && <ActionModal type={action} onClose={() => setAction(null)} onSuccess={message => { setNotice(message); load(); }}/>}
  </div>;
}
