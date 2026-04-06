import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export type Category =
  | "groceries"
  | "utilities"
  | "rent"
  | "transport"
  | "medical"
  | "education"
  | "entertainment"
  | "clothing"
  | "household"
  | "other";

export type MemberRole =
  | "primary_earner"
  | "household_manager"
  | "contributor"
  | "dependent";

export const ROLE_LABELS: Record<MemberRole, string> = {
  primary_earner: "Primary Earner",
  household_manager: "Household Manager",
  contributor: "Contributor",
  dependent: "Dependent",
};

export const ROLE_BG: Record<MemberRole, string> = {
  primary_earner: "#2E7D3220",
  household_manager: "#E8600A20",
  contributor: "#2196F320",
  dependent: "#9E9E9E20",
};

export const ROLE_TEXT: Record<MemberRole, string> = {
  primary_earner: "#1B5E20",
  household_manager: "#7A3500",
  contributor: "#0D47A1",
  dependent: "#616161",
};

const ALL_ROLES: MemberRole[] = [
  "primary_earner",
  "household_manager",
  "contributor",
  "dependent",
];

export function nextRole(role: MemberRole): MemberRole {
  const idx = ALL_ROLES.indexOf(role);
  return ALL_ROLES[(idx + 1) % ALL_ROLES.length];
}

export interface Pool {
  id: string;
  name: string;
}

export interface HouseholdMember {
  id: string;
  name: string;
  avatar: string;
  role: MemberRole;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: Category;
  paidBy: string;
  poolId?: string;
  date: string;
  note?: string;
}

interface AppState {
  expenses: Expense[];
  members: HouseholdMember[];
  pools: Pool[];
  currency: string;
}

export type MemberContribution = {
  id: string;
  name: string;
  avatar: string;
  paidTotal: number;
  pct: number;
};

interface AppContextType extends AppState {
  addExpense: (expense: Omit<Expense, "id">) => void;
  deleteExpense: (id: string) => void;
  addMember: (name: string, role?: MemberRole) => void;
  removeMember: (id: string) => void;
  updateMemberRole: (id: string, role: MemberRole) => void;
  addPool: (name: string) => void;
  totalThisMonth: number;
  expensesByCategory: Record<string, number>;
  recentExpenses: Expense[];
  getMemberName: (id: string) => string;
  getPoolName: (id: string) => string;
  memberContributions: MemberContribution[];
}

const AppContext = createContext<AppContextType | null>(null);

const STORAGE_KEY = "@ghar_kharcha_data";

const DEFAULT_POOLS: Pool[] = [{ id: "p1", name: "Household" }];

const DEFAULT_MEMBERS: HouseholdMember[] = [
  { id: "1", name: "You", avatar: "Y", role: "primary_earner" },
  { id: "2", name: "Spouse", avatar: "S", role: "household_manager" },
];

const SAMPLE_EXPENSES: Expense[] = [
  {
    id: "s1",
    title: "Monthly Groceries",
    amount: 3500,
    category: "groceries",
    paidBy: "1",
    poolId: "p1",
    date: new Date().toISOString(),
    note: "Big Bazaar",
  },
  {
    id: "s2",
    title: "Electricity Bill",
    amount: 1200,
    category: "utilities",
    paidBy: "2",
    poolId: "p1",
    date: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: "s3",
    title: "Auto Rickshaw",
    amount: 85,
    category: "transport",
    paidBy: "1",
    poolId: "p1",
    date: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    id: "s4",
    title: "School Fees",
    amount: 8000,
    category: "education",
    paidBy: "1",
    poolId: "p1",
    date: new Date(Date.now() - 3 * 86400000).toISOString(),
    note: "Quarterly",
  },
  {
    id: "s5",
    title: "Medicine",
    amount: 450,
    category: "medical",
    paidBy: "2",
    poolId: "p1",
    date: new Date(Date.now() - 4 * 86400000).toISOString(),
  },
];

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [members, setMembers] = useState<HouseholdMember[]>(DEFAULT_MEMBERS);
  const [pools, setPools] = useState<Pool[]>(DEFAULT_POOLS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((data) => {
      if (data) {
        const parsed = JSON.parse(data) as Partial<AppState>;
        setExpenses(parsed.expenses ?? []);
        setMembers(
          (parsed.members ?? DEFAULT_MEMBERS).map((m) => ({
            ...m,
            role: (m as any).role ?? "contributor",
          }))
        );
        const savedPools = (parsed as any).pools;
        setPools(savedPools && savedPools.length > 0 ? savedPools : DEFAULT_POOLS);
      } else {
        setExpenses(SAMPLE_EXPENSES);
      }
      setLoaded(true);
    });
  }, []);

  const save = useCallback(
    (newExpenses: Expense[], newMembers: HouseholdMember[], newPools: Pool[]) => {
      const data: AppState = {
        expenses: newExpenses,
        members: newMembers,
        pools: newPools,
        currency: "₹",
      };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    },
    []
  );

  const addExpense = useCallback(
    (expense: Omit<Expense, "id">) => {
      const newExpense: Expense = {
        ...expense,
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      };
      setExpenses((prev) => {
        const updated = [newExpense, ...prev];
        save(updated, members, pools);
        return updated;
      });
    },
    [members, pools, save]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      setExpenses((prev) => {
        const updated = prev.filter((e) => e.id !== id);
        save(updated, members, pools);
        return updated;
      });
    },
    [members, pools, save]
  );

  const addMember = useCallback(
    (name: string, role: MemberRole = "contributor") => {
      const newMember: HouseholdMember = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        name,
        avatar: name.charAt(0).toUpperCase(),
        role,
      };
      setMembers((prev) => {
        const updated = [...prev, newMember];
        save(expenses, updated, pools);
        return updated;
      });
    },
    [expenses, pools, save]
  );

  const removeMember = useCallback(
    (id: string) => {
      setMembers((prev) => {
        const updated = prev.filter((m) => m.id !== id);
        save(expenses, updated, pools);
        return updated;
      });
    },
    [expenses, pools, save]
  );

  const updateMemberRole = useCallback(
    (id: string, role: MemberRole) => {
      setMembers((prev) => {
        const updated = prev.map((m) => (m.id === id ? { ...m, role } : m));
        save(expenses, updated, pools);
        return updated;
      });
    },
    [expenses, pools, save]
  );

  const addPool = useCallback(
    (name: string) => {
      const newPool: Pool = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        name,
      };
      setPools((prev) => {
        const updated = [...prev, newPool];
        save(expenses, members, updated);
        return updated;
      });
    },
    [expenses, members, save]
  );

  const now = new Date();
  const totalThisMonth = expenses
    .filter((e) => {
      const d = new Date(e.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, e) => sum + e.amount, 0);

  const expensesByCategory = expenses
    .filter((e) => {
      const d = new Date(e.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce<Record<string, number>>((acc, e) => {
      acc[e.category] = (acc[e.category] ?? 0) + e.amount;
      return acc;
    }, {});

  const recentExpenses = expenses.slice(0, 10);

  const getMemberName = useCallback(
    (id: string) => members.find((m) => m.id === id)?.name ?? "Unknown",
    [members]
  );

  const getPoolName = useCallback(
    (id: string) => pools.find((p) => p.id === id)?.name ?? "",
    [pools]
  );

  const totalAll = expenses.reduce((s, e) => s + e.amount, 0);
  const memberContributions: MemberContribution[] = members.map((m) => {
    const paidTotal = expenses.reduce(
      (s, e) => (e.paidBy === m.id ? s + e.amount : s),
      0
    );
    const pct = totalAll > 0 ? Math.round((paidTotal / totalAll) * 100) : 0;
    return { id: m.id, name: m.name, avatar: m.avatar, paidTotal, pct };
  });

  if (!loaded) return null;

  return (
    <AppContext.Provider
      value={{
        expenses,
        members,
        pools,
        currency: "₹",
        addExpense,
        deleteExpense,
        addMember,
        removeMember,
        updateMemberRole,
        addPool,
        totalThisMonth,
        expensesByCategory,
        recentExpenses,
        getMemberName,
        getPoolName,
        memberContributions,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
