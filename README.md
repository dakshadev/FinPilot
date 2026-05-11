# FinPilot

FinPilot is a modern stateless personal finance mini dashboard built with Next.js and React. It helps users quickly add income and expense transactions, inspect category spending, and understand their balance without accounts, databases, or setup friction.

## Problem Statement

Personal budgeting tools often require signups, syncing, and persistent storage before users can explore a workflow. FinPilot solves the lightweight demo use case: a polished finance dashboard that feels complete during the current browser session while intentionally resetting on refresh.

## Features

- Add income and expense transactions with title, amount, type, category, and date
- Validate title, positive amount, and category with friendly messages
- Delete transactions from the temporary session list
- Filter transactions by All, Income, or Expense
- View summary cards for balance, income, expenses, and transaction count
- Explore expenses by category with a Recharts donut chart
- Review a small monthly income, expense, and net-flow summary
- Load sample demo data on demand
- Clear all session data
- Helpful empty states
- Responsive finance SaaS-style UI with Tailwind CSS
- Optional dark mode toggle, also stateless

## Tech Stack

- Next.js
- React
- Tailwind CSS
- Recharts
- lucide-react

## Stateless Behavior

FinPilot stores user-created data only in React state with `useState`. It does not use a database, API persistence, `localStorage`, `sessionStorage`, cookies, IndexedDB, or any other browser storage. When the page refreshes, all manually added transactions and demo data disappear by design.

## Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deploy on Vercel

1. Push this project to a Git repository.
2. Import the repository in Vercel.
3. Keep the default Next.js settings.
4. Deploy.

No environment variables, database, authentication, or external API keys are required.
