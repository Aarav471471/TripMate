import { useState, useEffect } from "react";
import { Pressable, StyleSheet, Text, View, Animated, Easing } from "react-native";
import type { TripsThemeColors } from "@/components/trips/TripCard";

type Props = {
  colors: TripsThemeColors;
  title?: string;
  body?: string;
  ctaLabel?: string;
  onExplore: () => void;
  onRestore?: () => void;
};

export function TripsEmptyState({
  colors,
  title = "No trips planned yet",
  body = "Start exploring destinations to map out your next getaway.",
  ctaLabel = "Explore destinations →",
  onExplore,
  onRestore,
}: Props) {
  const [pulseAnim] = useState(() => new Animated.Value(0));
  const [entranceAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(entranceAnim, {
      toValue: 1,
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
      ])
    ).start();
  }, [pulseAnim, entranceAnim]);

  return (
    <Animated.View
      style={[
        styles.container,
        { backgroundColor: colors.surface, borderColor: colors.border },
        { opacity: entranceAnim, transform: [{ translateY: entranceAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] },
      ]}
    >
      <Animated.View
        style={[
          styles.iconRing,
          { backgroundColor: colors.pale, borderColor: colors.border },
          {
            transform: [
              { scale: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) },
            ],
          },
        ]}
      >
        <Text style={[styles.icon, { color: colors.accent }]}>✦</Text>
      </Animated.View>
      <Text style={[styles.title, { color: colors.ink }]}>{title}</Text>
      <Text style={[styles.body, { color: colors.muted }]}>{body}</Text>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Explore destinations"
          onPress={onExplore}
          style={({ pressed }) => [
            styles.primaryButton,
            { backgroundColor: colors.accent, opacity: pressed ? 0.8 : 1 },
          ]}
          hitSlop={{ top: 8, bottom: 8, left: 16, right: 16 }}
        >
          <Text
            style={[styles.primaryButtonText, { color: colors.background }]}
          >
            {ctaLabel}
          </Text>
        </Pressable>
        {onRestore && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Restore sample trips"
            onPress={onRestore}
            style={({ pressed }) => [
              styles.secondaryButton,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
            hitSlop={{ top: 8, bottom: 8, left: 16, right: 16 }}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.ink }]}>
              Restore sample trips
            </Text>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 18,
    alignItems: "center",
    paddingVertical: 54,
    paddingHorizontal: 24,
  },
  iconRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  icon: {
    fontSize: 28,
  },
  title: {
    fontSize: 23,
    fontWeight: "800",
    textAlign: "center",
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    maxWidth: 420,
    marginTop: 8,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
    marginTop: 22,
  },
  primaryButton: {
    borderRadius: 100,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  primaryButtonText: {
    fontSize: 13,
    fontWeight: "800",
  },
  secondaryButton: {
    borderRadius: 100,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  secondaryButtonText: {
    fontSize: 13,
    fontWeight: "700",
  },
});
