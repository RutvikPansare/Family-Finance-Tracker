import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import { ExpenseCard } from "@/components/ExpenseCard";
import { ALL_CATEGORIES, CATEGORY_LABELS, getCategoryColor } from "@/components/CategoryIcon";
import { formatAmount } from "@/utils/format";
import type { Category } from "@/context/AppContext";

type Filter = "all" | Category;

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { expenses, deleteExpense } = useApp();
  const [filter, setFilter] = useState<Filter>("all");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const filtered = useMemo(() => {
    if (filter === "all") return expenses;
    return expenses.filter((e) => e.category === filter);
  }, [expenses, filter]);

  const total = useMemo(
    () => filtered.reduce((sum, e) => sum + e.amount, 0),
    [filtered]
  );

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: "All" },
    ...ALL_CATEGORIES.map((c) => ({ key: c as Filter, label: CATEGORY_LABELS[c] })),
  ];

  const topCategory = useMemo(() => {
    const cats = expenses.reduce<Record<string, number>>((acc, e) => {
      acc[e.category] = (acc[e.category] ?? 0) + e.amount;
      return acc;
    }, {});
    const sorted = Object.entries(cats).sort(([, a], [, b]) => b - a);
    return sorted[0] ?? null;
  }, [expenses]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ExpenseCard
            expense={item}
            onDelete={() => deleteExpense(item.id)}
          />
        )}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: bottomPad + 100 },
        ]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            {/* Header */}
            <View
              style={[
                styles.pageHeader,
                {
                  backgroundColor: colors.primary + "10",
                  paddingTop: topPad + 20,
                },
              ]}
            >
              <Text style={[styles.heading, { color: colors.foreground }]}>
                History
              </Text>
              <Text style={[styles.subheading, { color: colors.mutedForeground }]}>
                {expenses.length} expense{expenses.length !== 1 ? "s" : ""} total
              </Text>

              {/* Top category quick badge */}
              {topCategory && (
                <View style={styles.topCatRow}>
                  <View
                    style={[
                      styles.topCatBadge,
                      {
                        backgroundColor: getCategoryColor(topCategory[0] as Category, colors as any) + "20",
                        borderColor: getCategoryColor(topCategory[0] as Category, colors as any) + "50",
                      },
                    ]}
                  >
                    <Feather
                      name="bar-chart-2"
                      size={13}
                      color={getCategoryColor(topCategory[0] as Category, colors as any)}
                    />
                    <Text
                      style={[
                        styles.topCatText,
                        { color: getCategoryColor(topCategory[0] as Category, colors as any) },
                      ]}
                    >
                      Most: {CATEGORY_LABELS[topCategory[0] as Category]} · {formatAmount(topCategory[1])}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {/* Category filter pills */}
            <FlatList
              data={filters}
              keyExtractor={(item) => item.key}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
              renderItem={({ item: f }) => {
                const selected = filter === f.key;
                const catColor =
                  f.key !== "all"
                    ? getCategoryColor(f.key as Category, colors as any)
                    : colors.foreground;
                return (
                  <TouchableOpacity
                    onPress={() => setFilter(f.key)}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: selected
                          ? f.key === "all"
                            ? colors.foreground
                            : catColor
                          : colors.card,
                        borderColor: selected
                          ? f.key === "all"
                            ? colors.foreground
                            : catColor
                          : colors.border,
                      },
                    ]}
                    activeOpacity={0.7}
                  >
                    {f.key !== "all" && (
                      <View
                        style={[
                          styles.catDot,
                          {
                            backgroundColor: selected ? "rgba(255,255,255,0.8)" : catColor,
                          },
                        ]}
                      />
                    )}
                    <Text
                      style={[
                        styles.filterText,
                        {
                          color: selected ? "#FFFFFF" : colors.mutedForeground,
                        },
                      ]}
                    >
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />

            {/* Summary bar */}
            <View
              style={[
                styles.summaryBar,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View>
                <Text style={[styles.summaryCount, { color: colors.mutedForeground }]}>
                  {filtered.length} expense{filtered.length !== 1 ? "s" : ""}
                  {filter !== "all" ? ` in ${CATEGORY_LABELS[filter]}` : ""}
                </Text>
              </View>
              <Text style={[styles.summaryTotal, { color: colors.foreground }]}>
                {formatAmount(total)}
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View
            style={[
              styles.empty,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Feather name="search" size={32} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              No expenses found
            </Text>
            {filter !== "all" && (
              <TouchableOpacity
                onPress={() => setFilter("all")}
                style={[
                  styles.clearFilter,
                  { backgroundColor: colors.primary + "18" },
                ]}
              >
                <Text style={[styles.clearFilterText, { color: colors.primary }]}>
                  Clear filter
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { paddingHorizontal: 20 },

  pageHeader: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
    paddingBottom: 20,
    marginBottom: 20,
  },
  heading: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    marginBottom: 4,
  },
  subheading: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginBottom: 14,
  },
  topCatRow: {},
  topCatBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  topCatText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },

  /* Filter pills */
  filterRow: {
    gap: 8,
    paddingRight: 20,
    marginBottom: 14,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  catDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  filterText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },

  /* Summary bar */
  summaryBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  summaryCount: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  summaryTotal: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },

  /* Empty */
  empty: {
    alignItems: "center",
    padding: 40,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    marginTop: 12,
  },
  emptyText: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
  },
  clearFilter: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 4,
  },
  clearFilterText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
});
