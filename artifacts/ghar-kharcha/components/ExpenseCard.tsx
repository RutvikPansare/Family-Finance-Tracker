import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";
import type { Expense } from "@/context/AppContext";
import { CategoryIcon, CATEGORY_LABELS } from "@/components/CategoryIcon";
import { formatAmount, formatDate } from "@/utils/format";
import { useApp } from "@/context/AppContext";

interface ExpenseCardProps {
  expense: Expense;
  onDelete?: () => void;
  showDelete?: boolean;
}

export function ExpenseCard({ expense, onDelete, showDelete = true }: ExpenseCardProps) {
  const colors = useColors();
  const { getMemberName, getPoolName } = useApp();
  const scale = useRef(new Animated.Value(1)).current;

  const poolName = expense.poolId ? getPoolName(expense.poolId) : null;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.97, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start();
  };

  const handleDelete = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onDelete?.();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={handlePress}
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <CategoryIcon category={expense.category} size={20} />
        <View style={styles.content}>
          <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>
            {expense.title}
          </Text>
          <View style={styles.meta}>
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              {CATEGORY_LABELS[expense.category]}
            </Text>
            <View style={styles.dot} />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              {getMemberName(expense.paidBy)}
            </Text>
            <View style={styles.dot} />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              {formatDate(expense.date)}
            </Text>
          </View>
          <View style={styles.tags}>
            {poolName ? (
              <View
                style={[
                  styles.poolTag,
                  { backgroundColor: colors.secondary, borderColor: colors.border },
                ]}
              >
                <Feather name="layers" size={9} color={colors.primary} />
                <Text style={[styles.poolTagText, { color: colors.primary }]}>
                  {poolName}
                </Text>
              </View>
            ) : null}
            {expense.note ? (
              <Text
                style={[styles.note, { color: colors.mutedForeground }]}
                numberOfLines={1}
              >
                {expense.note}
              </Text>
            ) : null}
          </View>
        </View>
        <View style={styles.right}>
          <Text style={[styles.amount, { color: colors.foreground }]}>
            {formatAmount(expense.amount)}
          </Text>
          {showDelete && (
            <TouchableOpacity
              onPress={handleDelete}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.deleteBtn}
            >
              <Feather name="trash-2" size={14} color={colors.destructive} />
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
    marginBottom: 10,
  },
  content: { flex: 1, gap: 3 },
  title: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  metaText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#8B6A5680",
  },
  tags: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  poolTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
  },
  poolTagText: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
  },
  note: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    fontStyle: "italic",
  },
  right: {
    alignItems: "flex-end",
    gap: 6,
  },
  amount: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  deleteBtn: { padding: 2 },
});
