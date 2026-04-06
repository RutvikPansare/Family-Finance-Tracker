import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import { ExpenseCard } from "@/components/ExpenseCard";
import { CategoryIcon, CATEGORY_LABELS, getCategoryColor } from "@/components/CategoryIcon";
import { formatAmount, formatMonthYear } from "@/utils/format";
import type { Category } from "@/context/AppContext";

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    totalThisMonth,
    expensesByCategory,
    recentExpenses,
    deleteExpense,
    members,
    expenses,
    pools,
    memberContributions,
  } = useApp();
  const scrollY = useRef(new Animated.Value(0)).current;
  const [activePoolId, setActivePoolId] = useState<string | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const now = new Date();

  const filteredExpenses = useMemo(() => {
    if (!activePoolId) return recentExpenses;
    return expenses.filter((e) => e.poolId === activePoolId).slice(0, 10);
  }, [activePoolId, expenses, recentExpenses]);

  const filteredMonthExpenses = useMemo(() => {
    const base = activePoolId
      ? expenses.filter((e) => e.poolId === activePoolId)
      : expenses;
    return base.filter((e) => {
      const d = new Date(e.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
  }, [activePoolId, expenses, now]);

  const filteredMonthTotal = filteredMonthExpenses.reduce((s, e) => s + e.amount, 0);

  const filteredByCategory = filteredMonthExpenses.reduce<Record<string, number>>(
    (acc, e) => {
      acc[e.category] = (acc[e.category] ?? 0) + e.amount;
      return acc;
    },
    {}
  );

  const sortedCategories = Object.entries(filteredByCategory)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  const maxCat = sortedCategories[0]?.[1] ?? 1;

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 80],
    outputRange: [1, 0.92],
    extrapolate: "clamp",
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Animated.ScrollView
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: topPad + 16, paddingBottom: bottomPad + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: headerOpacity }}>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
            {formatMonthYear(new Date())}
          </Text>
          <Text style={[styles.householdTitle, { color: colors.foreground }]}>
            Household Expenses
          </Text>
        </Animated.View>

        {/* Summary card */}
        <View style={[styles.summaryCard, { backgroundColor: colors.primary }]}>
          <Text style={[styles.summaryLabel, { color: colors.primaryForeground + "BB" }]}>
            {activePoolId
              ? `${pools.find((p) => p.id === activePoolId)?.name ?? "Pool"} · This Month`
              : "Total This Month"}
          </Text>
          <Text style={[styles.summaryAmount, { color: colors.primaryForeground }]}>
            {formatAmount(filteredMonthTotal)}
          </Text>
          <View style={styles.memberRow}>
            {members.slice(0, 4).map((m) => (
              <View
                key={m.id}
                style={[styles.memberBadge, { backgroundColor: colors.primaryForeground + "33" }]}
              >
                <Text style={[styles.memberBadgeText, { color: colors.primaryForeground }]}>
                  {m.avatar}
                </Text>
              </View>
            ))}
            <Text style={[styles.memberCount, { color: colors.primaryForeground + "BB" }]}>
              {members.length} member{members.length !== 1 ? "s" : ""}
            </Text>
          </View>
        </View>

        {/* Pool filter pills */}
        {pools.length > 0 && (
          <View style={styles.section}>
            <FlatList
              data={[{ id: null, name: "All" }, ...pools]}
              keyExtractor={(item) => item.id ?? "all"}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.poolFilterRow}
              renderItem={({ item: p }) => {
                const selected = activePoolId === p.id;
                return (
                  <TouchableOpacity
                    onPress={() => setActivePoolId(p.id)}
                    style={[
                      styles.poolChip,
                      {
                        backgroundColor: selected ? colors.primary : colors.card,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                    activeOpacity={0.7}
                  >
                    {p.id !== null && (
                      <Feather
                        name="layers"
                        size={11}
                        color={selected ? colors.primaryForeground : colors.mutedForeground}
                      />
                    )}
                    <Text
                      style={[
                        styles.poolChipText,
                        {
                          color: selected ? colors.primaryForeground : colors.mutedForeground,
                        },
                      ]}
                    >
                      {p.name}
                    </Text>
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        )}

        {/* Insights: contribution % per member */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Insights</Text>
          <View
            style={[
              styles.insightsCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.insightsLabel, { color: colors.mutedForeground }]}>
              WHO PAID WHAT (ALL TIME)
            </Text>
            {memberContributions
              .filter((m) => m.paidTotal > 0)
              .sort((a, b) => b.pct - a.pct)
              .map((m) => (
                <View key={m.id} style={styles.contribItem}>
                  <View style={styles.contribTopRow}>
                    <View style={styles.contribNameRow}>
                      <View
                        style={[
                          styles.contribAvatar,
                          { backgroundColor: colors.primary + "22" },
                        ]}
                      >
                        <Text style={[styles.contribAvatarText, { color: colors.primary }]}>
                          {m.avatar}
                        </Text>
                      </View>
                      <Text style={[styles.contribName, { color: colors.foreground }]}>
                        {m.name}
                      </Text>
                    </View>
                    <Text style={[styles.contribPct, { color: colors.primary }]}>
                      {m.pct}%
                    </Text>
                  </View>
                  <View style={[styles.barBg, { backgroundColor: colors.muted }]}>
                    <View
                      style={[
                        styles.bar,
                        { width: `${m.pct}%` as any, backgroundColor: colors.primary },
                      ]}
                    />
                  </View>
                  <Text style={[styles.contribNote, { color: colors.mutedForeground }]}>
                    {m.name} contributed {m.pct}% · {formatAmount(m.paidTotal)} total
                  </Text>
                </View>
              ))}
            {memberContributions.every((m) => m.paidTotal === 0) && (
              <Text style={[styles.emptyNote, { color: colors.mutedForeground }]}>
                No expenses recorded yet
              </Text>
            )}
          </View>
        </View>

        {/* By Category */}
        {sortedCategories.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              By Category
            </Text>
            <View
              style={[
                styles.categoryCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              {sortedCategories.map(([cat, amount]) => {
                const category = cat as Category;
                const catColor = getCategoryColor(category, colors as any);
                const pct = (amount / maxCat) * 100;
                return (
                  <View key={cat} style={styles.categoryRow}>
                    <CategoryIcon category={category} size={16} />
                    <View style={styles.categoryInfo}>
                      <View style={styles.categoryLabelRow}>
                        <Text style={[styles.categoryLabel, { color: colors.foreground }]}>
                          {CATEGORY_LABELS[category]}
                        </Text>
                        <Text style={[styles.categoryAmount, { color: colors.foreground }]}>
                          {formatAmount(amount)}
                        </Text>
                      </View>
                      <View style={[styles.barBg, { backgroundColor: colors.muted }]}>
                        <View
                          style={[
                            styles.bar,
                            { width: `${pct}%` as any, backgroundColor: catColor },
                          ]}
                        />
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Recent / filtered expenses */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              {activePoolId
                ? `${pools.find((p) => p.id === activePoolId)?.name ?? "Pool"} Expenses`
                : "Recent"}
            </Text>
            {!activePoolId && (
              <TouchableOpacity onPress={() => router.push("/(tabs)/history")}>
                <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
              </TouchableOpacity>
            )}
          </View>

          {filteredExpenses.length === 0 ? (
            <View
              style={[
                styles.emptyState,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Feather name="inbox" size={36} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                {activePoolId ? "No expenses in this pool" : "No expenses yet"}
              </Text>
              <Text style={[styles.emptySubText, { color: colors.mutedForeground }]}>
                Tap + to add your first expense
              </Text>
            </View>
          ) : (
            filteredExpenses.map((expense) => (
              <ExpenseCard
                key={expense.id}
                expense={expense}
                onDelete={() => deleteExpense(expense.id)}
              />
            ))
          )}
        </View>
      </Animated.ScrollView>

      <View
        style={[
          styles.fab,
          { bottom: bottomPad + 90, backgroundColor: colors.primary },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/add")}
          style={styles.fabInner}
          activeOpacity={0.85}
        >
          <Feather name="plus" size={26} color={colors.primaryForeground} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  greeting: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 4,
  },
  householdTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    marginBottom: 20,
  },
  summaryCard: {
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
  },
  summaryLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    marginBottom: 6,
  },
  summaryAmount: {
    fontSize: 40,
    fontFamily: "Inter_700Bold",
    marginBottom: 16,
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  memberBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  memberBadgeText: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
  memberCount: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  poolFilterRow: {
    gap: 8,
    paddingRight: 20,
  },
  poolChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  poolChipText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  section: { marginBottom: 24 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    marginBottom: 14,
  },
  seeAll: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 14,
  },
  insightsCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  insightsLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  contribItem: { gap: 5 },
  contribTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  contribNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  contribAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  contribAvatarText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
  },
  contribName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  contribPct: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
  barBg: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  bar: {
    height: 6,
    borderRadius: 3,
  },
  contribNote: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  emptyNote: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    padding: 8,
  },
  categoryCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  categoryInfo: { flex: 1, gap: 6 },
  categoryLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  categoryLabel: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  categoryAmount: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  emptyText: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
  },
  emptySubText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  fab: {
    position: "absolute",
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  fabInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
});
