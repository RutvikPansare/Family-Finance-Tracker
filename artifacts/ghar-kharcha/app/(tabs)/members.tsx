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
import { useApp } from "@/context/AppContext";
import { formatAmount } from "@/utils/format";

export default function MembersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { members, addMember, removeMember, expenses } = useApp();
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const getMemberTotal = (id: string) =>
    expenses.reduce((sum, e) => (e.paidBy === id ? sum + e.amount : sum), 0);

  const handleAdd = () => {
    if (!newName.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    addMember(newName.trim());
    setNewName("");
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
            <Text style={[styles.heading, { color: colors.foreground }]}>
              Members
            </Text>
            <Text
              style={[styles.subheading, { color: colors.mutedForeground }]}
            >
              {members.length} member{members.length !== 1 ? "s" : ""} in your household
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const total = getMemberTotal(item.id);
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
                <Text
                  style={[styles.memberName, { color: colors.foreground }]}
                >
                  {item.name}
                </Text>
                <Text
                  style={[
                    styles.memberTotal,
                    { color: colors.mutedForeground },
                  ]}
                >
                  Paid {formatAmount(total)} total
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
                <View style={styles.addActions}>
                  <TouchableOpacity
                    onPress={() => {
                      setAdding(false);
                      setNewName("");
                    }}
                    style={[
                      styles.cancelBtn,
                      { borderColor: colors.border },
                    ]}
                  >
                    <Text
                      style={[
                        styles.cancelText,
                        { color: colors.mutedForeground },
                      ]}
                    >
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
                    <Text
                      style={[
                        styles.confirmText,
                        { color: colors.primaryForeground },
                      ]}
                    >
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
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: {
    paddingHorizontal: 20,
  },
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
  memberInfo: {
    flex: 1,
    gap: 3,
  },
  memberName: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  memberTotal: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  addSection: {
    marginTop: 8,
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
