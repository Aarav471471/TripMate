import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Place as MockPlace } from "@/features/places/mockPlaces";
import {
  formatStraightLineDistance,
  getCategorySymbol,
  type ResolvedPlace,
} from "@/features/places/placeRegistry";

type SavedCardItem = MockPlace | ResolvedPlace;

type SavedPlaceCardProps = {
  place: SavedCardItem;
  colors: {
    surface: string;
    border: string;
    accent: string;
    ink: string;
    muted: string;
    pale?: string;
  };
  width: `${number}%`;
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
};

export function SavedPlaceCard({
  place,
  colors,
  width,
  onOpen,
  onRemove,
}: SavedPlaceCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const hasImage = place.image != null && !imageFailed;
  const distanceMeters =
    "distanceMeters" in place ? place.distanceMeters : undefined;
  const placeholderBg = colors.pale ?? colors.border;

  return (
    <View
      style={[
        styles.panel,
        { width, backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${place.name} details, ${place.category}, ${place.location}`}
        onPress={() => onOpen(place.id)}
        style={({ pressed }) => [styles.content, pressed && styles.pressed]}
      >
        {hasImage ? (
          <Image
            source={place.image}
            style={styles.image}
            contentFit="cover"
            transition={250}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View style={[styles.placeholder, { backgroundColor: placeholderBg }]}>
            <Text style={[styles.placeholderIcon, { color: colors.accent }]}>
              {getCategorySymbol(place.category)}
            </Text>
            <Text style={[styles.placeholderText, { color: colors.muted }]}>
              {place.category} · No photo available
            </Text>
          </View>
        )}
        <View style={styles.body}>
          <Text style={[styles.category, { color: colors.accent }]}>
            {place.category.toUpperCase()}
          </Text>
          <Text style={[styles.name, { color: colors.ink }]}>{place.name}</Text>
          <Text style={[styles.location, { color: colors.muted }]} numberOfLines={2}>
            ⌖ {place.location}
          </Text>
          {distanceMeters !== undefined && (
            <Text style={[styles.distance, { color: colors.muted }]}>
              {formatStraightLineDistance(distanceMeters)}
            </Text>
          )}
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove ${place.name} from saved places`}
        onPress={() => onRemove(place.id)}
        style={({ pressed }) => [styles.favorite, pressed && styles.pressed]}
      >
        <Text style={styles.heart}>♥</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: 18, borderWidth: 1, overflow: "hidden" },
  content: { flexGrow: 1 },
  image: { height: 170, width: "100%" },
  placeholder: {
    height: 170,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 16,
  },
  placeholderIcon: { fontSize: 30 },
  placeholderText: { fontSize: 12, fontWeight: "700", textAlign: "center" },
  favorite: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
  },
  pressed: { opacity: 0.75, transform: [{ scale: 0.96 }] },
  heart: { fontSize: 24, color: "#157367" },
  body: { padding: 19 },
  category: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.7,
    marginBottom: 8,
  },
  name: { fontSize: 21, lineHeight: 27, fontWeight: "800" },
  location: { fontSize: 13, marginTop: 5 },
  distance: { fontSize: 12, marginTop: 4, fontWeight: "600" },
});
