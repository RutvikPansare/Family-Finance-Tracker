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

  const totalAll = expenses.reduce((s, e) => s + e.amount, 0);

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

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={members}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: bottomPad + 40 },
        ]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            {/* Page header */}
            <View
              style={[
                styles.pageHeader,
                {
                  backgroundColor: colors.primary + "12",
                  paddingTop: topPad + 20,
                },
              ]}
            >
              <Text style={[styles.heading, { color: colors.foreground }]}>
                Members
              </Text>
              <Text style={[styles.subheading, { color: colors.mutedForeground }]}>
                {members.length} member{members.length !== 1 ? "s" : ""} · Tap role to change
              </Text>

              {/* Contribution totals row */}
              {totalAll > 0 && (
                <View style={styles.contribSummaryRow}>
                  {memberContributions
                    .filter((m) => m.paidTotal > 0)
                    .sort((a, b) => b.pct - a.pct)
                    .slice(0, 3)
                    .map((m) => (
                      <View
                        key={m.id}
                        style={[
                          styles.contribPill,
                          { backgroundColor: colors.card, borderColor: colors.border },
                        ]}
                      >
                        <View
                          style={[
                            styles.pillAvatar,
                            { backgroundColor: colors.primary + "22" },
                          ]}
                        >
                          <Text style={[styles.pillAvatarText, { color: colors.primary }]}>
                            {m.avatar}
                          </Text>
                        </View>
                        <View>
                          <Text style={[styles.pillName, { color: colors.foreground }]}>
                            {m.name}
                          </Text>
                          <Text style={[styles.pillPct, { color: colors.primary }]}>
                            {m.pct}%
                          </Text>
                        </View>
                      </View>
                    ))}
                </View>
              )}
            </View>

            {/* Contribution breakdown card */}
            {totalAll > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
                  Who Paid What
                </Text>
                <View
                  style={[
                    styles.card,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  {memberContributions
                    .filter((m) => m.paidTotal > 0)
                    .sort((a, b) => b.pct - a.pct)
                    .map((m) => (
                      <View key={m.id} style={styles.barItem}>
                        <View style={styles.barLabelRow}>
                          <Text style={[styles.barName, { color: colors.foreground }]}>
                            {m.name}
                          </Text>
                          <Text style={[styles.barMeta, { color: colors.mutedForeground }]}>
                            {formatAmount(m.paidTotal)} · {m.pct}%
                          </Text>
                        </View>
                        <View
                          style={[styles.barBg, { backgroundColor: colors.muted }]}
                        >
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
                      </View>
                    ))}
                </View>
              </View>
            )}

            <Text style={[styles.sectionTitle, { color: colors.foreground, paddingHorizontal: 20 }]}>
              Household
            </Text>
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
              {/* Avatar */}
              <View
                style={[styles.avatar, { backgroundColor: colors.primary + "18" }]}
              >
                <Text style={[styles.avatarText, { color: colors.primary }]}>
                  {item.avatar}
                </Text>
              </View>

              {/* Info */}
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
                <Text style={[styles.memberMeta, { color: colors.mutedForeground }]}>
                  {formatAmount(total)} paid
                  {contrib && contrib.pct > 0 ? ` · ${contrib.pct}%` : ""}
                </Text>
              </View>

              {/* Remove */}
              {members.length > 1 && (
                <TouchableOpacity
                  onPress={() => handleRemove(item.id, item.name)}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  style={[styles.removeBtn, { backgroundColor: colors.destructive + "12" }]}
                >
                  <Feather name="user-minus" size={16} color={colors.destructive} />
                </TouchableOpacity>
              )}
            </View>
          );
        }}
        ListFooterComponent={
          <View style={styles.footer}>
            {/* Add member section */}
            {adding ? (
              <View
                style={[
                  styles.formCard,
                  { backgroundColor: colors.card, borderColor: colors.primary },
                ]}
              >
                <Text style={[styles.formTitle, { color: colors.foreground }]}>
                  New Member
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.foreground,
                    },
                  ]}
                  value={newName}
                  onChangeText={setNewName}
                  placeholder="Name..."
                  placeholderTextColor={colors.mutedForeground}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={handleAdd}
                />
                <Text style={[styles.formLabel, { color: colors.mutedForeground }]}>
                  ROLE
                </Text>
                <View style={styles.roleGrid}>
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
                            newRole === role ? ROLE_TEXT[role] + "50" : "transparent",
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
                <View style={styles.formActions}>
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
                    style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
                    disabled={!newName.trim()}
                  >
                    <Text style={[styles.confirmText, { color: colors.primaryForeground }]}>
                      Add Member
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => setAdding(true)}
                style={[
                  styles.dashedBtn,
                  { borderColor: colors.primary, backgroundColor: colors.primary + "08" },
                ]}
                activeOpacity={0.7}
              >
                <Feather name="user-plus" size={18} color={colors.primary} />
                <Text style={[styles.dashedBtnText, { color: colors.primary }]}>
                  Add Member
                </Text>
              </TouchableOpacity>
            )}

            {/* Pools section */}
            <View style={styles.poolsSection}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
                Pools
              </Text>
              <Text style={[styles.poolsDesc, { color: colors.mutedForeground }]}>
                Group expenses by context — trips, events, categories
              </Text>
              <View style={styles.poolTagsRow}>
                {pools.map((p) => (
                  <View
                    key={p.id}
                    style={[
                      styles.poolTag,
                      { backgroundColor: colors.secondary, borderColor: colors.border },
                    ]}
                  >
                    <Feather name="layers" size={12} color={colors.primary} />
                    <Text style={[styles.poolTagText, { color: colors.primary }]}>
                      {p.name}
                    </Text>
                  </View>
                ))}
              </View>
              {addingPool ? (
                <View
                  style={[
                    styles.formCard,
                    { backgroundColor: colors.card, borderColor: colors.primary },
                  ]}
                >
                  <Text style={[styles.formTitle, { color: colors.foreground }]}>
                    New Pool
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                        color: colors.foreground,
                      },
                    ]}
                    value={newPoolName}
                    onChangeText={setNewPoolName}
                    placeholder="e.g. Trip to Goa, Wedding, Medical..."
                    placeholderTextColor={colors.mutedForeground}
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={handleAddPool}
                  />
                  <View style={styles.formActions}>
                    <TouchableOpacity
                      onPress={() => {
                        setAddingPool(false);
                        setNewPoolName("");
                      }}
                      style={[styles.cancelBtn, { borderColor: colors.border }]}
                    >
                      <Text
                        style={[styles.cancelText, { color: colors.mutedForeground }]}
                      >
                        Cancel
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleAddPool}
                      style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
                      disabled={!newPoolName.trim()}
                    >
                      <Text
                        style={[
                          styles.confirmText,
                          { color: colors.primaryForeground },
                        ]}
                      >
                        Create Pool
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  onPress={() => setAddingPool(true)}
                  style={[
                    styles.dashedBtn,
                    { borderColor: colors.primary, backgroundColor: colors.primary + "08" },
                  ]}
                  activeOpacity={0.7}
                >
                  <Feather name="layers" size={18} color={colors.primary} />
                  <Text style={[styles.dashedBtnText, { color: colors.primary }]}>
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
  list: {},

  /* Page header */
  pageHeader: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    marginBottom: 24,
  },
  heading: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    marginBottom: 4,
  },
  subheading: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginBottom: 20,
  },
  contribSummaryRow: {
    flexDirection: "row",
    gap: 10,
  },
  contribPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  pillAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  pillAvatarText: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
  },
  pillName: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  pillPct: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },

  /* Section */
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    marginBottom: 12,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  barItem: { gap: 6 },
  barLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  barName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  barMeta: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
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

  /* Member card */
  memberCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  memberInfo: { flex: 1, gap: 5 },
  memberName: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
  },
  roleText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  memberMeta: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  removeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },

  /* Footer / forms */
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  formCard: {
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 16,
    gap: 12,
    marginBottom: 12,
  },
  formTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  formLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 13,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  roleGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  roleChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  roleChipText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  formActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    padding: 13,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
  },
  cancelText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  confirmBtn: {
    flex: 1,
    padding: 13,
    borderRadius: 12,
    alignItems: "center",
  },
  confirmText: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
  dashedBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: "dashed",
    marginBottom: 12,
  },
  dashedBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },

  /* Pools */
  poolsSection: { paddingTop: 16 },
  poolsDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: -8,
    marginBottom: 14,
  },
  poolTagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  poolTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  poolTagText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
});
