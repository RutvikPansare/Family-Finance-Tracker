import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { Category } from "@/context/AppContext";

const CATEGORY_ICONS: Record<Category, keyof typeof Feather.glyphMap> = {
  groceries: "shopping-bag",
  utilities: "zap",
  rent: "home",
  transport: "truck",
  medical: "heart",
  education: "book",
  entertainment: "film",
  clothing: "tag",
  household: "tool",
  other: "more-horizontal",
};

interface CategoryIconProps {
  category: Category;
  size?: number;
}

export function CategoryIcon({ category, size = 20 }: CategoryIconProps) {
  const colors = useColors();
  const catColor =
    (colors as any).categoryColors?.[category] ?? colors.primary;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: catColor + "22",
          width: size + 16,
          height: size + 16,
          borderRadius: (size + 16) / 2,
        },
      ]}
    >
      <Feather name={CATEGORY_ICONS[category]} size={size} color={catColor} />
    </View>
  );
}

export function getCategoryColor(
  category: Category,
  colors: any
): string {
  return colors.categoryColors?.[category] ?? colors.primary;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  groceries: "Groceries",
  utilities: "Utilities",
  rent: "Rent",
  transport: "Transport",
  medical: "Medical",
  education: "Education",
  entertainment: "Entertainment",
  clothing: "Clothing",
  household: "Household",
  other: "Other",
};

export const ALL_CATEGORIES: Category[] = [
  "groceries",
  "utilities",
  "rent",
  "transport",
  "medical",
  "education",
  "entertainment",
  "clothing",
  "household",
  "other",
];

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
});
