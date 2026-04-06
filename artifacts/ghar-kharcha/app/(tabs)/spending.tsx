import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, { Circle, G, Path, Text as SvgText } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import { CATEGORY_LABELS, getCategoryColor } from "@/components/CategoryIcon";
import { formatAmount } from "@/utils/format";
import type { Category } from "@/context/AppContext";

type Period = "weekly" | "monthly";

const PIE_SIZE = 220;
const CX = PIE_SIZE / 2;
const CY = PIE_SIZE / 2;
const R = 88;
const INNER_R = 52;

function polarToCartesian(cx: number, cy: number, r: number, angle: number) {
  return {
    x: cx + r * Math.cos(angle),
    y: cy + r * Math.sin(angle),
  };
}

function donutSlicePath(
  cx: number,
  cy: number,
  r: number,
  innerR: number,
  startAngle: number,
  endAngle: number
): string {
  const p1 = polarToCartesian(cx, cy, r, startAngle);
  const p2 = polarToCartesian(cx, cy, r, endAngle);
  const p3 = polarToCartesian(cx, cy, innerR, endAngle);
  const p4 = polarToCartesian(cx, cy, innerR, startAngle);
  const large = endAngle - startAngle > Math.PI ? 1 : 0;
  return [
    `M ${p1.x} ${p1.y}`,
    `A ${r} ${r} 0 ${large} 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${innerR} ${innerR} 0 ${large} 0 ${p4.x} ${p4.y}`,
    "Z",
  ].join(" ");
}

interface Slice {
  category: string;
  amount: number;
  pct: number;
  color: string;
  path: string;
}

function buildSlices(
  data: { category: string; amount: number }[],
  total: number,
  colorsObj: any
): Slice[] {
  let angle = -Math.PI / 2;
  return data.map((d) => {
    const sweep = (d.amount / total) * 2 * Math.PI;
    const endAngle = angle + sweep;
    const color = getCategoryColor(d.category as Category, colorsObj);
    const path = donutSlicePath(CX, CY, R, INNER_R, angle, endAngle);
    angle = endAngle;
    return { ...d, pct: Math.round((d.amount / total) * 100), color, path };
  });
}

export default function SpendingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { expenses } = useApp();
  const [period, setPeriod] = useState<Period>("monthly");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const now = new Date();

  const filtered = useMemo(() => {
    if (period === "monthly") {
      return expenses.filter((e) => {
        const d = new Date(e.date);
        return (
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear()
        );
      });
    }
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return expenses.filter((e) => new Date(e.date) >= weekAgo);
  }, [expenses, period, now]);

  const total = useMemo(
    () => filtered.reduce((s, e) => s + e.amount, 0),
    [filtered]
  );

  const categoryData = useMemo(() => {
    const map = filtered.reduce<Record<string, number>>((acc, e) => {
      acc[e.category] = (acc[e.category] ?? 0) + e.amount;
      return acc;
    }, {});
    return Object.entries(map)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [filtered]);

  const slices = useMemo(
    () => (total > 0 ? buildSlices(categoryData, total, colors) : []),
    [categoryData, total, colors]
  );

  const dailyAvg = useMemo(() => {
    if (filtered.length === 0) return 0;
    const days = period === "weekly" ? 7 : now.getDate();
    return Math.round(total / days);
  }, [filtered, total, period, now]);

  const topCategory = categoryData[0] ?? null;

  const periodLabel =
    period === "monthly"
      ? now.toLocaleString("default", { month: "long", year: "numeric" })
      : "Last 7 Days";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: topPad + 20, paddingBottom: bottomPad + 110 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.heading, { color: colors.foreground }]}>
            Spending
          </Text>
          <Text style={[styles.subheading, { color: colors.mutedForeground }]}>
            {periodLabel}
          </Text>
        </View>

        {/* Period toggle */}
        <View
          style={[
            styles.toggleRow,
            { backgroundColor: colors.muted, borderColor: colors.border },
          ]}
        >
          {(["weekly", "monthly"] as Period[]).map((p) => (
            <TouchableOpacity
              key={p}
              onPress={() => setPeriod(p)}
              style={[
                styles.toggleBtn,
                period === p && {
                  backgroundColor: colors.card,
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 1 },
                  shadowOpacity: 0.08,
                  shadowRadius: 4,
                  elevation: 2,
                },
              ]}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.toggleText,
                  {
                    color:
                      period === p ? colors.foreground : colors.mutedForeground,
                    fontFamily:
                      period === p ? "Inter_700Bold" : "Inter_400Regular",
                  },
                ]}
              >
                {p === "weekly" ? "Weekly" : "Monthly"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Summary cards */}
        <View style={styles.summaryRow}>
          <View
            style={[
              styles.summaryCard,
              { backgroundColor: colors.primary, flex: 2 },
            ]}
          >
            <Text style={styles.summaryCardLabel}>Total Spent</Text>
            <Text style={styles.summaryCardValue}>{formatAmount(total)}</Text>
            <Text style={styles.summaryCardSub}>
              {filtered.length} expense{filtered.length !== 1 ? "s" : ""}
            </Text>
          </View>
          <View
            style={[
              styles.summaryCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                flex: 1,
              },
            ]}
          >
            <Text style={[styles.summaryCardLabel, { color: colors.mutedForeground }]}>
              Daily Avg
            </Text>
            <Text style={[styles.summaryCardValue, { color: colors.foreground, fontSize: 20 }]}>
              {formatAmount(dailyAvg)}
            </Text>
            <Text style={[styles.summaryCardSub, { color: colors.mutedForeground }]}>
              /day
            </Text>
          </View>
        </View>

        {/* Pie chart */}
        {total > 0 ? (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              By Category
            </Text>
            <View
              style={[
                styles.chartCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              {/* SVG Donut */}
              <View style={styles.pieWrapper}>
                <Svg width={PIE_SIZE} height={PIE_SIZE}>
                  <G>
                    {slices.map((s, i) => (
                      <Path key={i} d={s.path} fill={s.color} />
                    ))}
                    {/* Center hole background */}
                    <Circle
                      cx={CX}
                      cy={CY}
                      r={INNER_R - 2}
                      fill={colors.card}
                    />
                  </G>
                  {/* Center text */}
                  <SvgText
                    x={CX}
                    y={CY - 8}
                    textAnchor="middle"
                    fill={colors.foreground}
                    fontSize="13"
                    fontWeight="700"
                  >
                    {formatAmount(total)}
                  </SvgText>
                  <SvgText
                    x={CX}
                    y={CY + 10}
                    textAnchor="middle"
                    fill={colors.mutedForeground}
                    fontSize="11"
                  >
                    {period === "weekly" ? "this week" : "this month"}
                  </SvgText>
                </Svg>
              </View>

              {/* Legend */}
              <View style={styles.legend}>
                {slices.map((s) => (
                  <View key={s.category} style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: s.color }]} />
                    <Text style={[styles.legendLabel, { color: colors.foreground }]}>
                      {CATEGORY_LABELS[s.category as Category]}
                    </Text>
                    <View style={styles.legendSpacer} />
                    <Text style={[styles.legendPct, { color: colors.mutedForeground }]}>
                      {s.pct}%
                    </Text>
                    <Text style={[styles.legendAmt, { color: colors.foreground }]}>
                      {formatAmount(s.amount)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        ) : (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Feather name="pie-chart" size={36} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              No spending {period === "weekly" ? "this week" : "this month"}
            </Text>
            <Text style={[styles.emptySubText, { color: colors.mutedForeground }]}>
              Add an expense to see your breakdown
            </Text>
          </View>
        )}

        {/* Highlights row */}
        {total > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              Highlights
            </Text>
            <View style={styles.highlightRow}>
              {topCategory && (
                <View
                  style={[
                    styles.highlightCard,
                    {
                      backgroundColor:
                        getCategoryColor(topCategory.category as Category, colors) + "18",
                      borderColor:
                        getCategoryColor(topCategory.category as Category, colors) + "40",
                    },
                  ]}
                >
                  <View style={styles.highlightIcon}>
                    <Feather
                      name="trending-up"
                      size={16}
                      color={getCategoryColor(topCategory.category as Category, colors)}
                    />
                  </View>
                  <Text
                    style={[
                      styles.highlightTag,
                      {
                        color: getCategoryColor(
                          topCategory.category as Category,
                          colors
                        ),
                      },
                    ]}
                  >
                    TOP CATEGORY
                  </Text>
                  <Text style={[styles.highlightName, { color: colors.foreground }]}>
                    {CATEGORY_LABELS[topCategory.category as Category]}
                  </Text>
                  <Text
                    style={[
                      styles.highlightAmt,
                      {
                        color: getCategoryColor(
                          topCategory.category as Category,
                          colors
                        ),
                      },
                    ]}
                  >
                    {formatAmount(topCategory.amount)}
                  </Text>
                  <Text style={[styles.highlightPct, { color: colors.mutedForeground }]}>
                    {Math.round((topCategory.amount / total) * 100)}% of total
                  </Text>
                </View>
              )}
              <View
                style={[
                  styles.highlightCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <View style={styles.highlightIcon}>
                  <Feather name="calendar" size={16} color={colors.primary} />
                </View>
                <Text style={[styles.highlightTag, { color: colors.primary }]}>
                  {period === "weekly" ? "7 DAYS" : "THIS MONTH"}
                </Text>
                <Text style={[styles.highlightName, { color: colors.foreground }]}>
                  {categoryData.length} categor{categoryData.length !== 1 ? "ies" : "y"}
                </Text>
                <Text style={[styles.highlightAmt, { color: colors.foreground }]}>
                  {formatAmount(total)}
                </Text>
                <Text style={[styles.highlightPct, { color: colors.mutedForeground }]}>
                  {formatAmount(dailyAvg)} avg / day
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Bar breakdown */}
        {total > 0 && categoryData.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              Breakdown
            </Text>
            <View
              style={[
                styles.breakdownCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              {categoryData.map((d) => {
                const color = getCategoryColor(d.category as Category, colors);
                const pct = (d.amount / (categoryData[0]?.amount ?? 1)) * 100;
                return (
                  <View key={d.category} style={styles.breakdownItem}>
                    <View style={styles.breakdownLabelRow}>
                      <View style={[styles.breakdownDot, { backgroundColor: color }]} />
                      <Text
                        style={[styles.breakdownName, { color: colors.foreground }]}
                      >
                        {CATEGORY_LABELS[d.category as Category]}
                      </Text>
                      <Text
                        style={[styles.breakdownAmt, { color: colors.foreground }]}
                      >
                        {formatAmount(d.amount)}
                      </Text>
                    </View>
                    <View style={[styles.barBg, { backgroundColor: colors.muted }]}>
                      <View
                        style={[
                          styles.bar,
                          { width: `${pct}%` as any, backgroundColor: color },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20 },

  header: { marginBottom: 20 },
  heading: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    marginBottom: 4,
  },
  subheading: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },

  /* Period toggle */
  toggleRow: {
    flexDirection: "row",
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  toggleText: {
    fontSize: 15,
  },

  /* Summary */
  summaryRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 28,
  },
  summaryCard: {
    borderRadius: 18,
    padding: 18,
    gap: 4,
  },
  summaryCardLabel: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  summaryCardValue: {
    color: "#FFFFFF",
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  summaryCardSub: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },

  /* Section */
  section: { marginBottom: 28 },
  sectionTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    marginBottom: 14,
  },

  /* Pie chart card */
  chartCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  pieWrapper: {
    marginBottom: 16,
  },

  /* Legend */
  legend: {
    width: "100%",
    gap: 10,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  legendSpacer: { flex: 1 },
  legendPct: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    minWidth: 32,
    textAlign: "right",
  },
  legendAmt: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    minWidth: 72,
    textAlign: "right",
  },

  /* Empty */
  emptyCard: {
    alignItems: "center",
    justifyContent: "center",
    padding: 44,
    borderRadius: 20,
    borderWidth: 1,
    gap: 10,
    marginBottom: 28,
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

  /* Highlights */
  highlightRow: {
    flexDirection: "row",
    gap: 12,
  },
  highlightCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 3,
  },
  highlightIcon: {
    marginBottom: 6,
  },
  highlightTag: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.8,
  },
  highlightName: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    marginTop: 2,
  },
  highlightAmt: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  highlightPct: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },

  /* Breakdown */
  breakdownCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  breakdownItem: { gap: 6 },
  breakdownLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  breakdownDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  breakdownName: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  breakdownAmt: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
  barBg: {
    height: 7,
    borderRadius: 4,
    overflow: "hidden",
  },
  bar: {
    height: 7,
    borderRadius: 4,
  },
});
