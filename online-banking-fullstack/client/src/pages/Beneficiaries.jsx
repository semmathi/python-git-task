import { useEffect, useState } from 'react';
import { Users, Copy } from 'lucide-react';
import api from '../api';

export default function Beneficiaries() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  useEffect(() => { api.get('/banking/beneficiaries').then(r => setItems(r.data.beneficiaries)).catch(() => setError('Unable to load beneficiaries.')); }, []);
  async function copy(number) {
    try { await navigator.clipboard.writeText(number); setCopied(number); setTimeout(() => setCopied(''), 1600); }
    catch { setError('Clipboard access is unavailable in this browser.'); }
  }
  return <div>
    <div className="page-heading"><div><div className="eyebrow">PAYMENTS DIRECTORY</div><h1>Beneficiaries</h1><p>Registered demo account holders you can transfer money to.</p></div></div>
    {error && <div className="alert alert-danger">{error}</div>}
    <div className="content-card">
      {items.length ? <div className="beneficiary-list">{items.map((b,i) => <div className="beneficiary-row" key={b.account_number}><div className="beneficiary-avatar">{b.full_name.split(' ').map(s=>s[0]).slice(0,2).join('').toUpperCase()}</div><div className="flex-grow-1"><strong>{b.full_name}</strong><small>{b.account_number}</small></div><button className="btn btn-sm btn-light" onClick={() => copy(b.account_number)}><Copy size={15}/> {copied === b.account_number ? 'Copied' : 'Copy account'}</button></div>)}</div> : <div className="empty-state"><Users size={30}/><div>No other registered accounts yet.</div><small>Create a second demo user in another browser session to test transfers.</small></div>}
    </div>
    <div className="security-footnote">Only active accounts registered in this demo application are listed. Always verify the recipient account number before a transfer.</div>
  </div>;
}
