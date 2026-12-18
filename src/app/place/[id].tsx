import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ExternalLink } from "@/components/external-link";
import { PlaceNotFound } from "@/components/place/PlaceNotFound";
import { useThemeMode } from "@/context/theme-mode";
import {
  formatStraightLineDistance,
  getCategorySymbol,
} from "@/features/places/placeRegistry";
import { placeTheme } from "@/features/places/placeTheme";
import {
  getSavedOrKnownPlace,
  toggleSavedPlace,
  useIsPlaceSaved,
} from "@/features/places/savedPlaces";

type HttpUrl = `http://${string}` | `https://${string}`;

function toHttpUrl(url: string | undefined): HttpUrl | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (/^https:\/\//i.test(trimmed)) {
    return `https://${trimmed.slice(8)}`;
  }
  if (/^http:\/\//i.test(trimmed)) {
    return `http://${trimmed.slice(7)}`;
  }
  return null;
}

export default function PlaceDetailsScreen() {
  const { id, from } = useLocalSearchParams<{
    id?: string | string[];
    from?: string | string[];
  }>();
  const placeId = Array.isArray(id) ? id[0] : id;
  const originTab = Array.isArray(from) ? from[0] : from;
  const place = placeId ? getSavedOrKnownPlace(placeId) : undefined;

  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { colorMode, toggleColorMode } = useThemeMode();
  const colors = placeTheme[colorMode];
  const saved = useIsPlaceSaved(place?.id);
  const [failedImageId, setFailedImageId] = useState<string | null>(null);
  const imageError = place != null && failedImageId === place.id;
  const showImage = place?.image != null && !imageError;

  // Tabs have no stack to pop, so navigate explicitly back to the origin tab.
  const handleBack = () => {
    if (originTab === "home") {
      router.navigate("/");
    } else if (originTab === "saved") {
      router.navigate("/saved");
    } else {
      router.navigate("/explore");
    }
  };

  const detailItems = place
    ? [
        { label: "Category", value: place.category },
        {
          label: place.address ? "Address" : "Location",
          value: place.address ?? place.location,
        },
        ...(place.distanceMeters !== undefined
          ? [
              {
                label: "Distance",
                value: formatStraightLineDistance(place.distanceMeters),
              },
            ]
          : []),
        ...(place.openingHours
          ? [{ label: "Opening hours", value: place.openingHours }]
          : []),
        ...(place.phone ? [{ label: "Phone", value: place.phone }] : []),
        ...(place.latitude !== undefined && place.longitude !== undefined
          ? [
              {
                label: "Coordinates",
                value: `${place.latitude.toFixed(5)}, ${place.longitude.toFixed(5)}`,
              },
            ]
          : []),
      ]
    : [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={[
          styles.page,
          {
            paddingTop: Platform.OS === "web" ? 32 : insets.top + 20,
            paddingBottom: insets.bottom + 112,
          },
        ]}
      >
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={handleBack}
            style={({ pressed }) => [
              styles.backButton,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Text style={[styles.backButtonText, { color: colors.ink }]}>
              ← Back
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="switch"
            accessibilityLabel="Dark mode"
            accessibilityState={{ checked: colorMode === "dark" }}
            onPress={toggleColorMode}
            style={({ pressed }) => [
              styles.modeToggle,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Text style={[styles.modeToggleText, { color: colors.ink }]}>
              {colorMode === "dark" ? "☾ Dark" : "☀ Light"}
            </Text>
          </Pressable>
        </View>

        {!place ? (
          <PlaceNotFound colors={colors} onBack={handleBack} />
        ) : (
          <View style={styles.content}>
            <View
              style={[
                styles.heroImageWrap,
                {
                  height: width >= 760 ? 320 : 220,
                  backgroundColor: colors.pale,
                  borderColor: colors.border,
                },
              ]}
            >
              {showImage ? (
                <Image
                  source={place.image}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  transition={250}
                  onError={() => setFailedImageId(place.id)}
                />
              ) : (
                <View style={styles.placeholder}>
                  <Text style={[styles.placeholderIcon, { color: colors.accent }]}>
                    {getCategorySymbol(place.category)}
                  </Text>
                  <Text style={[styles.placeholderText, { color: colors.ink }]}>
                    {place.name}
                  </Text>
                  <Text style={[styles.placeholderSub, { color: colors.muted }]}>
                    {place.category} · No photo available
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.headerRow}>
              <View style={styles.headerText}>
                <View
                  style={[
                    styles.categoryPill,
                    { backgroundColor: colors.pale, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.categoryText, { color: colors.accent }]}>
                    {place.category.toUpperCase()}
                  </Text>
                </View>
                <Text style={[styles.title, { color: colors.ink }]}>
                  {place.name}
                </Text>
                <Text style={[styles.location, { color: colors.muted }]}>
                  ⌖ {place.location}
                </Text>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={saved ? "Unsave place" : "Save place"}
                accessibilityState={{ selected: saved }}
                onPress={() => toggleSavedPlace(place.id, place)}
                style={({ pressed }) => [
                  styles.saveButton,
                  {
                    backgroundColor: saved ? colors.accent : colors.surface,
                    borderColor: saved ? colors.accent : colors.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.saveButtonText,
                    { color: saved ? colors.background : colors.ink },
                  ]}
                >
                  {saved ? "♥ Saved" : "♡ Save"}
                </Text>
              </Pressable>
            </View>

            {place.description && (
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.sectionLabel, { color: colors.accent }]}>
                  ABOUT
                </Text>
                <Text style={[styles.description, { color: colors.ink }]}>
                  {place.description}
                </Text>
              </View>
            )}

            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.sectionLabel, { color: colors.accent }]}>
                DETAILS
              </Text>
              <View style={styles.metaGrid}>
                {detailItems.map((item) => (
                  <View
                    key={item.label}
                    style={[
                      styles.metaItem,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.metaLabel, { color: colors.muted }]}>
                      {item.label}
                    </Text>
                    <Text style={[styles.metaValue, { color: colors.ink }]}>
                      {item.value}
                    </Text>
                  </View>
                ))}

                {place.website && (
                  <View
                    style={[
                      styles.metaItem,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.metaLabel, { color: colors.muted }]}>
                      Website
                    </Text>
                    {(() => {
                      const safeUrl = toHttpUrl(place.website);
                      return safeUrl ? (
                        <ExternalLink
                          href={safeUrl}
                          style={[styles.metaValue, { color: colors.accent }]}
                        >
                          {safeUrl}
                        </ExternalLink>
                      ) : (
                        <Text style={[styles.metaValue, { color: colors.ink }]}>
                          {place.website}
                        </Text>
                      );
                    })()}
                  </View>
                )}
              </View>

              {place.isLiveOsm && (
                <View style={styles.attributionRow}>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>
                    Source: OpenStreetMap ©{" "}
                  </Text>
                  <ExternalLink
                    href="https://www.openstreetmap.org/copyright"
                    style={{ color: colors.accent, fontSize: 12 }}
                  >
                    OpenStreetMap contributors
                  </ExternalLink>
                </View>
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    width: "100%",
    maxWidth: 880,
    alignSelf: "center",
    paddingHorizontal: 24,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 28,
  },
  backButton: {
    borderWidth: 1,
    borderRadius: 100,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  backButtonText: {
    fontSize: 13,
    fontWeight: "700",
  },
  modeToggle: {
    borderWidth: 1,
    borderRadius: 100,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  modeToggleText: {
    fontSize: 12,
    fontWeight: "800",
  },
  content: {
    gap: 20,
  },
  heroImageWrap: {
    width: "100%",
    borderRadius: 22,
    borderWidth: 1,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  placeholder: {
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
  },
  placeholderIcon: {
    fontSize: 36,
  },
  placeholderText: {
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
  },
  placeholderSub: {
    fontSize: 13,
    fontWeight: "600",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 16,
    flexWrap: "wrap",
  },
  headerText: {
    flex: 1,
    minWidth: 220,
  },
  categoryPill: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: 100,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginBottom: 10,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  title: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: "800",
    letterSpacing: -1,
  },
  location: {
    fontSize: 15,
    marginTop: 6,
  },
  saveButton: {
    borderWidth: 1,
    borderRadius: 100,
    paddingHorizontal: 18,
    paddingVertical: 11,
    marginTop: 4,
  },
  saveButtonText: {
    fontSize: 13,
    fontWeight: "800",
  },
  card: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 22,
    gap: 10,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.8,
  },
  description: {
    fontSize: 16,
    lineHeight: 25,
  },
  metaGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 4,
  },
  metaItem: {
    flex: 1,
    minWidth: 180,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  metaLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  metaValue: {
    fontSize: 15,
    fontWeight: "700",
  },
  attributionRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    marginTop: 6,
  },
});
