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
import type { Place as MockPlace } from "@/features/places/mockPlaces";
import {
  formatStraightLineDistance,
  getCategorySymbol,
  type ResolvedPlace,
} from "@/features/places/placeRegistry";

export type PlaceCardItem = MockPlace | ResolvedPlace;

type Props = {
  place: PlaceCardItem;
  onOpen: (id: string) => void;
  colors: {
    surface: string;
    ink: string;
    muted: string;
    border: string;
    accent: string;
    pale?: string;
  };
  width: `${number}%`;
  index: number;
};

export function PlaceCard({ place, onOpen, colors, width, index }: Props) {
  const [hover] = useState(() => new Animated.Value(0));
  const [entrance] = useState(() => new Animated.Value(0));
  const [hovered, setHovered] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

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
      duration: 480,
      delay: Math.min(index, 6) * 75,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [entrance, index]);

  const lift = hover.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const cardScale = hover.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.035],
  });
  const imageScale = hover.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.12],
  });
  const entranceY = entrance.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });
  const cueY = hover.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });

  const hasImage = place.image != null && !imageFailed;
  const distanceMeters =
    "distanceMeters" in place ? place.distanceMeters : undefined;
  const openingHours =
    "openingHours" in place ? place.openingHours : undefined;
  const placeholderBg = colors.pale ?? colors.border;

  return (
    <Animated.View
      style={[
        styles.card,
        {
          width,
          backgroundColor: colors.surface,
          borderColor: hovered ? colors.accent : colors.border,
          opacity: entrance,
          transform: [
            { translateY: entranceY },
            { translateY: lift },
            { scale: cardScale },
          ],
          shadowOpacity: hovered ? 0.2 : 0.07,
          shadowRadius: hovered ? 24 : 14,
          elevation: hovered ? 9 : 1,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View ${place.name}`}
        onPress={() => onOpen(place.id)}
        onHoverIn={() => {
          setHovered(true);
          animate(1);
        }}
        onHoverOut={() => {
          setHovered(false);
          animate(0);
        }}
        onPressIn={() => animate(0.55)}
        onPressOut={() => animate(hovered ? 1 : 0)}
      >
        <View style={[styles.imageWrap, { backgroundColor: placeholderBg }]}>
          {hasImage ? (
            <Animated.View
              style={[styles.imageMotion, { transform: [{ scale: imageScale }] }]}
            >
              <Image
                source={place.image}
                style={styles.image}
                contentFit="cover"
                transition={250}
                onError={() => setImageFailed(true)}
              />
            </Animated.View>
          ) : (
            <View style={styles.placeholder}>
              <Text style={[styles.placeholderIcon, { color: colors.accent }]}>
                {getCategorySymbol(place.category)}
              </Text>
              <Text style={[styles.placeholderLabel, { color: colors.muted }]}>
                {place.category} · No photo available
              </Text>
            </View>
          )}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.imageCue,
              { opacity: hover, transform: [{ translateY: cueY }] },
            ]}
          >
            <Text style={styles.imageCueText}>VIEW PLACE →</Text>
          </Animated.View>
        </View>
        <View style={styles.body}>
          <View style={styles.metaTopRow}>
            <Text style={[styles.category, { color: colors.accent }]}>
              {place.category.toUpperCase()}
            </Text>
            {distanceMeters !== undefined && (
              <Text style={[styles.distance, { color: colors.muted }]}>
                {formatStraightLineDistance(distanceMeters)}
              </Text>
            )}
          </View>
          <View style={styles.titleRow}>
            <Text
              style={[styles.title, { color: colors.ink }]}
              numberOfLines={2}
            >
              {place.name}
            </Text>
            <Text style={[styles.arrow, { color: colors.accent }]}>→</Text>
          </View>
          <Text style={[styles.location, { color: colors.muted }]} numberOfLines={2}>
            ⌖ {place.location}
          </Text>
          {place.description ? (
            <Text
              style={[styles.description, { color: colors.muted }]}
              numberOfLines={2}
            >
              {place.description}
            </Text>
          ) : openingHours ? (
            <Text
              style={[styles.description, { color: colors.muted }]}
              numberOfLines={1}
            >
              Hours: {openingHours}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#13302B",
    shadowOpacity: 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
  },
  imageWrap: { height: 170, overflow: "hidden", justifyContent: "center", alignItems: "center" },
  imageMotion: { width: "100%", height: "100%" },
  image: { width: "100%", height: "100%" },
  placeholder: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
  },
  placeholderIcon: { fontSize: 32 },
  placeholderLabel: { fontSize: 12, fontWeight: "700", textAlign: "center" },
  imageCue: {
    position: "absolute",
    right: 13,
    bottom: 13,
    borderRadius: 100,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  imageCueText: {
    color: "#18302E",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  body: { padding: 19, minHeight: 150 },
  metaTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
    flexWrap: "wrap",
  },
  category: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.7,
  },
  distance: {
    fontSize: 11,
    fontWeight: "700",
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { flex: 1, fontSize: 21, lineHeight: 27, fontWeight: "800" },
  arrow: { fontSize: 22 },
  location: { fontSize: 13, marginTop: 5 },
  description: { fontSize: 13, lineHeight: 19, marginTop: 11 },
});
