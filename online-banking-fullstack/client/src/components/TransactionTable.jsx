import { ArrowDownLeft, ArrowUpRight, Repeat, ReceiptText } from 'lucide-react';

const icons = {
  DEPOSIT: <ArrowDownLeft size={17}/>,
  TRANSFER_IN: <ArrowDownLeft size={17}/>,
  WITHDRAWAL: <ArrowUpRight size={17}/>,
  TRANSFER_OUT: <Repeat size={17}/>,
  BILL_PAYMENT: <ReceiptText size={17}/>
};
const labels = {
  DEPOSIT: 'Deposit', WITHDRAWAL: 'Withdrawal', TRANSFER_IN: 'Transfer received',
  TRANSFER_OUT: 'Transfer sent', BILL_PAYMENT: 'Bill payment'
};
export function money(value) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(value || 0));
}
export default function TransactionTable({ transactions = [] }) {
  if (!transactions.length) return <div className="empty-state">No transactions yet. Your banking activity will appear here.</div>;
  return (
    <div className="table-responsive">
      <table className="table transaction-table align-middle mb-0">
        <thead><tr><th>TRANSACTION</th><th>REFERENCE</th><th>DATE</th><th className="text-end">AMOUNT</th><th className="text-end">BALANCE</th></tr></thead>
        <tbody>{transactions.map((t) => {
          const incoming = ['DEPOSIT', 'TRANSFER_IN'].includes(t.transaction_type);
          return <tr key={t.id}>
            <td><div className="d-flex align-items-center gap-2"><span className={`txn-icon ${incoming ? 'incoming' : 'outgoing'}`}>{icons[t.transaction_type]}</span><div><div className="fw-semibold">{labels[t.transaction_type]}</div><small className="text-muted">{t.description}</small></div></div></td>
            <td><code>{t.reference_no}</code></td>
            <td className="text-muted">{new Date(t.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td>
            <td className={`text-end fw-semibold ${incoming ? 'text-success' : 'text-dark'}`}>{incoming ? '+' : '−'}{money(t.amount)}</td>
            <td className="text-end">{money(t.balance_after)}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  );
}
