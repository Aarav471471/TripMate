import { router } from "expo-router";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SavedPlaceCard } from "@/components/saved/SavedPlaceCard";
import { useThemeMode } from "@/context/theme-mode";
import { removeSavedPlace, useSavedPlaces } from "@/features/places/savedPlaces";

const theme = {
  light: {
    background: "#F7F8F5",
    surface: "#FFFFFF",
    ink: "#18302E",
    muted: "#687B76",
    border: "#E3EAE5",
    accent: "#157367",
    pale: "#EAF4EF",
  },
  dark: {
    background: "#111D1B",
    surface: "#1C2B28",
    ink: "#F5F8F3",
    muted: "#A9BAB3",
    border: "#344640",
    accent: "#8ED5BD",
    pale: "#294139",
  },
};

export default function SavedScreen() {
  const { colorMode, toggleColorMode } = useThemeMode();
  const colors = theme[colorMode];
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const threeColumns = width >= 1120;
  const cardWidth = threeColumns ? "31.8%" : width >= 760 ? "48.5%" : "100%";
  const places = useSavedPlaces();

  function openPlace(id: string) {
    router.push({ pathname: "/place/[id]", params: { id, from: "saved" } });
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.page,
        {
          paddingTop: Platform.OS === "web" ? 32 : insets.top + 20,
          paddingBottom: insets.bottom + 112,
        },
      ]}
    >
      <View style={styles.topBar}>
        <Text style={[styles.brand, { color: colors.accent }]}>
          ✳ TRIPMATE{" "}
          <Text style={{ color: colors.muted, fontWeight: "500" }}>
            / SAVED
          </Text>
        </Text>
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel="Dark mode"
          accessibilityState={{ checked: colorMode === "dark" }}
          onPress={toggleColorMode}
          style={({ pressed }) => [
            styles.mode,
            { backgroundColor: colors.surface, borderColor: colors.border },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.modeLabel, { color: colors.ink }]}>
            {colorMode === "dark" ? "☾ Dark" : "☀ Light"}
          </Text>
        </Pressable>
      </View>

      <Text
        accessibilityRole="header"
        style={[styles.heading, { color: colors.ink }]}
      >
        Saved Places<Text style={{ color: colors.accent }}>.</Text>
      </Text>
      <Text style={[styles.subtitle, { color: colors.muted }]}>
        Your favorites for the next trip.
      </Text>

      {places.length ? (
        <View
          style={[styles.grid, { columnGap: threeColumns ? "2.3%" : "3%" }]}
        >
          {places.map((place) => (
            <SavedPlaceCard
              key={place.id}
              place={place}
              colors={colors}
              width={cardWidth}
              onOpen={openPlace}
              onRemove={removeSavedPlace}
            />
          ))}
        </View>
      ) : (
        <View
          style={[
            styles.empty,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text
            style={[
              styles.emptyIcon,
              { color: colors.accent, backgroundColor: colors.pale },
            ]}
          >
            ♡
          </Text>
          <Text style={[styles.emptyTitle, { color: colors.ink }]}>
            No saved places yet
          </Text>
          <Text style={[styles.emptyBody, { color: colors.muted }]}>
            Discover places to visit on your next trip.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.navigate("/explore")}
            style={({ pressed }) => [
              styles.explore,
              { backgroundColor: colors.accent },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.exploreLabel, { color: colors.background }]}>
              Explore places →
            </Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    width: "100%",
    maxWidth: 1180,
    alignSelf: "center",
    paddingHorizontal: 24,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 48,
  },
  brand: { fontSize: 12, letterSpacing: 1.5, fontWeight: "800", flexShrink: 1 },
  mode: {
    borderWidth: 1,
    borderRadius: 100,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  modeLabel: { fontSize: 12, fontWeight: "800" },
  heading: {
    fontSize: 43,
    lineHeight: 53,
    fontWeight: "800",
    letterSpacing: -2,
  },
  subtitle: { fontSize: 16, lineHeight: 25, marginTop: 5, marginBottom: 27 },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 19 },
  pressed: { opacity: 0.75, transform: [{ scale: 0.96 }] },
  empty: {
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    paddingVertical: 58,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    width: 64,
    lineHeight: 64,
    borderRadius: 32,
    textAlign: "center",
    fontSize: 34,
    marginBottom: 16,
  },
  emptyTitle: { fontSize: 23, fontWeight: "800", textAlign: "center" },
  emptyBody: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginTop: 7,
  },
  explore: {
    marginTop: 22,
    borderRadius: 100,
    paddingHorizontal: 20,
    paddingVertical: 13,
  },
  exploreLabel: { fontSize: 14, fontWeight: "800" },
});
