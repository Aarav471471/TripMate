import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { formatDestinationLocation } from "@/features/destinations/selectedDestination";
import type { DestinationSearchStatus } from "@/features/destinations/useDestinationSearch";
import type { Destination } from "@/types/destination";
import type { HomeColors } from "./theme";

type Props = {
  status: DestinationSearchStatus;
  trimmedQuery: string;
  results: Destination[];
  error: string | null;
  colors: HomeColors;
  isDark: boolean;
  onSelect: (destination: Destination) => void;
  onRetry: () => void;
  onClear: () => void;
};

export function DestinationSuggestions({
  status,
  trimmedQuery,
  results,
  error,
  colors,
  isDark,
  onSelect,
  onRetry,
  onClear,
}: Props) {
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  if (status === "idle" || status === "too-short") {
    return null;
  }

  if (status === "loading") {
    return (
      <View
        style={[
          styles.stateCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <ActivityIndicator size="small" color={colors.accent} />
        <Text style={[styles.stateTitle, { color: colors.ink }]}>
          Searching destinations...
        </Text>
        <Text style={[styles.stateSubtitle, { color: colors.muted }]}>
          Finding real locations matching &ldquo;{trimmedQuery}&rdquo;
        </Text>
      </View>
    );
  }

  if (status === "error") {
    const errorInk = isDark ? "#FCA5A5" : "#B42318";
    const errorBg = isDark ? "#3B1E1E" : "#FEE4E2";

    return (
      <View
        style={[
          styles.stateCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={[styles.badge, { backgroundColor: errorBg }]}>
          <Text style={{ color: errorInk, fontSize: 18, fontWeight: "800" }}>
            !
          </Text>
        </View>
        <Text style={[styles.stateTitle, { color: colors.ink }]}>
          Could not load destinations
        </Text>
        <Text style={[styles.stateSubtitle, { color: colors.muted }]}>
          {error ?? "Check your connection and try again."}
        </Text>
        <View style={styles.actionRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry destination search"
            onPress={onRetry}
            style={[styles.button, { backgroundColor: colors.accent }]}
          >
            <Text style={{ color: colors.background, fontWeight: "700" }}>
              Retry
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear destination search"
            onPress={onClear}
            style={[styles.button, { backgroundColor: colors.pale }]}
          >
            <Text style={{ color: colors.accent, fontWeight: "700" }}>
              Clear
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (status === "empty") {
    return (
      <View
        style={[
          styles.stateCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={[styles.badge, { backgroundColor: colors.pale }]}>
          <Text style={{ color: colors.accent, fontSize: 20 }}>⌕</Text>
        </View>
        <Text style={[styles.stateTitle, { color: colors.ink }]}>
          No matching destinations
        </Text>
        <Text style={[styles.stateSubtitle, { color: colors.muted }]}>
          No cities matched &ldquo;{trimmedQuery}&rdquo;. Try another spelling.
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={onClear}
          style={[styles.button, { backgroundColor: colors.pale }]}
        >
          <Text style={{ color: colors.accent, fontWeight: "700" }}>
            Clear search
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.listCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <Text style={[styles.listHeader, { color: colors.muted }]}>
        MATCHING DESTINATIONS ({results.length})
      </Text>

      {results.map((destination, index) => {
        const location = formatDestinationLocation(destination);
        const showDivider = index < results.length - 1;
        const hovered = hoveredId === destination.id;

        return (
          <Pressable
            key={destination.id}
            accessibilityRole="button"
            accessibilityLabel={
              location
                ? `Select ${destination.name}, ${location}`
                : `Select ${destination.name}`
            }
            onPress={() => onSelect(destination)}
            onHoverIn={() => setHoveredId(destination.id)}
            onHoverOut={() =>
              setHoveredId((current) =>
                current === destination.id ? null : current
              )
            }
            style={({ pressed }) => [
              styles.row,
              showDivider && {
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              },
              (pressed || hovered) && { backgroundColor: colors.pale },
            ]}
          >
            <View style={[styles.pinBox, { backgroundColor: colors.pale }]}>
              <Text style={{ color: colors.accent, fontSize: 18 }}>⌖</Text>
            </View>

            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: colors.ink }]}>
                {destination.name}
              </Text>
              {location.length > 0 && (
                <Text style={[styles.rowSubtitle, { color: colors.muted }]}>
                  {location}
                </Text>
              )}
            </View>

            <Text style={{ color: colors.accent, fontSize: 18 }}>→</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stateCard: {
    maxWidth: 720,
    width: "100%",
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    alignItems: "center",
    gap: 10,
  },
  badge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  stateTitle: {
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
  },
  stateSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  button: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  listCard: {
    maxWidth: 720,
    width: "100%",
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
  },
  listHeader: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.2,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  pinBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: "800",
  },
  rowSubtitle: {
    fontSize: 13,
  },
});
