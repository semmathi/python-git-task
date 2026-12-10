# Online Banking System — React + Vite + Bootstrap + Node.js + MySQL

A runnable educational full-stack banking application. It includes registration/login, account dashboard, deposits, withdrawals, transfers, bill payments, transaction history, and a beneficiary list.

> **Important:** This is a classroom/demo project, not production banking software. It uses a simple single-currency INR wallet/account model. Do not connect it to real money or use real customer data. Production banking requires extensive security, compliance, audit, fraud controls, operational controls, and independent security review.

## 1. Technology stack

- Frontend: React, Vite, React Router, Bootstrap 5, Axios
- Backend: Node.js, Express
- Database: MySQL 8+
- Authentication: bcrypt password hashing + JWT
- Database access: mysql2/promise
- Transaction safety: MySQL database transactions and row locking (`SELECT ... FOR UPDATE`)

## 2. Prerequisites

Install:
- Node.js 18.18+ (Node 20 LTS recommended)
- MySQL Server 8+
- npm

## 3. Create the database

Open MySQL Workbench or the MySQL command line and run:

```sql
SOURCE /full/path/to/online-banking-fullstack/database/schema.sql;
```

Alternatively, copy and execute `database/schema.sql` in MySQL Workbench.

The schema creates database `online_banking` and the required tables.

## 4. Configure and start the backend

Open a terminal:

```bash
cd server
copy .env.example .env
```

On macOS/Linux use `cp .env.example .env`.

Edit `server/.env` and enter your MySQL username/password. Set a long random JWT secret.

Install and start:

```bash
npm install
npm run dev
```

Backend runs at `http://localhost:5000`.
Health check: `http://localhost:5000/api/health`

## 5. Start the React frontend

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

Open the Vite URL shown in the terminal, normally `http://localhost:5173`.

## 6. First use

1. Choose **Create account**.
2. Register with your name, email, and password (minimum 8 characters).
3. The system creates an INR account with an opening balance of ₹10,000 for demonstration.
4. Sign in and use the dashboard.

No pre-created login is required.

## 7. Features

| Feature | Description |
|---|---|
| Registration | Creates a user and demo bank account |
| Login | JWT-based authentication |
| Dashboard | Displays account number, account type, and available balance |
| Deposit | Adds funds to the demo account |
| Withdrawal | Debits funds after balance validation |
| Fund transfer | Transfers to another registered account number |
| Bill payment | Pays a biller/reference and debits the account |
| Beneficiaries | Lists registered account holders for transfer reference |
| Transaction history | Lists deposits, withdrawals, transfers, and bill payments |
| Validation | Positive amount, sufficient balance, valid recipient |
| Atomic transactions | Debit/credit and transaction records commit or roll back together |

## 8. Project structure

```text
online-banking-fullstack/
├── database/
│   └── schema.sql
├── server/
│   ├── src/
│   │   ├── middleware/auth.js
│   │   ├── routes/auth.js
│   │   ├── routes/banking.js
│   │   ├── db.js
│   │   └── index.js
│   ├── .env.example
│   └── package.json
└── client/
    ├── src/
    │   ├── components/
    │   ├── context/
    │   ├── pages/
    │   ├── api.js
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── styles.css
    ├── index.html
    ├── vite.config.js
    └── package.json
```

## 9. API endpoints

All protected endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user and account |
| GET | `/api/banking/transactions` | Transaction history |
| GET | `/api/banking/beneficiaries` | Registered account holders |
| POST | `/api/banking/deposit` | Deposit |
| POST | `/api/banking/withdraw` | Withdraw |
| POST | `/api/banking/transfer` | Transfer funds |
| POST | `/api/banking/pay-bill` | Pay a bill |

## 10. Notes for students

- The `users` table stores hashed passwords, never plain-text passwords.
- The `accounts` table stores the account balance as `DECIMAL(14,2)`.
- Every financial operation writes a row to `transactions`.
- Transfer operations update both accounts and insert related transaction records inside one database transaction.
- `SELECT ... FOR UPDATE` locks account rows while a financial operation is processed, helping prevent concurrent balance updates.
- The demo uses INR and does not integrate with a payment gateway, UPI, cards, core banking, or actual bank networks.
