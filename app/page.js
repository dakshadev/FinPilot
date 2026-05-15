"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AreaChart,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  BriefcaseBusiness,
  CalendarDays,
  CircleDollarSign,
  ClipboardList,
  LogOut,
  Moon,
  PieChart as PieChartIcon,
  Plus,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  WalletCards,
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import clsx from "clsx";
import { supabase } from "../lib/supabaseClient";

const categories = [
  "Food",
  "Travel",
  "Shopping",
  "Bills",
  "Salary",
  "Freelance",
  "Entertainment",
  "Health",
  "Other",
];

const demoTransactions = [
  {
    title: "Monthly salary",
    amount: 92000,
    type: "income",
    category: "Salary",
    transaction_date: "2026-05-01",
    notes: "May payroll credit",
  },
  {
    title: "Freelance payment",
    amount: 18500,
    type: "income",
    category: "Freelance",
    transaction_date: "2026-05-03",
    notes: "Landing page project",
  },
  {
    title: "Dinner with friends",
    amount: 1450,
    type: "expense",
    category: "Food",
    transaction_date: "2026-05-05",
    notes: "Weekend meal",
  },
  {
    title: "Metro card recharge",
    amount: 800,
    type: "expense",
    category: "Travel",
    transaction_date: "2026-05-06",
    notes: "Commute balance",
  },
  {
    title: "Office shirts",
    amount: 3299,
    type: "expense",
    category: "Shopping",
    transaction_date: "2026-05-08",
    notes: "Work wardrobe",
  },
  {
    title: "Electricity bill",
    amount: 2150,
    type: "expense",
    category: "Bills",
    transaction_date: "2026-05-10",
    notes: "Monthly utility",
  },
  {
    title: "Movie night",
    amount: 1250,
    type: "expense",
    category: "Entertainment",
    transaction_date: "2026-05-11",
    notes: "Tickets and snacks",
  },
  {
    title: "Pharmacy",
    amount: 640,
    type: "expense",
    category: "Health",
    transaction_date: "2026-05-12",
    notes: "Medicines",
  },
];

const chartColors = [
  "#0f766e",
  "#2563eb",
  "#7c3aed",
  "#d97706",
  "#be123c",
  "#0891b2",
  "#65a30d",
  "#9333ea",
  "#475569",
];

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const emptyForm = {
  title: "",
  amount: "",
  type: "expense",
  category: "",
  transaction_date: new Date().toISOString().slice(0, 10),
  notes: "",
};

function normalizeTransaction(row) {
  return {
    ...row,
    amount: Number(row.amount),
    transaction_date: row.transaction_date,
    notes: row.notes || "",
  };
}

function friendlyError(error, fallback) {
  if (!error) return fallback;
  return error.message || fallback;
}

export default function Home() {
  const [session, setSession] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [clearing, setClearing] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);

  const user = session?.user || null;
  const userId = user?.id;
  const userName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email || "FinPilot user";
  const avatarUrl = user?.user_metadata?.avatar_url || user?.user_metadata?.picture || "";

  const fetchTransactions = useCallback(async () => {
    setTransactionsLoading(true);
    setErrorMessage("");

    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      setErrorMessage(friendlyError(error, "We could not load your transactions."));
    } else {
      setTransactions((data || []).map(normalizeTransaction));
    }

    setTransactionsLoading(false);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadSession() {
      const sessionResult = await Promise.race([
        supabase.auth.getSession(),
        new Promise((resolve) => {
          setTimeout(
            () =>
              resolve({
                data: { session: null },
                error: null,
              }),
            8000
          );
        }),
      ]);
      const { data, error } = sessionResult;
      if (!mounted) return;

      if (error) {
        setErrorMessage(friendlyError(error, "We could not load your session."));
      }

      setSession(data.session);
      setSessionLoading(false);
    }

    loadSession();

    const authError = new URLSearchParams(window.location.search).get("auth_error");
    if (authError) {
      setErrorMessage(authError);
      window.history.replaceState({}, "", window.location.pathname);
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setSessionLoading(false);
      if (!nextSession) {
        setTransactions([]);
        setFilter("all");
        setSuccess("");
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (userId) {
      fetchTransactions();
    }
  }, [userId, fetchTransactions]);

  const totals = useMemo(() => {
    const income = transactions
      .filter((transaction) => transaction.type === "income")
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const expenses = transactions
      .filter((transaction) => transaction.type === "expense")
      .reduce((sum, transaction) => sum + transaction.amount, 0);

    return {
      income,
      expenses,
      balance: income - expenses,
      count: transactions.length,
    };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    if (filter === "all") return transactions;
    return transactions.filter((transaction) => transaction.type === filter);
  }, [filter, transactions]);

  const expensesByCategory = useMemo(() => {
    const grouped = transactions
      .filter((transaction) => transaction.type === "expense")
      .reduce((acc, transaction) => {
        acc[transaction.category] = (acc[transaction.category] || 0) + transaction.amount;
        return acc;
      }, {});

    return Object.entries(grouped).map(([name, value]) => ({ name, value }));
  }, [transactions]);

  const monthlySummary = useMemo(() => {
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();
    const thisMonth = transactions.filter((transaction) => {
      const date = new Date(`${transaction.transaction_date}T00:00:00`);
      return date.getMonth() === month && date.getFullYear() === year;
    });
    const monthlyIncome = thisMonth
      .filter((transaction) => transaction.type === "income")
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const monthlyExpenses = thisMonth
      .filter((transaction) => transaction.type === "expense")
      .reduce((sum, transaction) => sum + transaction.amount, 0);

    return {
      label: now.toLocaleString("en-IN", { month: "long", year: "numeric" }),
      income: monthlyIncome,
      expenses: monthlyExpenses,
      net: monthlyIncome - monthlyExpenses,
    };
  }, [transactions]);

  async function signInWithGoogle() {
    setErrorMessage("");
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${siteUrl}/auth/callback`,
      },
    });

    if (error) {
      setErrorMessage(friendlyError(error, "Google sign-in could not start."));
    }
  }

  async function signOut() {
    setErrorMessage("");
    const { error } = await supabase.auth.signOut();

    if (error) {
      setErrorMessage(friendlyError(error, "We could not sign you out."));
    }
  }

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setSuccess("");
    setErrorMessage("");
  }

  function validateForm() {
    const nextErrors = {};
    const amount = Number(form.amount);

    if (!form.title.trim()) nextErrors.title = "Add a short title for this transaction.";
    if (!form.amount || Number.isNaN(amount) || amount <= 0) {
      nextErrors.amount = "Enter an amount greater than 0.";
    }
    if (!form.type) nextErrors.type = "Choose income or expense.";
    if (!form.category) nextErrors.category = "Choose a category.";
    if (!form.transaction_date) nextErrors.transaction_date = "Choose a transaction date.";

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function addTransaction(event) {
    event.preventDefault();
    if (!validateForm() || !user) return;

    setSaving(true);
    setSuccess("");
    setErrorMessage("");

    const payload = {
      user_id: user.id,
      title: form.title.trim(),
      amount: Number(form.amount),
      type: form.type,
      category: form.category,
      transaction_date: form.transaction_date,
      notes: form.notes.trim() || null,
    };

    const { data, error } = await supabase.from("transactions").insert(payload).select("*").single();

    if (error) {
      setErrorMessage(friendlyError(error, "We could not save this transaction."));
    } else {
      setTransactions((current) => [normalizeTransaction(data), ...current]);
      setForm({ ...emptyForm, type: form.type });
      setSuccess("Transaction saved to your Supabase account.");
    }

    setSaving(false);
  }

  async function deleteTransaction(id) {
    setDeletingId(id);
    setSuccess("");
    setErrorMessage("");

    const { error } = await supabase.from("transactions").delete().eq("id", id);

    if (error) {
      setErrorMessage(friendlyError(error, "We could not delete this transaction."));
    } else {
      setTransactions((current) => current.filter((transaction) => transaction.id !== id));
      setSuccess("Transaction deleted.");
    }

    setDeletingId("");
  }

  async function loadDemoData() {
    if (!user) return;

    setLoadingDemo(true);
    setSuccess("");
    setErrorMessage("");

    const payload = demoTransactions.map((transaction) => ({
      ...transaction,
      user_id: user.id,
    }));
    const { error } = await supabase.from("transactions").insert(payload);

    if (error) {
      setErrorMessage(friendlyError(error, "We could not load demo transactions."));
    } else {
      setSuccess("Demo transactions saved to your Supabase account.");
      await fetchTransactions();
    }

    setLoadingDemo(false);
  }

  async function clearAll() {
    if (!user) return;
    const confirmed = window.confirm("Clear all transactions in your FinPilot account?");
    if (!confirmed) return;

    setClearing(true);
    setSuccess("");
    setErrorMessage("");

    const { error } = await supabase.from("transactions").delete().eq("user_id", user.id);

    if (error) {
      setErrorMessage(friendlyError(error, "We could not clear your transactions."));
    } else {
      setTransactions([]);
      setSuccess("All transactions cleared.");
    }

    setClearing(false);
  }

  const shellClass = darkMode ? "dark" : "";

  if (sessionLoading) {
    return (
      <main className={shellClass}>
        <LoadingScreen label="Loading session" darkMode={darkMode} onToggleDark={() => setDarkMode((current) => !current)} />
      </main>
    );
  }

  if (!user) {
    return (
      <main className={shellClass}>
        <AuthScreen
          darkMode={darkMode}
          errorMessage={errorMessage}
          onSignIn={signInWithGoogle}
          onToggleDark={() => setDarkMode((current) => !current)}
        />
      </main>
    );
  }

  return (
    <main className={shellClass}>
      <div className="min-h-screen bg-[#f4f1ec] text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-5 sm:px-6 lg:px-8">
          <header className="overflow-hidden rounded-[2rem] border border-white/70 bg-white/80 p-5 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/85 sm:p-7">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-lg shadow-slate-900/15 dark:bg-white dark:text-slate-950">
                    <WalletCards size={25} />
                  </div>
                  <div>
                    <h1 className="text-3xl font-semibold tracking-normal sm:text-4xl">FinPilot</h1>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Track your money without the complexity.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 font-medium text-emerald-700 ring-1 ring-emerald-100 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-900">
                    <ShieldCheck size={15} /> Supabase synced
                  </span>
                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
                    Transactions are stored in your account.
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <UserBadge avatarUrl={avatarUrl} name={userName} email={user.email} />
                <button
                  type="button"
                  onClick={() => setDarkMode((current) => !current)}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  aria-label="Toggle dark mode"
                >
                  {darkMode ? <Sun size={17} /> : <Moon size={17} />}
                  {darkMode ? "Light" : "Dark"}
                </button>
                <button
                  type="button"
                  onClick={loadDemoData}
                  disabled={loadingDemo || transactionsLoading}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:-translate-y-0.5 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
                >
                  <Sparkles size={17} /> {loadingDemo ? "Loading..." : "Load Demo Data"}
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  disabled={clearing || !transactions.length}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 text-sm font-semibold text-rose-700 transition hover:-translate-y-0.5 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-200"
                >
                  <Trash2 size={17} /> {clearing ? "Clearing..." : "Clear All"}
                </button>
                <button
                  type="button"
                  onClick={signOut}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <LogOut size={17} /> Sign Out
                </button>
              </div>
            </div>
          </header>

          <StatusMessages success={success} errorMessage={errorMessage} />

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard title="Total Balance" value={currency.format(totals.balance)} icon={CircleDollarSign} tone="slate" />
            <SummaryCard title="Total Income" value={currency.format(totals.income)} icon={ArrowUpRight} tone="green" />
            <SummaryCard title="Total Expenses" value={currency.format(totals.expenses)} icon={ArrowDownRight} tone="rose" />
            <SummaryCard title="Transactions" value={totals.count.toString()} icon={ClipboardList} tone="blue" />
          </section>

          <section className="grid gap-6 lg:grid-cols-[minmax(320px,420px)_1fr]">
            <TransactionForm
              form={form}
              errors={errors}
              saving={saving}
              onSubmit={addTransaction}
              onChange={updateForm}
            />
            <AnalyticsCard data={expensesByCategory} monthlySummary={monthlySummary} />
          </section>

          <TransactionsTable
            transactions={filteredTransactions}
            allCount={transactions.length}
            activeFilter={filter}
            loading={transactionsLoading}
            deletingId={deletingId}
            onFilterChange={setFilter}
            onDelete={deleteTransaction}
          />
        </div>
      </div>
    </main>
  );
}

function AuthScreen({ darkMode, errorMessage, onSignIn, onToggleDark }) {
  return (
    <div className="min-h-screen bg-[#f4f1ec] px-4 py-6 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-5xl flex-col">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onToggleDark}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/70 bg-white/80 px-4 text-sm font-medium text-slate-700 shadow-sm transition hover:-translate-y-0.5 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
          >
            {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            {darkMode ? "Light" : "Dark"}
          </button>
        </div>

        <section className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-md rounded-[2rem] border border-white/80 bg-white/85 p-7 text-center shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 sm:p-9">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-lg shadow-slate-900/15 dark:bg-white dark:text-slate-950">
              <WalletCards size={28} />
            </div>
            <h1 className="mt-5 text-4xl font-semibold tracking-normal text-slate-950 dark:text-white">FinPilot</h1>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
              Track your money without the complexity.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="mt-8 inline-flex h-12 w-full items-center justify-center gap-3 rounded-2xl bg-slate-950 px-4 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:-translate-y-0.5 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-bold text-slate-950 dark:bg-slate-950 dark:text-white">
                G
              </span>
              Continue with Google
            </button>
            {errorMessage ? (
              <p className="mt-5 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-100 dark:bg-rose-950 dark:text-rose-200 dark:ring-rose-900">
                {errorMessage}
              </p>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}

function LoadingScreen({ label, darkMode, onToggleDark }) {
  return (
    <div className="min-h-screen bg-[#f4f1ec] px-4 py-6 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-5xl flex-col">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onToggleDark}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/70 bg-white/80 px-4 text-sm font-medium text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
          >
            {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            {darkMode ? "Light" : "Dark"}
          </button>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="rounded-[2rem] border border-white/80 bg-white/85 px-7 py-6 text-center shadow-soft dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-teal-700 dark:border-slate-800 dark:border-t-teal-300" />
            <p className="mt-4 text-sm font-semibold text-slate-600 dark:text-slate-300">{label}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusMessages({ success, errorMessage }) {
  if (!success && !errorMessage) return null;

  return (
    <div className="grid gap-3">
      {success ? (
        <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 ring-1 ring-emerald-100 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-900">
          {success}
        </p>
      ) : null}
      {errorMessage ? (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-100 dark:bg-rose-950 dark:text-rose-200 dark:ring-rose-900">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}

function UserBadge({ avatarUrl, name, email }) {
  return (
    <div className="flex h-11 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" referrerPolicy="no-referrer" />
      ) : (
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-950 text-xs font-semibold text-white dark:bg-white dark:text-slate-950">
          {name.slice(0, 1).toUpperCase()}
        </div>
      )}
      <div className="min-w-0">
        <p className="max-w-[160px] truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{name}</p>
        <p className="max-w-[160px] truncate text-xs text-slate-500 dark:text-slate-400">{email}</p>
      </div>
    </div>
  );
}

function SummaryCard({ title, value, icon: Icon, tone }) {
  const toneClass = {
    slate: "bg-slate-950 text-white dark:bg-slate-100 dark:text-slate-950",
    green: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200",
    rose: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-200",
    blue: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-200",
  };

  return (
    <article className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-soft transition hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-3 text-2xl font-semibold tracking-normal text-slate-950 dark:text-white">{value}</p>
        </div>
        <div className={clsx("flex h-11 w-11 items-center justify-center rounded-2xl", toneClass[tone])}>
          <Icon size={21} />
        </div>
      </div>
    </article>
  );
}

function TransactionForm({ form, errors, saving, onSubmit, onChange }) {
  return (
    <section className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-950 dark:text-white">Add Transaction</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Capture an income or expense in under a minute.
          </p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-200">
          <Plus size={22} />
        </div>
      </div>

      <form className="space-y-4" onSubmit={onSubmit}>
        <Field label="Title" error={errors.title}>
          <input
            value={form.title}
            onChange={(event) => onChange("title", event.target.value)}
            placeholder="Coffee with client"
            className="input"
          />
        </Field>

        <Field label="Amount" error={errors.amount}>
          <input
            value={form.amount}
            onChange={(event) => onChange("amount", event.target.value)}
            inputMode="decimal"
            placeholder="1200"
            className="input"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type" error={errors.type}>
            <select value={form.type} onChange={(event) => onChange("type", event.target.value)} className="input">
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </Field>
          <Field label="Date" error={errors.transaction_date}>
            <input
              value={form.transaction_date}
              onChange={(event) => onChange("transaction_date", event.target.value)}
              type="date"
              className="input"
            />
          </Field>
        </div>

        <Field label="Category" error={errors.category}>
          <select value={form.category} onChange={(event) => onChange("category", event.target.value)} className="input">
            <option value="">Select a category</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Note">
          <textarea
            value={form.notes}
            onChange={(event) => onChange("notes", event.target.value)}
            placeholder="Optional context"
            rows={3}
            className="input min-h-24 resize-none"
          />
        </Field>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-teal-700 px-4 text-sm font-semibold text-white shadow-lg shadow-teal-900/15 transition hover:-translate-y-0.5 hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus size={18} /> {saving ? "Saving transaction..." : "Add Transaction"}
        </button>
      </form>
    </section>
  );
}

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</span>
      {children}
      {error ? <span className="mt-2 block text-sm font-medium text-rose-600 dark:text-rose-300">{error}</span> : null}
    </label>
  );
}

function AnalyticsCard({ data, monthlySummary }) {
  return (
    <section className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-950 dark:text-white">Category Analytics</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            See where expenses are clustering across your saved transactions.
          </p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">
          <PieChartIcon size={22} />
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_280px]">
        <div className="min-h-[300px] rounded-3xl bg-slate-50 p-4 ring-1 ring-slate-100 dark:bg-slate-950 dark:ring-slate-800">
          {data.length ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={70} outerRadius={108} paddingAngle={4}>
                  {data.map((entry, index) => (
                    <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => currency.format(value)} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState
              icon={BarChart3}
              title="No expense insights yet"
              description="Add an expense or load demo data to reveal the category breakdown."
            />
          )}
        </div>

        <div className="rounded-3xl bg-slate-950 p-5 text-white dark:bg-slate-800">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
            <CalendarDays size={17} /> {monthlySummary.label}
          </div>
          <h3 className="mt-4 text-lg font-semibold">Monthly Summary</h3>
          <div className="mt-5 space-y-4">
            <SummaryLine label="Income" value={monthlySummary.income} positive />
            <SummaryLine label="Expenses" value={monthlySummary.expenses} />
            <div className="border-t border-white/10 pt-4">
              <SummaryLine label="Net flow" value={monthlySummary.net} positive={monthlySummary.net >= 0} prominent />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SummaryLine({ label, value, positive, prominent }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className={clsx("text-sm", prominent ? "font-semibold text-white" : "text-slate-300")}>{label}</span>
      <span className={clsx("font-semibold", positive ? "text-emerald-300" : "text-rose-300", prominent && "text-lg")}>
        {currency.format(value)}
      </span>
    </div>
  );
}

function TransactionsTable({ transactions, allCount, activeFilter, loading, deletingId, onFilterChange, onDelete }) {
  return (
    <section className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-950 dark:text-white">Transactions</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage the records saved to your Supabase account.
          </p>
        </div>
        <div className="flex rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
          {["all", "income", "expense"].map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => onFilterChange(filter)}
              className={clsx(
                "h-10 rounded-xl px-4 text-sm font-semibold capitalize transition",
                activeFilter === filter
                  ? "bg-white text-slate-950 shadow-sm dark:bg-slate-700 dark:text-white"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white"
              )}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <EmptyState icon={AreaChart} title="Loading transactions" description="Fetching the latest records from Supabase." />
      ) : transactions.length ? (
        <div className="overflow-hidden rounded-3xl border border-slate-100 dark:border-slate-800">
          <div className="hidden grid-cols-[1.4fr_1fr_0.9fr_0.8fr_auto] gap-4 bg-slate-50 px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500 dark:bg-slate-950 dark:text-slate-400 md:grid">
            <span>Details</span>
            <span>Category</span>
            <span>Date</span>
            <span className="text-right">Amount</span>
            <span className="sr-only">Delete</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {transactions.map((transaction) => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                deleting={deletingId === transaction.id}
                onDelete={onDelete}
              />
            ))}
          </div>
        </div>
      ) : (
        <EmptyState
          icon={ReceiptText}
          title={allCount ? "No transactions match this filter" : "Your dashboard is ready"}
          description={
            allCount
              ? "Switch filters to see the rest of your saved transactions."
              : "Add your first transaction or use demo data to explore the dashboard."
          }
        />
      )}
    </section>
  );
}

function TransactionRow({ transaction, deleting, onDelete }) {
  const isIncome = transaction.type === "income";

  return (
    <div className="grid gap-4 px-4 py-4 transition hover:bg-slate-50 dark:hover:bg-slate-800/70 md:grid-cols-[1.4fr_1fr_0.9fr_0.8fr_auto] md:items-center md:px-5">
      <div className="flex items-center gap-3">
        <div
          className={clsx(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl",
            isIncome
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200"
              : "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-200"
          )}
        >
          {isIncome ? <BriefcaseBusiness size={18} /> : <ReceiptText size={18} />}
        </div>
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-950 dark:text-white">{transaction.title}</p>
          <p className="text-sm capitalize text-slate-500 dark:text-slate-400">
            {transaction.type}
            {transaction.notes ? ` - ${transaction.notes}` : ""}
          </p>
        </div>
      </div>

      <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        {transaction.category}
      </span>
      <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
        {new Date(`${transaction.transaction_date}T00:00:00`).toLocaleDateString("en-IN", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })}
      </span>
      <span
        className={clsx(
          "text-left font-semibold md:text-right",
          isIncome ? "text-emerald-600 dark:text-emerald-300" : "text-rose-600 dark:text-rose-300"
        )}
      >
        {isIncome ? "+" : "-"}
        {currency.format(transaction.amount)}
      </span>
      <button
        type="button"
        onClick={() => onDelete(transaction.id)}
        disabled={deleting}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-rose-950 dark:hover:text-rose-200"
        aria-label={deleting ? `Deleting ${transaction.title}` : `Delete ${transaction.title}`}
      >
        {deleting ? <span className="text-xs font-bold">...</span> : <Trash2 size={18} />}
      </button>
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center rounded-3xl bg-slate-50 px-6 py-10 text-center ring-1 ring-slate-100 dark:bg-slate-950 dark:ring-slate-800">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-700 shadow-sm dark:bg-slate-900 dark:text-slate-200">
        <Icon size={26} />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p>
    </div>
  );
}
