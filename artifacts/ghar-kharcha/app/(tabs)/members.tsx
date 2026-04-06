import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import {
  useApp,
  ROLE_LABELS,
  ROLE_BG,
  ROLE_TEXT,
  nextRole,
  type MemberRole,
} from "@/context/AppContext";
import { formatAmount } from "@/utils/format";

const ALL_ROLES: MemberRole[] = [
  "primary_earner",
  "household_manager",
  "contributor",
  "dependent",
];

export default function MembersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    members,
    addMember,
    removeMember,
    updateMemberRole,
    expenses,
    memberContributions,
    pools,
    addPool,
  } = useApp();

  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState<MemberRole>("contributor");
  const [adding, setAdding] = useState(false);
  const [addingPool, setAddingPool] = useState(false);
  const [newPoolName, setNewPoolName] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const getMemberTotal = (id: string) =>
    expenses.reduce((sum, e) => (e.paidBy === id ? sum + e.amount : sum), 0);

  const handleAdd = () => {
    if (!newName.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    addMember(newName.trim(), newRole);
    setNewName("");
    setNewRole("contributor");
    setAdding(false);
  };

  const handleRemove = (id: string, name: string) => {
    Alert.alert(
      "Remove Member",
      `Remove ${name} from household? Their expenses will remain.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            removeMember(id);
          },
        },
      ]
    );
  };

  const handleCycleRole = (id: string, currentRole: MemberRole) => {
    Haptics.selectionAsync();
    updateMemberRole(id, nextRole(currentRole));
  };

  const handleAddPool = () => {
    if (!newPoolName.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    addPool(newPoolName.trim());
    setNewPoolName("");
    setAddingPool(false);
  };

  const totalAll = expenses.reduce((s, e) => s + e.amount, 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={members}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.list,
          { paddingTop: topPad + 16, paddingBottom: bottomPad + 40 },
        ]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <Text style={[styles.heading, { color: colors.foreground }]}>Members</Text>
            <Text style={[styles.subheading, { color: colors.mutedForeground }]}>
              {members.length} member{members.length !== 1 ? "s" : ""} in your household
            </Text>

            {/* Insights: contribution % */}
            {totalAll > 0 && (
              <View
                style={[
                  styles.insightsCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.insightsTitle, { color: colors.mutedForeground }]}>
                  CONTRIBUTION BREAKDOWN
                </Text>
                {memberContributions
                  .filter((m) => m.paidTotal > 0)
                  .sort((a, b) => b.pct - a.pct)
                  .map((m) => (
                    <View key={m.id} style={styles.contribRow}>
                      <View style={styles.contribLabelRow}>
                        <Text style={[styles.contribName, { color: colors.foreground }]}>
                          {m.name}
                        </Text>
                        <Text style={[styles.contribAmt, { color: colors.mutedForeground }]}>
                          {formatAmount(m.paidTotal)} · {m.pct}%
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
                        {m.name} paid {m.pct}% of all expenses
                      </Text>
                    </View>
                  ))}
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const total = getMemberTotal(item.id);
          const contrib = memberContributions.find((c) => c.id === item.id);
          return (
            <View
              style={[
                styles.memberCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.avatar,
                  { backgroundColor: colors.primary + "22" },
                ]}
              >
                <Text style={[styles.avatarText, { color: colors.primary }]}>
                  {item.avatar}
                </Text>
              </View>
              <View style={styles.memberInfo}>
                <Text style={[styles.memberName, { color: colors.foreground }]}>
                  {item.name}
                </Text>
                <TouchableOpacity
                  onPress={() => handleCycleRole(item.id, item.role)}
                  activeOpacity={0.7}
                  style={[
                    styles.roleBadge,
                    { backgroundColor: ROLE_BG[item.role] },
                  ]}
                >
                  <Text style={[styles.roleText, { color: ROLE_TEXT[item.role] }]}>
                    {ROLE_LABELS[item.role]}
                  </Text>
                  <Feather name="refresh-cw" size={9} color={ROLE_TEXT[item.role]} />
                </TouchableOpacity>
                <Text style={[styles.memberTotal, { color: colors.mutedForeground }]}>
                  Paid {formatAmount(total)} total
                  {contrib && contrib.pct > 0 ? ` · ${contrib.pct}% of household` : ""}
                </Text>
              </View>
              {members.length > 1 && (
                <TouchableOpacity
                  onPress={() => handleRemove(item.id, item.name)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Feather name="user-minus" size={18} color={colors.destructive} />
                </TouchableOpacity>
              )}
            </View>
          );
        }}
        ListFooterComponent={
          <View>
            {/* Add member */}
            <View style={styles.addSection}>
              {adding ? (
                <View
                  style={[
                    styles.addForm,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <TextInput
                    style={[
                      styles.addInput,
                      { color: colors.foreground, borderColor: colors.border },
                    ]}
                    value={newName}
                    onChangeText={setNewName}
                    placeholder="Member name..."
                    placeholderTextColor={colors.mutedForeground}
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={handleAdd}
                  />
                  {/* Role picker */}
                  <View style={styles.rolePickerRow}>
                    {ALL_ROLES.map((role) => (
                      <TouchableOpacity
                        key={role}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setNewRole(role);
                        }}
                        style={[
                          styles.roleChip,
                          {
                            backgroundColor:
                              newRole === role ? ROLE_BG[role] : colors.muted,
                            borderColor:
                              newRole === role ? ROLE_TEXT[role] + "60" : colors.border,
                          },
                        ]}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.roleChipText,
                            {
                              color:
                                newRole === role
                                  ? ROLE_TEXT[role]
                                  : colors.mutedForeground,
                            },
                          ]}
                        >
                          {ROLE_LABELS[role]}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <View style={styles.addActions}>
                    <TouchableOpacity
                      onPress={() => {
                        setAdding(false);
                        setNewName("");
                        setNewRole("contributor");
                      }}
                      style={[styles.cancelBtn, { borderColor: colors.border }]}
                    >
                      <Text style={[styles.cancelText, { color: colors.mutedForeground }]}>
                        Cancel
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleAdd}
                      style={[
                        styles.confirmBtn,
                        { backgroundColor: colors.primary },
                      ]}
                      disabled={!newName.trim()}
                    >
                      <Text style={[styles.confirmText, { color: colors.primaryForeground }]}>
                        Add
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  onPress={() => setAdding(true)}
                  style={[
                    styles.addBtn,
                    { borderColor: colors.primary, backgroundColor: colors.secondary },
                  ]}
                  activeOpacity={0.7}
                >
                  <Feather name="user-plus" size={18} color={colors.primary} />
                  <Text style={[styles.addBtnText, { color: colors.primary }]}>
                    Add Member
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Pools section */}
            <View style={styles.poolsSection}>
              <Text style={[styles.poolsHeading, { color: colors.foreground }]}>
                Pools
              </Text>
              <Text style={[styles.poolsSubheading, { color: colors.mutedForeground }]}>
                Contexts for grouping expenses
              </Text>
              <View style={styles.poolChips}>
                {pools.map((p) => (
                  <View
                    key={p.id}
                    style={[
                      styles.poolChip,
                      { backgroundColor: colors.secondary, borderColor: colors.border },
                    ]}
                  >
                    <Feather name="layers" size={12} color={colors.primary} />
                    <Text style={[styles.poolChipText, { color: colors.primary }]}>
                      {p.name}
                    </Text>
                  </View>
                ))}
              </View>
              {addingPool ? (
                <View
                  style={[
                    styles.addForm,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <TextInput
                    style={[
                      styles.addInput,
                      { color: colors.foreground, borderColor: colors.border },
                    ]}
                    value={newPoolName}
                    onChangeText={setNewPoolName}
                    placeholder="e.g. Trip, Wedding, Medical..."
                    placeholderTextColor={colors.mutedForeground}
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={handleAddPool}
                  />
                  <View style={styles.addActions}>
                    <TouchableOpacity
                      onPress={() => {
                        setAddingPool(false);
                        setNewPoolName("");
                      }}
                      style={[styles.cancelBtn, { borderColor: colors.border }]}
                    >
                      <Text style={[styles.cancelText, { color: colors.mutedForeground }]}>
                        Cancel
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleAddPool}
                      style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
                      disabled={!newPoolName.trim()}
                    >
                      <Text style={[styles.confirmText, { color: colors.primaryForeground }]}>
                        Create
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  onPress={() => setAddingPool(true)}
                  style={[
                    styles.addBtn,
                    { borderColor: colors.primary, backgroundColor: colors.secondary },
                  ]}
                  activeOpacity={0.7}
                >
                  <Feather name="layers" size={18} color={colors.primary} />
                  <Text style={[styles.addBtnText, { color: colors.primary }]}>
                    New Pool
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { paddingHorizontal: 20 },
  heading: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    marginBottom: 4,
  },
  subheading: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginBottom: 20,
  },
  insightsCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginBottom: 20,
    gap: 12,
  },
  insightsTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  contribRow: { gap: 4 },
  contribLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  contribName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  contribAmt: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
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
  memberCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
    gap: 14,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  memberInfo: { flex: 1, gap: 4 },
  memberName: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  roleText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  memberTotal: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  addSection: { marginTop: 4, marginBottom: 28 },
  poolsSection: { marginBottom: 40 },
  poolsHeading: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    marginBottom: 4,
  },
  poolsSubheading: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginBottom: 14,
  },
  poolChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  poolChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  poolChipText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: "dashed",
  },
  addBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  addForm: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 14,
  },
  addInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  rolePickerRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  roleChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  roleChipText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  addActions: {
    flexDirection: "row",
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
  },
  cancelText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  confirmBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  confirmText: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
});
