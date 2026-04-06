import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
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
import { ALL_CATEGORIES, CATEGORY_LABELS, CategoryIcon } from "@/components/CategoryIcon";
import type { Category } from "@/context/AppContext";

export default function AddExpenseScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addExpense, members, pools } = useApp();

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

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.card,
      borderColor: colors.border,
      color: colors.foreground,
    },
  ];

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
        <Text style={[styles.heading, { color: colors.foreground }]}>Add Expense</Text>

        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Title</Text>
          <TextInput
            style={inputStyle}
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Monthly groceries"
            placeholderTextColor={colors.mutedForeground}
            returnKeyType="next"
          />
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Amount (₹)</Text>
          <TextInput
            style={inputStyle}
            value={amount}
            onChangeText={setAmount}
            placeholder="0"
            placeholderTextColor={colors.mutedForeground}
            keyboardType="numeric"
            returnKeyType="done"
          />
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Category</Text>
          <View style={styles.grid}>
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
                      backgroundColor: selected ? colors.primary + "18" : colors.card,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                  activeOpacity={0.7}
                >
                  <CategoryIcon category={cat} size={14} />
                  <Text
                    style={[
                      styles.catChipText,
                      { color: selected ? colors.primary : colors.mutedForeground },
                    ]}
                  >
                    {CATEGORY_LABELS[cat]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Pool selector */}
        {pools.length > 0 && (
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Pool</Text>
            <View style={styles.memberRow}>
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
                        styles.memberChipText,
                        { color: selected ? colors.primaryForeground : colors.foreground },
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

        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Paid By</Text>
          <View style={styles.memberRow}>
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
                      styles.memberAvatar,
                      {
                        backgroundColor: selected
                          ? colors.primaryForeground + "33"
                          : colors.muted,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.memberAvatarText,
                        { color: selected ? colors.primaryForeground : colors.foreground },
                      ]}
                    >
                      {m.avatar}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.memberChipText,
                      { color: selected ? colors.primaryForeground : colors.foreground },
                    ]}
                  >
                    {m.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>
            Note (optional)
          </Text>
          <TextInput
            style={[inputStyle, styles.noteInput]}
            value={note}
            onChangeText={setNote}
            placeholder="Any additional details..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>

        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={handleAdd}
          activeOpacity={0.85}
        >
          <Feather name="check" size={20} color={colors.primaryForeground} />
          <Text style={[styles.addBtnText, { color: colors.primaryForeground }]}>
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
  field: { marginBottom: 20 },
  label: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  noteInput: {
    minHeight: 80,
    paddingTop: 14,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  catChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  catChipText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  memberRow: {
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
  memberAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  memberAvatarText: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
  },
  memberChipText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 18,
    borderRadius: 16,
    marginTop: 8,
  },
  addBtnText: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
  },
});
