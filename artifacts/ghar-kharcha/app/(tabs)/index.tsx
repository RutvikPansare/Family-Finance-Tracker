import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useRef } from "react";
import {
  Animated,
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
  const { totalThisMonth, expensesByCategory, recentExpenses, deleteExpense, members } = useApp();
  const scrollY = useRef(new Animated.Value(0)).current;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const sortedCategories = Object.entries(expensesByCategory)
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

        <View
          style={[
            styles.summaryCard,
            { backgroundColor: colors.primary },
          ]}
        >
          <Text style={[styles.summaryLabel, { color: colors.primaryForeground + "BB" }]}>
            Total This Month
          </Text>
          <Text style={[styles.summaryAmount, { color: colors.primaryForeground }]}>
            {formatAmount(totalThisMonth)}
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
                        <Text
                          style={[styles.categoryLabel, { color: colors.foreground }]}
                        >
                          {CATEGORY_LABELS[category]}
                        </Text>
                        <Text
                          style={[styles.categoryAmount, { color: colors.foreground }]}
                        >
                          {formatAmount(amount)}
                        </Text>
                      </View>
                      <View
                        style={[styles.barBg, { backgroundColor: colors.muted }]}
                      >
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

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              Recent
            </Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/history")}>
              <Text style={[styles.seeAll, { color: colors.primary }]}>
                See all
              </Text>
            </TouchableOpacity>
          </View>

          {recentExpenses.length === 0 ? (
            <View
              style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <Feather name="inbox" size={36} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                No expenses yet
              </Text>
              <Text style={[styles.emptySubText, { color: colors.mutedForeground }]}>
                Tap + to add your first expense
              </Text>
            </View>
          ) : (
            recentExpenses.map((expense) => (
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
          {
            bottom: bottomPad + 90,
            backgroundColor: colors.primary,
          },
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
  container: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 20,
  },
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
    marginBottom: 28,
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
  section: {
    marginBottom: 24,
  },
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
  categoryInfo: {
    flex: 1,
    gap: 6,
  },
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
  barBg: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  bar: {
    height: 6,
    borderRadius: 3,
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
