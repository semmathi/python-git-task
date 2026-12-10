import { useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import api from '../api';
import TransactionTable from '../components/TransactionTable';

export default function Transactions() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { api.get('/banking/transactions').then(r => setItems(r.data.transactions)).catch(() => setError('Unable to load transactions.')); }, []);
  const visible = items.filter(t => (filter === 'ALL' || t.transaction_type === filter) &&
    `${t.description} ${t.reference_no} ${t.transaction_type}`.toLowerCase().includes(search.toLowerCase()));
  function exportCsv() {
    const header = ['Reference','Type','Amount','Balance After','Description','Date'];
    const rows = visible.map(t => [t.reference_no,t.transaction_type,t.amount,t.balance_after,t.description,new Date(t.created_at).toISOString()]);
    const csv = [header,...rows].map(row => row.map(v => `"${String(v ?? '').replaceAll('"','""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], {type:'text/csv'}));
    const a = document.createElement('a'); a.href = url; a.download = 'bank-transactions.csv'; a.click(); URL.revokeObjectURL(url);
  }
  return <div>
    <div className="page-heading"><div><div className="eyebrow">ACCOUNT ACTIVITY</div><h1>Transaction history</h1><p>Review and export your recent account activity.</p></div><button className="btn btn-primary" onClick={exportCsv}><Download size={16}/> Export CSV</button></div>
    {error && <div className="alert alert-danger">{error}</div>}
    <div className="content-card">
      <div className="filters-row"><div className="filter-search"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search transactions…"/></div>
        <select className="form-select filter-select" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="ALL">All transactions</option><option value="DEPOSIT">Deposits</option><option value="WITHDRAWAL">Withdrawals</option><option value="TRANSFER_IN">Transfers received</option><option value="TRANSFER_OUT">Transfers sent</option><option value="BILL_PAYMENT">Bill payments</option>
        </select>
      </div>
      <TransactionTable transactions={visible}/>
      <div className="table-footer">Showing {visible.length} of {items.length} transactions · Most recent first</div>
    </div>
  </div>;
}
