import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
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
import { CATEGORY_LABELS, getCategoryColor } from "@/components/CategoryIcon";
import { formatAmount, formatMonthYear } from "@/utils/format";
import type { Category } from "@/context/AppContext";

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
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

  const baseExpenses = useMemo(
    () =>
      activePoolId
        ? expenses.filter((e) => e.poolId === activePoolId)
        : expenses,
    [activePoolId, expenses]
  );

  const thisMonthExpenses = useMemo(
    () =>
      baseExpenses.filter((e) => {
        const d = new Date(e.date);
        return (
          d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
        );
      }),
    [baseExpenses, now]
  );

  const totalThisMonth = thisMonthExpenses.reduce((s, e) => s + e.amount, 0);
  const totalAllTime = baseExpenses.reduce((s, e) => s + e.amount, 0);

  const recentFiltered = useMemo(
    () => (activePoolId ? baseExpenses.slice(0, 10) : recentExpenses),
    [activePoolId, baseExpenses, recentExpenses]
  );

  const byCategory = useMemo(
    () =>
      thisMonthExpenses.reduce<Record<string, number>>((acc, e) => {
        acc[e.category] = (acc[e.category] ?? 0) + e.amount;
        return acc;
      }, {}),
    [thisMonthExpenses]
  );

  const sortedCategories = Object.entries(byCategory)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);
  const maxCat = sortedCategories[0]?.[1] ?? 1;

  const topContributor = useMemo(
    () =>
      [...memberContributions]
        .filter((m) => m.paidTotal > 0)
        .sort((a, b) => b.paidTotal - a.paidTotal)[0] ?? null,
    [memberContributions]
  );

  const lowestContributor = useMemo(() => {
    const active = memberContributions.filter((m) => m.paidTotal > 0);
    if (active.length < 2) return null;
    return [...active].sort((a, b) => a.paidTotal - b.paidTotal)[0];
  }, [memberContributions]);

  const headerTranslate = scrollY.interpolate({
    inputRange: [0, 60],
    outputRange: [0, -4],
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
          { paddingBottom: bottomPad + 110 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Hero card ────────────────────────────────── */}
        <LinearGradient
          colors={["#E8600A", "#C24E08"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, { paddingTop: topPad + 24 }]}
        >
          <Animated.View style={{ transform: [{ translateY: headerTranslate }] }}>
            <Text style={styles.heroMonth}>{formatMonthYear(now)}</Text>
            <Text style={styles.heroLabel}>Family Expenses</Text>
            <Text style={styles.heroAmount}>{formatAmount(totalThisMonth)}</Text>
            <Text style={styles.heroSub}>this month</Text>
            <View style={styles.memberBubbles}>
              {members.slice(0, 5).map((m) => (
                <View key={m.id} style={styles.bubble}>
                  <Text style={styles.bubbleLetter}>{m.avatar}</Text>
                </View>
              ))}
              {members.length > 5 && (
                <View style={[styles.bubble, styles.bubbleMore]}>
                  <Text style={styles.bubbleMoreText}>+{members.length - 5}</Text>
                </View>
              )}
            </View>
          </Animated.View>
        </LinearGradient>

        {/* ── Quick stats row ──────────────────────────── */}
        <View style={styles.statsRow}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Feather name="trending-up" size={16} color={colors.primary} />
            <Text style={[styles.statValue, { color: colors.foreground }]}>
              {formatAmount(totalAllTime)}
            </Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              All time
            </Text>
          </View>
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Feather name="file-text" size={16} color="#2196F3" />
            <Text style={[styles.statValue, { color: colors.foreground }]}>
              {expenses.length}
            </Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Expenses
            </Text>
          </View>
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Feather name="users" size={16} color="#9C27B0" />
            <Text style={[styles.statValue, { color: colors.foreground }]}>
              {members.length}
            </Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Members
            </Text>
          </View>
        </View>

        <View style={styles.content}>
          {/* ── Pool filter ──────────────────────────────── */}
          {pools.length > 0 && (
            <View style={styles.section}>
              <FlatList
                data={[{ id: null as string | null, name: "All" }, ...pools]}
                keyExtractor={(item) => item.id ?? "all"}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.pillRow}
                renderItem={({ item: p }) => {
                  const selected = activePoolId === p.id;
                  return (
                    <TouchableOpacity
                      onPress={() => setActivePoolId(p.id)}
                      style={[
                        styles.pill,
                        {
                          backgroundColor: selected ? colors.primary : colors.card,
                          borderColor: selected ? colors.primary : colors.border,
                        },
                      ]}
                      activeOpacity={0.75}
                    >
                      {p.id !== null && (
                        <Feather
                          name="layers"
                          size={11}
                          color={
                            selected ? colors.primaryForeground : colors.mutedForeground
                          }
                        />
                      )}
                      <Text
                        style={[
                          styles.pillText,
                          {
                            color: selected
                              ? colors.primaryForeground
                              : colors.mutedForeground,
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

          {/* ── Insights ─────────────────────────────────── */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              Insights
            </Text>

            {/* Top / Lowest contributor mini cards */}
            {(topContributor || lowestContributor) && (
              <View style={styles.insightRow}>
                {topContributor && (
                  <View
                    style={[
                      styles.insightMini,
                      { backgroundColor: "#E8F5E9", borderColor: "#C8E6C9" },
                    ]}
                  >
                    <View style={styles.insightMiniHeader}>
                      <Feather name="award" size={14} color="#2E7D32" />
                      <Text style={[styles.insightMiniTag, { color: "#2E7D32" }]}>
                        Top Payer
                      </Text>
                    </View>
                    <Text style={[styles.insightMiniName, { color: "#1B5E20" }]}>
                      {topContributor.name}
                    </Text>
                    <Text style={[styles.insightMiniAmt, { color: "#2E7D32" }]}>
                      {formatAmount(topContributor.paidTotal)}
                    </Text>
                    <Text style={[styles.insightMiniPct, { color: "#388E3C" }]}>
                      {topContributor.pct}% of household
                    </Text>
                  </View>
                )}
                {lowestContributor && (
                  <View
                    style={[
                      styles.insightMini,
                      { backgroundColor: "#FFF8E1", borderColor: "#FFE082" },
                    ]}
                  >
                    <View style={styles.insightMiniHeader}>
                      <Feather name="arrow-down" size={14} color="#F57F17" />
                      <Text style={[styles.insightMiniTag, { color: "#F57F17" }]}>
                        Least Paid
                      </Text>
                    </View>
                    <Text style={[styles.insightMiniName, { color: "#7A4C00" }]}>
                      {lowestContributor.name}
                    </Text>
                    <Text style={[styles.insightMiniAmt, { color: "#F57F17" }]}>
                      {formatAmount(lowestContributor.paidTotal)}
                    </Text>
                    <Text style={[styles.insightMiniPct, { color: "#F9A825" }]}>
                      {lowestContributor.pct}% of household
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Contribution % bars */}
            <View
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.cardTitle, { color: colors.mutedForeground }]}>
                CONTRIBUTION BREAKDOWN
              </Text>
              {memberContributions.filter((m) => m.paidTotal > 0).length === 0 ? (
                <Text style={[styles.emptyNote, { color: colors.mutedForeground }]}>
                  No expenses recorded yet
                </Text>
              ) : (
                memberContributions
                  .filter((m) => m.paidTotal > 0)
                  .sort((a, b) => b.pct - a.pct)
                  .map((m) => (
                    <View key={m.id} style={styles.contribItem}>
                      <View style={styles.contribRow}>
                        <View style={styles.contribLeft}>
                          <View
                            style={[
                              styles.contribAvatar,
                              { backgroundColor: colors.primary + "22" },
                            ]}
                          >
                            <Text
                              style={[styles.contribAvatarText, { color: colors.primary }]}
                            >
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
                            {
                              width: `${m.pct}%` as any,
                              backgroundColor: colors.primary,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.contribMeta, { color: colors.mutedForeground }]}>
                        {formatAmount(m.paidTotal)} paid total
                      </Text>
                    </View>
                  ))
              )}
            </View>
          </View>

          {/* ── By Category ──────────────────────────────── */}
          {sortedCategories.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
                By Category
              </Text>
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                {sortedCategories.map(([cat, amount]) => {
                  const catColor = getCategoryColor(cat as Category, colors as any);
                  const pct = (amount / maxCat) * 100;
                  return (
                    <View key={cat} style={styles.catItem}>
                      <View style={styles.catRow}>
                        <View
                          style={[styles.catDot, { backgroundColor: catColor }]}
                        />
                        <Text style={[styles.catName, { color: colors.foreground }]}>
                          {CATEGORY_LABELS[cat as Category]}
                        </Text>
                        <Text style={[styles.catAmt, { color: colors.foreground }]}>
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
                  );
                })}
              </View>
            </View>
          )}

          {/* ── Recent ───────────────────────────────────── */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
                {activePoolId
                  ? `${pools.find((p) => p.id === activePoolId)?.name} Expenses`
                  : "Recent"}
              </Text>
              {!activePoolId && (
                <TouchableOpacity onPress={() => router.push("/(tabs)/history")}>
                  <Text style={[styles.seeAll, { color: colors.primary }]}>
                    See all
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {recentFiltered.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <Feather name="inbox" size={32} color={colors.mutedForeground} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                  {activePoolId ? "No expenses in this pool" : "No expenses yet"}
                </Text>
                <Text style={[styles.emptySubText, { color: colors.mutedForeground }]}>
                  Tap + to add your first expense
                </Text>
              </View>
            ) : (
              recentFiltered.map((expense) => (
                <ExpenseCard
                  key={expense.id}
                  expense={expense}
                  onDelete={() => deleteExpense(expense.id)}
                />
              ))
            )}
          </View>
        </View>
      </Animated.ScrollView>

      {/* FAB */}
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
  scroll: {},

  /* Hero */
  hero: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  heroMonth: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  heroLabel: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    marginBottom: 10,
  },
  heroAmount: {
    color: "#FFFFFF",
    fontSize: 46,
    fontFamily: "Inter_700Bold",
    letterSpacing: -1,
    marginBottom: 4,
  },
  heroSub: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginBottom: 20,
  },
  memberBubbles: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  bubble: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.5)",
  },
  bubbleLetter: {
    color: "#FFFFFF",
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
  bubbleMore: { backgroundColor: "rgba(0,0,0,0.2)" },
  bubbleMoreText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontFamily: "Inter_700Bold",
  },

  /* Quick stats */
  statsRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 20,
    marginTop: -20,
    marginBottom: 4,
  },
  statCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    alignItems: "center",
    gap: 6,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  statValue: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },

  /* Content */
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },

  /* Pool pills */
  pillRow: {
    gap: 8,
    paddingRight: 20,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  pillText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },

  /* Section */
  section: { marginBottom: 28 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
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

  /* Insight mini cards row */
  insightRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
  },
  insightMini: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 3,
  },
  insightMiniHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 6,
  },
  insightMiniTag: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  insightMiniName: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  insightMiniAmt: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  insightMiniPct: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },

  /* General card */
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  cardTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },

  /* Contribution bars */
  contribItem: { gap: 5 },
  contribRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  contribLeft: {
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
  contribMeta: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },

  /* Category bars */
  catItem: { gap: 5 },
  catRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  catDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  catName: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  catAmt: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },

  /* Bars */
  barBg: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  bar: {
    height: 6,
    borderRadius: 3,
  },

  /* Empty */
  emptyNote: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    paddingVertical: 8,
  },
  emptyCard: {
    alignItems: "center",
    justifyContent: "center",
    padding: 36,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  emptyText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  emptySubText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },

  /* FAB */
  fab: {
    position: "absolute",
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    elevation: 8,
    shadowColor: "#E8600A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
  },
  fabInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
});
