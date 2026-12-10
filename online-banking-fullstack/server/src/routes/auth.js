const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const pool = require('../db');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

function makeAccountNumber() {
  return 'CIIT' + crypto.randomInt(100000000, 999999999);
}

function makeToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
  );
}

router.post('/register', async (req, res) => {
  const fullName = String(req.body.fullName || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (fullName.length < 2 || fullName.length > 120) {
    return res.status(400).json({ message: 'Enter a name between 2 and 120 characters.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email address.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must contain at least 8 characters.' });
  }

  const connection = await pool.getConnection();
  try {
    const [existing] = await connection.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) return res.status(409).json({ message: 'An account with this email already exists.' });

    const passwordHash = await bcrypt.hash(password, 12);
    await connection.beginTransaction();

    const [userResult] = await connection.execute(
      'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
      [fullName, email, passwordHash]
    );

    const openingBalance = Number(process.env.DEMO_OPENING_BALANCE || 10000);
    let accountNumber = makeAccountNumber();
    // Retry a rare account-number collision.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const [accountResult] = await connection.execute(
          'INSERT INTO accounts (user_id, account_number, balance) VALUES (?, ?, ?)',
          [userResult.insertId, accountNumber, openingBalance]
        );
        const [accountRows] = await connection.execute(
          'SELECT id, account_number, account_type, balance, currency FROM accounts WHERE id = ?',
          [accountResult.insertId]
        );
        await connection.commit();
        const user = { id: userResult.insertId, full_name: fullName, email };
        return res.status(201).json({
          message: 'Registration successful.',
          token: makeToken(user),
          user,
          account: accountRows[0]
        });
      } catch (err) {
        if (err.code === 'ER_DUP_ENTRY' && attempt < 2) {
          accountNumber = makeAccountNumber();
          continue;
        }
        throw err;
      }
    }
  } catch (err) {
    await connection.rollback();
    console.error(err);
    return res.status(500).json({ message: 'Could not create account. Please try again.' });
  } finally {
    connection.release();
  }
});

router.post('/login', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  try {
    const [rows] = await pool.execute(
      `SELECT u.id, u.full_name, u.email, u.password_hash,
              a.id AS account_id, a.account_number, a.account_type, a.balance, a.currency
       FROM users u JOIN accounts a ON a.user_id = u.id WHERE u.email = ?`,
      [email]
    );
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    const row = rows[0];
    const user = { id: row.id, full_name: row.full_name, email: row.email };
    return res.json({
      message: 'Login successful.',
      token: makeToken(user),
      user,
      account: {
        id: row.account_id, account_number: row.account_number,
        account_type: row.account_type, balance: row.balance, currency: row.currency
      }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Unable to sign in.' });
  }
});

router.get('/me', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT u.id, u.full_name, u.email, a.id AS account_id, a.account_number,
              a.account_type, a.balance, a.currency
       FROM users u JOIN accounts a ON a.user_id = u.id WHERE u.id = ? AND a.status = 'ACTIVE'`,
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Account not found or inactive.' });
    const r = rows[0];
    res.json({
      user: { id: r.id, full_name: r.full_name, email: r.email },
      account: { id: r.account_id, account_number: r.account_number, account_type: r.account_type, balance: r.balance, currency: r.currency }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Unable to load account.' });
  }
});

module.exports = router;
