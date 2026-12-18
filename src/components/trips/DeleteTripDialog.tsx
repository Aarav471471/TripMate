import { useState, useEffect } from "react";
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  Animated,
  Easing,
} from "react-native";
import type { TripWithStatus } from "@/types/trip";
import type { TripsThemeColors } from "@/components/trips/TripCard";

type Props = {
  trip: TripWithStatus | null;
  colors: TripsThemeColors;
  onConfirm: () => Promise<void> | void;
  onCancel: () => void;
  deleting?: boolean;
};

export function DeleteTripDialog({
  trip,
  colors,
  onConfirm,
  onCancel,
  deleting,
}: Props) {
  const [animValue] = useState(() => new Animated.Value(0));
  const [overlayAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (trip) {
      Animated.parallel([
        Animated.timing(overlayAnim, {
          toValue: 1,
          duration: 180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }),
        Animated.timing(animValue, {
          toValue: 1,
          duration: 260,
          easing: Easing.out(Easing.back(1.18)),
          useNativeDriver: false,
        }),
      ]).start();
    }
  }, [trip, animValue, overlayAnim]);

  const handleClose = (confirmed: boolean) => {
    if (deleting) return;
    Animated.parallel([
      Animated.timing(overlayAnim, {
        toValue: 0,
        duration: 150,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(animValue, {
        toValue: 0,
        duration: 170,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        if (confirmed) onConfirm();
        else onCancel();
      }
    });
  };

  if (!trip) return null;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      onRequestClose={() => handleClose(false)}
    >
      <Animated.View
        style={[
          styles.overlay,
          {
            opacity: overlayAnim,
            ...(Platform.OS === "web"
              ? ({
                  backdropFilter: "blur(18px) saturate(160%)",
                  WebkitBackdropFilter: "blur(18px) saturate(160%)",
                } as any)
              : null),
          },
        ]}
      >
        <Pressable
          onPress={() => handleClose(false)}
          style={StyleSheet.absoluteFill}
          accessibilityLabel="Close delete confirmation"
        />
        <Animated.View
          style={[
            styles.modal,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderTopColor: colors.borderHighlight || colors.border,
              shadowColor: colors.error,
              transform: [
                {
                  scale: animValue.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.92, 1],
                  }),
                },
              ],
              ...(Platform.OS === "web"
                ? ({
                    boxShadow: `inset 0 1px 0 rgba(255,255,255,0.18), 0 24px 48px -12px rgba(0,0,0,0.65)`,
                  } as any)
                : null),
            },
          ]}
        >
          <View
            style={[
              styles.iconWrap,
              {
                backgroundColor: colors.paleUnexpected || colors.paleCoral,
                borderColor: colors.error,
              },
            ]}
          >
            <Animated.Text
              style={[
                styles.icon,
                {
                  transform: [
                    {
                      scale: animValue.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.5, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              🗑️
            </Animated.Text>
          </View>

          <Text style={[styles.title, { color: colors.ink }]}>
            Delete &ldquo;{trip.title}&rdquo;?
          </Text>

          <Text style={[styles.body, { color: colors.muted }]}>
            This will permanently remove{" "}
            <Text style={{ fontWeight: "800", color: colors.ink }}>
              {trip.title}
            </Text>{" "}
            from your trips. This action cannot be undone.
          </Text>

          <View
            style={[
              styles.summaryPill,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.summaryDest, { color: colors.ink }]}>
              ⌖ {trip.destination.name}
              {trip.destination.country ? `, ${trip.destination.country}` : ""}
            </Text>
            <Text style={[styles.summaryMeta, { color: colors.muted }]}>
              {trip.datesDisplay} · {trip.duration} · {trip.currency}{" "}
              {trip.budget.toLocaleString()}
            </Text>
          </View>

          <View style={styles.actions}>
            <Pressable
              onPress={() => handleClose(false)}
              style={({ pressed }) => [
                styles.secondaryBtn,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  opacity: pressed || deleting ? 0.75 : 1,
                },
              ]}
              disabled={deleting}
              accessibilityRole="button"
              accessibilityLabel="Cancel deletion"
              hitSlop={{ top: 8, bottom: 8, left: 16, right: 16 }}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.ink }]}>
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleClose(true)}
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor: colors.error,
                  opacity: pressed || deleting ? 0.8 : 1,
                  shadowColor: colors.error,
                },
              ]}
              disabled={deleting}
              accessibilityRole="button"
              accessibilityLabel={`Confirm delete ${trip.title}`}
              accessibilityState={{ busy: deleting }}
              hitSlop={{ top: 8, bottom: 8, left: 16, right: 16 }}
            >
              <Text style={[styles.primaryBtnText, { color: "#FFFFFF" }]}>
                {deleting ? "Deleting…" : "Delete Trip"}
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(10, 6, 9, 0.76)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modal: {
    width: "100%",
    maxWidth: 400,
    borderRadius: 24,
    borderWidth: 1,
    padding: 26,
    gap: 14,
    alignItems: "center",
    shadowOpacity: 0.25,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 16 },
    elevation: 14,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: { fontSize: 25 },
  title: { fontSize: 21, fontWeight: "800", textAlign: "center" },
  body: { fontSize: 14, lineHeight: 21, textAlign: "center", maxWidth: 320 },
  summaryPill: {
    width: "100%",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
    alignItems: "center",
  },
  summaryDest: { fontSize: 13, fontWeight: "700", textAlign: "center" },
  summaryMeta: { fontSize: 12, textAlign: "center" },
  actions: { flexDirection: "row", gap: 10, marginTop: 6, width: "100%" },
  primaryBtn: {
    flex: 1,
    borderRadius: 100,
    paddingVertical: 13,
    alignItems: "center",
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  primaryBtnText: { fontSize: 14, fontWeight: "800" },
  secondaryBtn: {
    flex: 1,
    borderRadius: 100,
    borderWidth: 1,
    paddingVertical: 13,
    alignItems: "center",
  },
  secondaryBtnText: { fontSize: 14, fontWeight: "700" },
});
