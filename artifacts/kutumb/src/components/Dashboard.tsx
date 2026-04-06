"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type MemberRole = "primary_earner" | "household_manager" | "contributor" | "dependent";

type Member = {
  id: number;
  name: string;
  role: MemberRole;
  familyId: number;
  contributions: { amount: number }[];
  expenses: { amount: number }[];
};

type Pool = {
  id: number;
  name: string;
  familyId: number;
};

type Expense = {
  id: number;
  amount: number;
  category: string;
  type: string;
  note: string | null;
  createdAt: string;
  paidBy: { id: number; name: string };
  pool: { id: number; name: string } | null;
};

type Contribution = {
  id: number;
  amount: number;
  note: string | null;
  createdAt: string;
  member: { id: number; name: string };
};

type Family = {
  id: number;
  name: string;
  members: { id: number; name: string; role: MemberRole }[];
} | null;

interface Props {
  family: Family;
  members: Member[];
  expenses: Expense[];
  contributions: Contribution[];
  pools: Pool[];
}

const fmt = (n: number) => "₹" + n.toLocaleString("en-IN");
const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const TYPE_COLORS: Record<string, string> = {
  household: "bg-blue-100 text-blue-700",
  shared: "bg-purple-100 text-purple-700",
  personal: "bg-orange-100 text-orange-700",
};

const ROLE_LABELS: Record<MemberRole, string> = {
  primary_earner: "Primary Earner",
  household_manager: "Household Manager",
  contributor: "Contributor",
  dependent: "Dependent",
};

const ROLE_COLORS: Record<MemberRole, string> = {
  primary_earner: "bg-emerald-100 text-emerald-700",
  household_manager: "bg-sky-100 text-sky-700",
  contributor: "bg-violet-100 text-violet-700",
  dependent: "bg-gray-100 text-gray-500",
};

const POOL_COLORS = [
  "bg-amber-100 text-amber-700",
  "bg-teal-100 text-teal-700",
  "bg-rose-100 text-rose-700",
  "bg-indigo-100 text-indigo-700",
  "bg-orange-100 text-orange-700",
  "bg-cyan-100 text-cyan-700",
];

export default function Dashboard({ family, members, expenses, contributions, pools }: Props) {
  const router = useRouter();
  const [expLoading, setExpLoading] = useState(false);
  const [contLoading, setContLoading] = useState(false);
  const [poolLoading, setPoolLoading] = useState(false);
  const [expError, setExpError] = useState("");
  const [contError, setContError] = useState("");
  const [poolError, setPoolError] = useState("");
  const [activePoolId, setActivePoolId] = useState<number | null>(null);
  const [showCreatePool, setShowCreatePool] = useState(false);
  const [newPoolName, setNewPoolName] = useState("");

  const defaultPoolId = pools[0]?.id?.toString() ?? "";

  const [expForm, setExpForm] = useState({
    amount: "",
    category: "",
    type: "household",
    paidById: members[0]?.id?.toString() ?? "",
    poolId: defaultPoolId,
    note: "",
  });

  const [contForm, setContForm] = useState({
    amount: "",
    memberId: members[0]?.id?.toString() ?? "",
    note: "",
  });

  const filteredExpenses = activePoolId
    ? expenses.filter((e) => e.pool?.id === activePoolId)
    : expenses;

  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const totalContributions = contributions.reduce((s, c) => s + c.amount, 0);
  const filteredTotal = filteredExpenses.reduce((s, e) => s + e.amount, 0);

  const memberTotals = members.map((m) => ({
    ...m,
    totalContrib: m.contributions.reduce((s, c) => s + c.amount, 0),
    totalPaid: m.expenses.reduce((s, e) => s + e.amount, 0),
  }));

  const now = new Date();
  const thisMonthExpenses = filteredExpenses.filter((e) => {
    const d = new Date(e.createdAt);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });
  const totalThisMonth = thisMonthExpenses.reduce((s, e) => s + e.amount, 0);

  function getPoolColor(idx: number) {
    return POOL_COLORS[idx % POOL_COLORS.length];
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    setExpError("");
    if (!expForm.amount || !expForm.category || !expForm.paidById) {
      setExpError("Amount, category and paid by are required.");
      return;
    }
    setExpLoading(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(expForm),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error ?? "Failed");
      }
      setExpForm({
        amount: "",
        category: "",
        type: "household",
        paidById: members[0]?.id?.toString() ?? "",
        poolId: defaultPoolId,
        note: "",
      });
      router.refresh();
    } catch (err: any) {
      setExpError(err.message);
    } finally {
      setExpLoading(false);
    }
  }

  async function handleAddContribution(e: React.FormEvent) {
    e.preventDefault();
    setContError("");
    if (!contForm.amount || !contForm.memberId) {
      setContError("Amount and member are required.");
      return;
    }
    setContLoading(true);
    try {
      const res = await fetch("/api/contributions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contForm),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error ?? "Failed");
      }
      setContForm({ amount: "", memberId: members[0]?.id?.toString() ?? "", note: "" });
      router.refresh();
    } catch (err: any) {
      setContError(err.message);
    } finally {
      setContLoading(false);
    }
  }

  async function handleCreatePool(e: React.FormEvent) {
    e.preventDefault();
    setPoolError("");
    if (!newPoolName.trim()) { setPoolError("Pool name is required."); return; }
    if (!family?.id) { setPoolError("No family found."); return; }
    setPoolLoading(true);
    try {
      const res = await fetch("/api/pools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newPoolName.trim(), familyId: family.id }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error ?? "Failed");
      }
      setNewPoolName("");
      setShowCreatePool(false);
      router.refresh();
    } catch (err: any) {
      setPoolError(err.message);
    } finally {
      setPoolLoading(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Kutumb</h1>
        <p className="text-gray-500 mt-1">{family?.name ?? "Family Expense Tracker"}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-200">
          <p className="text-sm text-gray-500 mb-1">Total Expenses</p>
          <p className="text-2xl font-bold text-red-600">{fmt(totalExpenses)}</p>
          <p className="text-xs text-gray-400 mt-1">{expenses.length} transactions</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-200">
          <p className="text-sm text-gray-500 mb-1">Total Contributions</p>
          <p className="text-2xl font-bold text-green-600">{fmt(totalContributions)}</p>
          <p className="text-xs text-gray-400 mt-1">{contributions.length} entries</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-200">
          <p className="text-sm text-gray-500 mb-1">Members</p>
          <p className="text-2xl font-bold text-gray-800">{members.length}</p>
          <p className="text-xs text-gray-400 mt-1">{family?.name ?? "Family"}</p>
        </div>
      </div>

      {/* Members with roles */}
      <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-200 mb-8">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
          Members &amp; Contributions
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {memberTotals.map((m) => (
            <div key={m.id} className="text-center">
              <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 font-bold text-lg flex items-center justify-center mx-auto mb-2">
                {m.name.charAt(0)}
              </div>
              <p className="font-semibold text-gray-800 text-sm">{m.name}</p>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium mt-0.5 mb-1.5 ${ROLE_COLORS[m.role] ?? "bg-gray-100 text-gray-500"}`}
              >
                {ROLE_LABELS[m.role] ?? m.role}
              </span>
              <p className="text-green-600 font-bold">{fmt(m.totalContrib)}</p>
              <p className="text-xs text-gray-400">paid {fmt(m.totalPaid)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Insights */}
      <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-200 mb-8">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
          Insights
          {activePoolId && (
            <span className="ml-2 font-normal normal-case text-indigo-500">
              · filtered by {pools.find((p) => p.id === activePoolId)?.name}
            </span>
          )}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="bg-red-50 rounded-lg p-4">
            <p className="text-xs text-red-500 font-medium uppercase tracking-wide mb-1">
              Spending This Month
            </p>
            <p className="text-2xl font-bold text-red-600">{fmt(totalThisMonth)}</p>
            <p className="text-xs text-gray-400 mt-1">
              {thisMonthExpenses.length} expense{thisMonthExpenses.length !== 1 ? "s" : ""} in{" "}
              {now.toLocaleString("en-IN", { month: "long" })} {now.getFullYear()}
            </p>
            {activePoolId && (
              <p className="text-xs text-indigo-500 mt-1">
                Total in this pool: {fmt(filteredTotal)}
              </p>
            )}
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mb-3">
              Contribution Breakdown
            </p>
            {totalContributions === 0 ? (
              <p className="text-sm text-gray-400">No contributions yet.</p>
            ) : (
              <div className="space-y-2">
                {memberTotals
                  .filter((m) => m.totalContrib > 0)
                  .sort((a, b) => b.totalContrib - a.totalContrib)
                  .map((m) => {
                    const pct = Math.round((m.totalContrib / totalContributions) * 100);
                    return (
                      <div key={m.id}>
                        <div className="flex items-center justify-between text-sm mb-0.5">
                          <span className="font-medium text-gray-700">{m.name}</span>
                          <span className="text-gray-500 text-xs">{fmt(m.totalContrib)} · {pct}%</span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2">
                          <div
                            className="bg-indigo-500 h-2 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {m.name} contributed {pct}% of total
                        </p>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pools */}
      <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-200 mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Pools</h2>
          <button
            onClick={() => setShowCreatePool((v) => !v)}
            className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
          >
            {showCreatePool ? "Cancel" : "+ New Pool"}
          </button>
        </div>

        {showCreatePool && (
          <form onSubmit={handleCreatePool} className="flex gap-2 mb-4">
            <input
              type="text"
              placeholder="e.g. Trip, Wedding, Medical..."
              value={newPoolName}
              onChange={(e) => setNewPoolName(e.target.value)}
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <button
              type="submit"
              disabled={poolLoading}
              className="bg-indigo-500 hover:bg-indigo-600 disabled:bg-indigo-300 text-white text-sm font-semibold rounded-lg px-4 py-2 transition-colors"
            >
              {poolLoading ? "..." : "Create"}
            </button>
            {poolError && <p className="text-red-500 text-xs self-center">{poolError}</p>}
          </form>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActivePoolId(null)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              activePoolId === null
                ? "bg-gray-800 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            All
          </button>
          {pools.map((pool, idx) => (
            <button
              key={pool.id}
              onClick={() => setActivePoolId(pool.id === activePoolId ? null : pool.id)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                activePoolId === pool.id
                  ? "bg-indigo-600 text-white"
                  : `${getPoolColor(idx)} hover:opacity-80`
              }`}
            >
              {pool.name}
            </button>
          ))}
        </div>
      </div>

      {/* Forms */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
        {/* Add Expense */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-200">
          <h2 className="font-semibold text-gray-800 mb-4">Add Expense</h2>
          <form onSubmit={handleAddExpense} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Amount (₹)</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="0"
                  value={expForm.amount}
                  onChange={(e) => setExpForm((f) => ({ ...f, amount: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Category</label>
                <input
                  type="text"
                  placeholder="e.g. Groceries"
                  value={expForm.category}
                  onChange={(e) => setExpForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Type</label>
                <select
                  value={expForm.type}
                  onChange={(e) => setExpForm((f) => ({ ...f, type: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
                >
                  <option value="household">Household</option>
                  <option value="shared">Shared</option>
                  <option value="personal">Personal</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Pool</label>
                <select
                  value={expForm.poolId}
                  onChange={(e) => setExpForm((f) => ({ ...f, poolId: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
                >
                  {pools.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Paid By</label>
              <select
                value={expForm.paidById}
                onChange={(e) => setExpForm((f) => ({ ...f, paidById: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} · {ROLE_LABELS[m.role] ?? m.role}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Note (optional)</label>
              <input
                type="text"
                placeholder="Any note..."
                value={expForm.note}
                onChange={(e) => setExpForm((f) => ({ ...f, note: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>
            {expError && <p className="text-red-500 text-xs">{expError}</p>}
            <button
              type="submit"
              disabled={expLoading}
              className="w-full bg-red-500 hover:bg-red-600 disabled:bg-red-300 text-white font-semibold rounded-lg py-2 text-sm transition-colors"
            >
              {expLoading ? "Adding..." : "Add Expense"}
            </button>
          </form>
        </div>

        {/* Add Contribution */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-200">
          <h2 className="font-semibold text-gray-800 mb-4">Add Contribution</h2>
          <form onSubmit={handleAddContribution} className="space-y-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Amount (₹)</label>
              <input
                type="number"
                min="1"
                step="0.01"
                placeholder="0"
                value={contForm.amount}
                onChange={(e) => setContForm((f) => ({ ...f, amount: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Member</label>
              <select
                value={contForm.memberId}
                onChange={(e) => setContForm((f) => ({ ...f, memberId: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} · {ROLE_LABELS[m.role] ?? m.role}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Note (optional)</label>
              <input
                type="text"
                placeholder="Any note..."
                value={contForm.note}
                onChange={(e) => setContForm((f) => ({ ...f, note: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>
            {contError && <p className="text-red-500 text-xs">{contError}</p>}
            <button
              type="submit"
              disabled={contLoading}
              className="w-full bg-green-500 hover:bg-green-600 disabled:bg-green-300 text-white font-semibold rounded-lg py-2 text-sm transition-colors"
            >
              {contLoading ? "Adding..." : "Add Contribution"}
            </button>
          </form>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">
            Expenses
            {activePoolId && (
              <span className="ml-2 text-sm font-normal text-indigo-500">
                — {pools.find((p) => p.id === activePoolId)?.name}
              </span>
            )}
          </h2>
          <span className="text-sm text-gray-500">{filteredExpenses.length} records · {fmt(filteredTotal)}</span>
        </div>
        {filteredExpenses.length === 0 ? (
          <div className="px-5 py-10 text-center text-gray-400 text-sm">
            {activePoolId ? "No expenses in this pool yet." : "No expenses yet."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left">
                  <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase">Category</th>
                  <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase">Pool</th>
                  <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase">Paid By</th>
                  <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase">Note</th>
                  <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map((e, i) => {
                  const poolIdx = pools.findIndex((p) => p.id === e.pool?.id);
                  return (
                    <tr
                      key={e.id}
                      className={`border-b border-gray-50 hover:bg-gray-50 transition-colors ${
                        i === filteredExpenses.length - 1 ? "border-0" : ""
                      }`}
                    >
                      <td className="px-5 py-3 text-gray-500 whitespace-nowrap">{fmtDate(e.createdAt)}</td>
                      <td className="px-5 py-3 font-medium text-gray-800">{e.category}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            TYPE_COLORS[e.type] ?? "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {e.type}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {e.pool ? (
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getPoolColor(poolIdx)}`}
                          >
                            {e.pool.name}
                          </span>
                        ) : (
                          <span className="text-gray-400 text-xs">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-gray-700">{e.paidBy.name}</td>
                      <td className="px-5 py-3 text-gray-400">{e.note ?? "—"}</td>
                      <td className="px-5 py-3 font-semibold text-red-600 text-right whitespace-nowrap">
                        {fmt(e.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Contributions Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-8">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">Contributions</h2>
        </div>
        {contributions.length === 0 ? (
          <div className="px-5 py-10 text-center text-gray-400 text-sm">No contributions yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left">
                  <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase">Member</th>
                  <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase">Note</th>
                  <th className="px-5 py-3 text-xs font-medium text-gray-500 uppercase text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {contributions.map((c, i) => (
                  <tr
                    key={c.id}
                    className={`border-b border-gray-50 hover:bg-gray-50 transition-colors ${
                      i === contributions.length - 1 ? "border-0" : ""
                    }`}
                  >
                    <td className="px-5 py-3 text-gray-500 whitespace-nowrap">{fmtDate(c.createdAt)}</td>
                    <td className="px-5 py-3 font-medium text-gray-800">{c.member.name}</td>
                    <td className="px-5 py-3 text-gray-400">{c.note ?? "—"}</td>
                    <td className="px-5 py-3 font-semibold text-green-600 text-right whitespace-nowrap">
                      {fmt(c.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-center text-xs text-gray-400">Kutumb — Family Expense Tracker</p>
    </div>
  );
}
