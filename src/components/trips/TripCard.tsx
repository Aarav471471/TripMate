import { Image } from "expo-image";
import { useEffect, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { Trip } from "@/data/mockTrips";
import type { TripWithStatus } from "@/types/trip";
import { formatBudget, getRelativeTimingLabel } from "@/features/trips/tripUtils";

export type TripDisplay = Trip & { image: number } | TripWithStatus;

type Props = {
  trip: TripDisplay;
  colors: TripsThemeColors;
  width: `${number}%`;
  index: number;
  onOpen: (trip: TripDisplay) => void;
};

export type TripsThemeColors = {
  background: string;
  surface: string;
  surfaceElevated: string;
  ink: string;
  muted: string;
  border: string;
  borderHighlight?: string;
  accent: string;
  accentHover: string;
  coral: string;
  coralHover: string;
  pale: string;
  paleCoral: string;
  paleUnexpected?: string;
  success: string;
  warning: string;
  error: string;
  unexpected: string;
  unexpectedHover: string;
  unexpectedGlow: string;
  // Gradient tokens for text gradient simulation
  gradientStart: string;
  gradientMid: string;
  gradientEnd: string;
};

function isNewTrip(t: TripDisplay): t is TripWithStatus {
  return "budget" in t;
}

export function TripCard({ trip, colors, width, index, onOpen }: Props) {
  const [hover] = useState(() => new Animated.Value(0));
  const [entrance] = useState(() => new Animated.Value(0));
  const [hovered, setHovered] = useState(false);
  const isPast = isNewTrip(trip) ? trip.status === "Completed" : trip.category === "past";

  const animate = (toValue: number) =>
    Animated.spring(hover, {
      toValue,
      useNativeDriver: Platform.OS !== "web",
      friction: 8,
      tension: 80,
    }).start();

  useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 460,
      delay: Math.min(index, 6) * 70,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [entrance, index]);

  const lift = hover.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const cardScale = hover.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.03],
  });
  const imageScale = hover.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.1],
  });
  const entranceY = entrance.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });
  const cueY = hover.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });
  // Specular sheen opacity - appears on hover
  const sheenOpacity = hover.interpolate({
    inputRange: [0, 0.3, 1],
    outputRange: [0, 0.18, 0.35],
  });

  const statusText = isNewTrip(trip) ? trip.status : trip.status;
  const statusKey = isPast ? "past" : statusText === "Upcoming" ? "Planning" : statusText;

  const badgeBg = isPast
    ? colors.background
    : statusKey === "Confirmed"
    ? colors.accent
    : colors.pale;
  const badgeText = isPast
    ? colors.muted
    : statusKey === "Confirmed"
    ? colors.background
    : colors.accent;

  const displayDates = isNewTrip(trip) ? trip.datesDisplay : trip.dates;
  const displayDuration = isNewTrip(trip) ? trip.duration : trip.duration;
  const displayTitle = isNewTrip(trip) ? trip.title : trip.destination;
  const displayDestination = isNewTrip(trip) ? trip.destination.name : trip.destination;
  const displayLocation = isNewTrip(trip)
    ? [trip.destination.region, trip.destination.country].filter(Boolean).join(", ") || "Global"
    : trip.location;
  const displayDescription = isNewTrip(trip) ? (trip.notes || "") : trip.description;
  const relativeTiming = isNewTrip(trip)
    ? getRelativeTimingLabel(trip.startDate, trip.endDate)
    : null;
  const fallbackImages = [
    require("@/assets/images/places/attraction.jpg"),
    require("@/assets/images/places/park.jpg"),
    require("@/assets/images/places/hotel.jpg"),
    require("@/assets/images/places/cafe.jpg"),
  ];
  const displayImage =
    "image" in trip
      ? trip.image
      : fallbackImages[Math.abs(trip.destination.id) % fallbackImages.length];

  const statusColor = isNewTrip(trip)
    ? statusText === "Upcoming"
      ? colors.accent
      : statusText === "Ongoing"
      ? colors.warning
      : colors.success
    : colors.accent;

  return (
    <Animated.View
      style={[
        styles.card,
        {
          width,
          opacity: entrance,
          transform: [
            { translateY: entranceY },
            { translateY: lift },
            { scale: cardScale },
          ],
          // Liquid glass border glow & translucent blur on web
          backgroundColor: colors.surface,
          borderColor: hovered ? colors.unexpected : colors.border,
          borderWidth: 1,
          shadowColor: hovered ? colors.unexpected : "#000",
          shadowOpacity: hovered ? 0.25 : 0.12,
          shadowRadius: hovered ? 28 : 18,
          shadowOffset: { width: 0, height: hovered ? 14 : 6 },
          elevation: hovered ? 12 : 3,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View trip details for ${displayDestination}`}
        onPress={() => onOpen(trip)}
        onHoverIn={() => {
          setHovered(true);
          animate(1);
        }}
        onHoverOut={() => {
          setHovered(false);
          animate(0);
        }}
        onPressIn={() => {
          animate(0.55);
        }}
        onPressOut={() => {
          animate(hovered ? 1 : 0);
        }}
      >
        <View style={styles.imageWrap}>
          <Animated.View
            style={[
              styles.imageMotion,
              {
                opacity: isPast ? 0.82 : 1,
                transform: [{ scale: imageScale }],
              },
            ]}
          >
            <Image
              source={displayImage}
              style={styles.image}
              contentFit="cover"
              transition={250}
            />
          </Animated.View>

          {/* Specular sheen overlay - liquid glass effect */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.sheen,
              { opacity: sheenOpacity },
            ]}
          />

          {/* Glassmorphism top border highlight */}
          <View style={styles.glassHighlight} />

          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: badgeBg,
                borderColor: isPast ? colors.border : "transparent",
                borderWidth: isPast ? 1 : 0,
              },
            ]}
          >
            <Text style={[styles.statusBadgeText, { color: badgeText }]}>
              {statusText.toUpperCase()}
            </Text>
          </View>

          <Animated.View
            pointerEvents="none"
            style={[
              styles.imageCue,
              {
                backgroundColor: colors.surface,
                opacity: hover,
                transform: [{ translateY: cueY }],
              },
            ]}
          >
            <Text style={[styles.imageCueText, { color: colors.ink }]}>
              {isPast ? "VIEW RECAP →" : "VIEW PLAN →"}
            </Text>
          </Animated.View>
        </View>

        <View style={styles.body}>
          <View style={styles.metaRow}>
            <Text
              style={[
                styles.dates,
                { color: isPast ? colors.muted : statusColor },
              ]}
            >
              {displayDates}
            </Text>
            <Text style={[styles.duration, { color: colors.muted }]}>
              {displayDuration}
            </Text>
          </View>

          <View style={styles.titleRow}>
            <Text
              style={[styles.title, { color: colors.ink }]}
              numberOfLines={2}
            >
              {displayTitle}
            </Text>
            <Text
              style={[
                styles.arrow,
                { color: isPast ? colors.muted : colors.unexpected },
              ]}
            >
              →
            </Text>
          </View>

          <Text
            style={[styles.location, { color: colors.muted }]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            ⌖ {displayDestination} · {displayLocation}
          </Text>

          {isNewTrip(trip) && (
            <View style={styles.tripMetaPills}>
              <View style={[styles.metaChip, { backgroundColor: colors.paleUnexpected || colors.pale, borderColor: colors.border }]}>
                <Text style={[styles.metaChipText, { color: colors.unexpected }]}>
                  {formatBudget(trip.budget, trip.currency)} {trip.currency}
                </Text>
              </View>
              <View style={[styles.metaChip, { backgroundColor: colors.pale, borderColor: colors.border }]}>
                <Text style={[styles.metaChipText, { color: colors.ink }]}>
                  {trip.travellers} {trip.travellers === 1 ? "traveller" : "travellers"}
                </Text>
              </View>
              {Boolean(relativeTiming) && (
                <View style={[styles.metaChip, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <Text style={[styles.metaChipText, { color: colors.muted }]}>
                    {relativeTiming}
                  </Text>
                </View>
              )}
            </View>
          )}

          {Boolean(displayDescription) && (
            <Text
              style={[styles.description, { color: colors.muted }]}
              numberOfLines={2}
            >
              {displayDescription}
            </Text>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
    // Base glassmorphism shadow
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
  },
  imageWrap: {
    height: 176,
    overflow: "hidden",
    position: "relative",
  },
  imageMotion: {
    width: "100%",
    height: "100%",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  // Specular sheen - simulates liquid glass cursor glare
  sheen: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0,
    pointerEvents: "none",
  },
  // Glassmorphism top highlight (inner border)
  glassHighlight: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    pointerEvents: "none",
  },
  statusBadge: {
    position: "absolute",
    top: 14,
    left: 14,
    borderRadius: 100,
    paddingHorizontal: 12,
    paddingVertical: 6,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  imageCue: {
    position: "absolute",
    right: 14,
    bottom: 14,
    borderRadius: 100,
    paddingHorizontal: 14,
    paddingVertical: 8,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  imageCueText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  body: {
    padding: 20,
    minHeight: 172,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 10,
  },
  dates: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  duration: {
    fontSize: 11,
    fontWeight: "600",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "800",
  },
  arrow: {
    fontSize: 22,
  },
  location: {
    fontSize: 13,
    marginTop: 6,
  },
  tripMetaPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  metaChip: {
    borderWidth: 1,
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  metaChipText: {
    fontSize: 11,
    fontWeight: "700",
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
  },
});