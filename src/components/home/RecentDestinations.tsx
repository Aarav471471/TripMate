import { Pressable, StyleSheet, Text, View } from "react-native";
import { formatDestinationLocation } from "@/features/destinations/selectedDestination";
import type { Destination } from "@/types/destination";
import type { HomeColors } from "./theme";

type Props = {
  destinations: readonly Destination[];
  selectedId?: number;
  colors: HomeColors;
  onSelect: (destination: Destination) => void;
  onClear: () => void;
};

export function RecentDestinations({
  destinations,
  selectedId,
  colors,
  onSelect,
  onClear,
}: Props) {
  if (destinations.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.muted }]}>
          Recent searches
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear recent searches"
          onPress={onClear}
          hitSlop={8}
        >
          <Text style={[styles.clearLabel, { color: colors.accent }]}>
            Clear recent
          </Text>
        </Pressable>
      </View>

      <View style={styles.chipRow}>
        {destinations.map((destination) => {
          const isSelected = destination.id === selectedId;
          const location = formatDestinationLocation(destination);

          return (
            <Pressable
              key={destination.id}
              accessibilityRole="button"
              accessibilityLabel={
                location
                  ? `Select recent destination ${destination.name}, ${location}`
                  : `Select recent destination ${destination.name}`
              }
              onPress={() => onSelect(destination)}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: isSelected ? colors.pale : colors.surface,
                  borderColor: isSelected ? colors.accent : colors.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={{ color: colors.accent, fontSize: 13 }}>⌖</Text>
              <Text style={[styles.chipText, { color: colors.ink }]}>
                {location ? `${destination.name}, ${location}` : destination.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    maxWidth: 720,
    width: "100%",
    gap: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  title: {
    fontSize: 12,
    fontWeight: "700",
  },
  clearLabel: {
    fontSize: 12,
    fontWeight: "700",
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
  },
});
