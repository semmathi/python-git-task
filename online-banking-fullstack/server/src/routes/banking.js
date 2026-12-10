const express = require('express');
const crypto = require('crypto');
const pool = require('../db');
const authenticateToken = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

function parseAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0 || !/^\d+(\.\d{1,2})?$/.test(String(value))) return null;
  if (amount > 10000000) return null;
  return Math.round(amount * 100) / 100;
}
function reference() {
  return 'TXN' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(3).toString('hex').toUpperCase();
}
async function getOwnAccount(connection, userId, lock = true) {
  const [rows] = await connection.execute(
    `SELECT id, account_number, balance, status FROM accounts WHERE user_id = ? ${lock ? 'FOR UPDATE' : ''}`,
    [userId]
  );
  if (!rows.length || rows[0].status !== 'ACTIVE') throw new Error('Active account not found.');
  return rows[0];
}
async function addTransaction(connection, data) {
  await connection.execute(
    `INSERT INTO transactions
      (reference_no, account_id, related_account_id, transaction_type, amount, balance_after, description)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [reference(), data.accountId, data.relatedAccountId || null, data.type, data.amount, data.balanceAfter, data.description]
  );
}

router.get('/transactions', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT t.id, t.reference_no, t.transaction_type, t.amount, t.balance_after,
              t.description, t.status, t.created_at, a.account_number AS related_account_number
       FROM transactions t
       LEFT JOIN accounts a ON a.id = t.related_account_id
       JOIN accounts own ON own.id = t.account_id
       WHERE own.user_id = ? ORDER BY t.created_at DESC, t.id DESC LIMIT 100`,
      [req.user.id]
    );
    res.json({ transactions: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Unable to load transactions.' });
  }
});

router.get('/beneficiaries', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT u.full_name, a.account_number
       FROM accounts a JOIN users u ON u.id = a.user_id
       WHERE a.user_id <> ? AND a.status = 'ACTIVE' ORDER BY u.full_name LIMIT 100`,
      [req.user.id]
    );
    res.json({ beneficiaries: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Unable to load beneficiaries.' });
  }
});

router.post('/deposit', async (req, res) => {
  const amount = parseAmount(req.body.amount);
  if (!amount) return res.status(400).json({ message: 'Enter a valid amount greater than zero (maximum ₹1 crore).' });
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    const account = await getOwnAccount(c, req.user.id);
    const balance = Number(account.balance) + amount;
    await c.execute('UPDATE accounts SET balance = ? WHERE id = ?', [balance, account.id]);
    await addTransaction(c, { accountId: account.id, type: 'DEPOSIT', amount, balanceAfter: balance, description: 'Cash deposit (demo)' });
    await c.commit();
    res.json({ message: 'Deposit successful.', balance });
  } catch (err) {
    await c.rollback(); console.error(err);
    res.status(400).json({ message: err.message || 'Deposit failed.' });
  } finally { c.release(); }
});

router.post('/withdraw', async (req, res) => {
  const amount = parseAmount(req.body.amount);
  if (!amount) return res.status(400).json({ message: 'Enter a valid amount greater than zero.' });
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    const account = await getOwnAccount(c, req.user.id);
    if (Number(account.balance) < amount) throw new Error('Insufficient balance.');
    const balance = Number(account.balance) - amount;
    await c.execute('UPDATE accounts SET balance = ? WHERE id = ?', [balance, account.id]);
    await addTransaction(c, { accountId: account.id, type: 'WITHDRAWAL', amount, balanceAfter: balance, description: 'Cash withdrawal (demo)' });
    await c.commit();
    res.json({ message: 'Withdrawal successful.', balance });
  } catch (err) {
    await c.rollback(); console.error(err);
    res.status(400).json({ message: err.message || 'Withdrawal failed.' });
  } finally { c.release(); }
});

router.post('/transfer', async (req, res) => {
  const amount = parseAmount(req.body.amount);
  const targetNumber = String(req.body.toAccount || '').trim();
  if (!amount) return res.status(400).json({ message: 'Enter a valid transfer amount.' });
  if (!targetNumber) return res.status(400).json({ message: 'Enter the recipient account number.' });

  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    const own = await getOwnAccount(c, req.user.id, false);
    const [targetRows] = await c.execute(
      `SELECT id, account_number, balance, status FROM accounts WHERE account_number = ?`,
      [targetNumber]
    );
    if (!targetRows.length || targetRows[0].status !== 'ACTIVE') throw new Error('Recipient account was not found or is inactive.');
    const target = targetRows[0];
    if (target.id === own.id) throw new Error('You cannot transfer money to your own account.');

    // Lock both account rows in ascending ID order to reduce deadlock risk.
    const ids = [own.id, target.id].sort((a, b) => a - b);
    const [locked] = await c.query(
      `SELECT id, balance FROM accounts WHERE id IN (?, ?) ORDER BY id FOR UPDATE`, ids
    );
    const balances = new Map(locked.map(r => [Number(r.id), Number(r.balance)]));
    const ownBalance = balances.get(Number(own.id));
    const targetBalance = balances.get(Number(target.id));
    if (ownBalance < amount) throw new Error('Insufficient balance.');
    const senderAfter = ownBalance - amount;
    const recipientAfter = targetBalance + amount;

    await c.execute('UPDATE accounts SET balance = ? WHERE id = ?', [senderAfter, own.id]);
    await c.execute('UPDATE accounts SET balance = ? WHERE id = ?', [recipientAfter, target.id]);
    await addTransaction(c, {
      accountId: own.id, relatedAccountId: target.id, type: 'TRANSFER_OUT',
      amount, balanceAfter: senderAfter, description: `Transfer to ${target.account_number}`
    });
    await addTransaction(c, {
      accountId: target.id, relatedAccountId: own.id, type: 'TRANSFER_IN',
      amount, balanceAfter: recipientAfter, description: `Transfer from ${own.account_number}`
    });
    await c.commit();
    res.json({ message: 'Funds transferred successfully.', balance: senderAfter });
  } catch (err) {
    await c.rollback(); console.error(err);
    res.status(400).json({ message: err.message || 'Transfer failed.' });
  } finally { c.release(); }
});

router.post('/pay-bill', async (req, res) => {
  const amount = parseAmount(req.body.amount);
  const biller = String(req.body.biller || '').trim().slice(0, 100);
  const billReference = String(req.body.billReference || '').trim().slice(0, 100);
  if (!amount) return res.status(400).json({ message: 'Enter a valid bill amount.' });
  if (biller.length < 2 || billReference.length < 2) {
    return res.status(400).json({ message: 'Enter a biller name and bill/reference number.' });
  }
  const c = await pool.getConnection();
  try {
    await c.beginTransaction();
    const account = await getOwnAccount(c, req.user.id);
    if (Number(account.balance) < amount) throw new Error('Insufficient balance.');
    const balance = Number(account.balance) - amount;
    await c.execute('UPDATE accounts SET balance = ? WHERE id = ?', [balance, account.id]);
    await addTransaction(c, {
      accountId: account.id, type: 'BILL_PAYMENT', amount, balanceAfter: balance,
      description: `Bill payment: ${biller} / ${billReference}`
    });
    await c.commit();
    res.json({ message: 'Bill payment recorded successfully (demo).', balance });
  } catch (err) {
    await c.rollback(); console.error(err);
    res.status(400).json({ message: err.message || 'Bill payment failed.' });
  } finally { c.release(); }
});

module.exports = router;
