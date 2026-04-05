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

export interface HouseholdMember {
  id: string;
  name: string;
  avatar: string;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: Category;
  paidBy: string;
  date: string;
  note?: string;
}

interface AppState {
  expenses: Expense[];
  members: HouseholdMember[];
  currency: string;
}

interface AppContextType extends AppState {
  addExpense: (expense: Omit<Expense, "id">) => void;
  deleteExpense: (id: string) => void;
  addMember: (name: string) => void;
  removeMember: (id: string) => void;
  totalThisMonth: number;
  expensesByCategory: Record<string, number>;
  recentExpenses: Expense[];
  getMemberName: (id: string) => string;
}

const AppContext = createContext<AppContextType | null>(null);

const STORAGE_KEY = "@ghar_kharcha_data";

const DEFAULT_MEMBERS: HouseholdMember[] = [
  { id: "1", name: "You", avatar: "Y" },
  { id: "2", name: "Spouse", avatar: "S" },
];

const SAMPLE_EXPENSES: Expense[] = [
  {
    id: "s1",
    title: "Monthly Groceries",
    amount: 3500,
    category: "groceries",
    paidBy: "1",
    date: new Date().toISOString(),
    note: "Big Bazaar",
  },
  {
    id: "s2",
    title: "Electricity Bill",
    amount: 1200,
    category: "utilities",
    paidBy: "2",
    date: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: "s3",
    title: "Auto Rickshaw",
    amount: 85,
    category: "transport",
    paidBy: "1",
    date: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    id: "s4",
    title: "School Fees",
    amount: 8000,
    category: "education",
    paidBy: "1",
    date: new Date(Date.now() - 3 * 86400000).toISOString(),
    note: "Quarterly",
  },
  {
    id: "s5",
    title: "Medicine",
    amount: 450,
    category: "medical",
    paidBy: "2",
    date: new Date(Date.now() - 4 * 86400000).toISOString(),
  },
];

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [members, setMembers] = useState<HouseholdMember[]>(DEFAULT_MEMBERS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((data) => {
      if (data) {
        const parsed = JSON.parse(data) as AppState;
        setExpenses(parsed.expenses ?? []);
        setMembers(parsed.members ?? DEFAULT_MEMBERS);
      } else {
        setExpenses(SAMPLE_EXPENSES);
      }
      setLoaded(true);
    });
  }, []);

  const save = useCallback(
    (newExpenses: Expense[], newMembers: HouseholdMember[]) => {
      const data: AppState = {
        expenses: newExpenses,
        members: newMembers,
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
        save(updated, members);
        return updated;
      });
    },
    [members, save]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      setExpenses((prev) => {
        const updated = prev.filter((e) => e.id !== id);
        save(updated, members);
        return updated;
      });
    },
    [members, save]
  );

  const addMember = useCallback(
    (name: string) => {
      const newMember: HouseholdMember = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        name,
        avatar: name.charAt(0).toUpperCase(),
      };
      setMembers((prev) => {
        const updated = [...prev, newMember];
        save(expenses, updated);
        return updated;
      });
    },
    [expenses, save]
  );

  const removeMember = useCallback(
    (id: string) => {
      setMembers((prev) => {
        const updated = prev.filter((m) => m.id !== id);
        save(expenses, updated);
        return updated;
      });
    },
    [expenses, save]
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
    (id: string) => {
      return members.find((m) => m.id === id)?.name ?? "Unknown";
    },
    [members]
  );

  if (!loaded) return null;

  return (
    <AppContext.Provider
      value={{
        expenses,
        members,
        currency: "₹",
        addExpense,
        deleteExpense,
        addMember,
        removeMember,
        totalThisMonth,
        expensesByCategory,
        recentExpenses,
        getMemberName,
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
