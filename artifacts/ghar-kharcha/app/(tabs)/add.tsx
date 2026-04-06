import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useApp } from "@/context/AppContext";
import { ALL_CATEGORIES, CATEGORY_LABELS } from "@/components/CategoryIcon";
import type { Category } from "@/context/AppContext";

export default function AddExpenseScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addExpense, members, pools } = useApp();
  const amountRef = useRef<TextInput>(null);

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<Category>("groceries");
  const [paidBy, setPaidBy] = useState(members[0]?.id ?? "");
  const [poolId, setPoolId] = useState(pools[0]?.id ?? "");
  const [note, setNote] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handleAdd = () => {
    if (!title.trim()) {
      Alert.alert("Missing title", "Please enter a title for this expense.");
      return;
    }
    const parsed = parseFloat(amount.replace(/,/g, ""));
    if (!amount || isNaN(parsed) || parsed <= 0) {
      Alert.alert("Invalid amount", "Please enter a valid amount.");
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    addExpense({
      title: title.trim(),
      amount: parsed,
      category,
      paidBy,
      poolId: poolId || undefined,
      date: new Date().toISOString(),
      note: note.trim() || undefined,
    });
    router.replace("/(tabs)/");
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: topPad + 16, paddingBottom: bottomPad + 40 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Text style={[styles.heading, { color: colors.foreground }]}>
          Add Expense
        </Text>

        {/* Large amount input — fintech style */}
        <View
          style={[
            styles.amountBlock,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.rupeeSign, { color: colors.mutedForeground }]}>₹</Text>
          <TextInput
            ref={amountRef}
            style={[styles.amountInput, { color: colors.foreground }]}
            value={amount}
            onChangeText={setAmount}
            placeholder="0"
            placeholderTextColor={colors.muted}
            keyboardType="numeric"
            returnKeyType="done"
            autoFocus
          />
        </View>

        {/* Title */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>
            TITLE
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                color: colors.foreground,
              },
            ]}
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Monthly groceries, Electricity..."
            placeholderTextColor={colors.mutedForeground}
            returnKeyType="next"
          />
        </View>

        {/* Category */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>
            CATEGORY
          </Text>
          <View style={styles.chipGrid}>
            {ALL_CATEGORIES.map((cat) => {
              const selected = category === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setCategory(cat);
                  }}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor: selected ? colors.primary : colors.card,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      { color: selected ? colors.primaryForeground : colors.mutedForeground },
                    ]}
                  >
                    {CATEGORY_LABELS[cat]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Pool picker */}
        {pools.length > 0 && (
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>
              POOL
            </Text>
            <View style={styles.chipRow}>
              {pools.map((p) => {
                const selected = poolId === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setPoolId(p.id);
                    }}
                    style={[
                      styles.memberChip,
                      {
                        backgroundColor: selected ? colors.primary : colors.card,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                    activeOpacity={0.7}
                  >
                    <Feather
                      name="layers"
                      size={13}
                      color={selected ? colors.primaryForeground : colors.mutedForeground}
                    />
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: selected
                            ? colors.primaryForeground
                            : colors.foreground,
                        },
                      ]}
                    >
                      {p.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Paid By */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>
            PAID BY
          </Text>
          <View style={styles.chipRow}>
            {members.map((m) => {
              const selected = paidBy === m.id;
              return (
                <TouchableOpacity
                  key={m.id}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setPaidBy(m.id);
                  }}
                  style={[
                    styles.memberChip,
                    {
                      backgroundColor: selected ? colors.primary : colors.card,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.chipAvatar,
                      {
                        backgroundColor: selected
                          ? "rgba(255,255,255,0.25)"
                          : colors.muted,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipAvatarText,
                        {
                          color: selected
                            ? colors.primaryForeground
                            : colors.foreground,
                        },
                      ]}
                    >
                      {m.avatar}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color: selected
                          ? colors.primaryForeground
                          : colors.foreground,
                      },
                    ]}
                  >
                    {m.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Note */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>
            NOTE (OPTIONAL)
          </Text>
          <TextInput
            style={[
              styles.input,
              styles.noteInput,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                color: colors.foreground,
              },
            ]}
            value={note}
            onChangeText={setNote}
            placeholder="Any additional details..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>

        {/* Submit button */}
        <TouchableOpacity
          style={[styles.submitBtn, { backgroundColor: colors.primary }]}
          onPress={handleAdd}
          activeOpacity={0.85}
        >
          <Feather name="check-circle" size={20} color={colors.primaryForeground} />
          <Text style={[styles.submitText, { color: colors.primaryForeground }]}>
            Add Expense
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20 },

  heading: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    marginBottom: 24,
  },

  /* Amount block */
  amountBlock: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginBottom: 24,
  },
  rupeeSign: {
    fontSize: 36,
    fontFamily: "Inter_300Light",
    marginRight: 8,
    marginTop: 4,
  },
  amountInput: {
    flex: 1,
    fontSize: 52,
    fontFamily: "Inter_700Bold",
    letterSpacing: -1,
    paddingVertical: 8,
  },

  /* Field */
  field: { marginBottom: 22 },
  label: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  noteInput: {
    minHeight: 80,
    paddingTop: 14,
  },

  /* Category chips (compact grid) */
  chipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 22,
    borderWidth: 1.5,
  },
  catChipText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },

  /* Member/pool chips */
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  memberChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1.5,
  },
  chipAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  chipAvatarText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
  },
  chipText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },

  /* Submit */
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 18,
    borderRadius: 18,
    marginTop: 8,
  },
  submitText: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
  },
});
