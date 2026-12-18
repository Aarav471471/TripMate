import { Pressable, StyleSheet, Text, View } from "react-native";
import { formatDestinationLocation } from "@/features/destinations/selectedDestination";
import type { Destination } from "@/types/destination";
import type { HomeColors } from "./theme";

type Props = {
  destination: Destination | null;
  colors: HomeColors;
  onChange: () => void;
  onClear: () => void;
  onExplore?: () => void;
};

export function SelectedDestination({
  destination,
  colors,
  onChange,
  onClear,
  onExplore,
}: Props) {
  if (!destination) {
    return null;
  }

  const location = formatDestinationLocation(destination);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.accent,
        },
      ]}
    >
      <View style={styles.infoRow}>
        <View style={[styles.pinBox, { backgroundColor: colors.pale }]}>
          <Text style={{ color: colors.accent, fontSize: 21 }}>⌖</Text>
        </View>

        <View style={styles.textColumn}>
          <Text style={[styles.eyebrow, { color: colors.accent }]}>
            SELECTED DESTINATION
          </Text>
          <Text style={[styles.name, { color: colors.ink }]}>
            {destination.name}
          </Text>
          {location.length > 0 && (
            <Text style={[styles.location, { color: colors.muted }]}>
              {location}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.actions}>
        {onExplore && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Explore ${destination.name}`}
            onPress={onExplore}
            style={[styles.button, { backgroundColor: colors.accent }]}
          >
            <Text style={[styles.buttonLabel, { color: colors.background }]}>
              Explore {destination.name} →
            </Text>
          </Pressable>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change destination"
          onPress={onChange}
          style={[styles.button, { backgroundColor: colors.pale }]}
        >
          <Text style={[styles.buttonLabel, { color: colors.accent }]}>
            Change
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear destination"
          onPress={onClear}
          style={[
            styles.button,
            {
              backgroundColor: colors.background,
              borderWidth: 1,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.buttonLabel, { color: colors.muted }]}>
            Clear
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    maxWidth: 720,
    width: "100%",
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 16,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flexShrink: 1,
    minWidth: 200,
    flex: 1,
  },
  pinBox: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  textColumn: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  name: {
    fontSize: 18,
    fontWeight: "800",
  },
  location: {
    fontSize: 13,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  button: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  buttonLabel: {
    fontSize: 13,
    fontWeight: "700",
  },
});
