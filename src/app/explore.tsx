import { Image } from "expo-image";
import { router } from "expo-router";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentRef,
} from "react";
import {
  ActivityIndicator,
  Animated,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ExternalLink } from "@/components/external-link";
import { DestinationSearch } from "@/components/home/DestinationSearch";
import { DestinationSuggestions } from "@/components/home/DestinationSuggestions";
import { RecentDestinations } from "@/components/home/RecentDestinations";
import { homeTheme } from "@/components/home/theme";
import { PlaceCard } from "@/components/places/PlaceCard";
import { CompactWeatherBar } from "@/components/weather/CompactWeatherBar";
import { useThemeMode } from "@/context/theme-mode";
import {
  clearRecentDestinations,
  clearSelectedDestination,
  formatDestinationLocation,
  setSelectedDestination,
  useRecentDestinations,
  useSelectedDestination,
} from "@/features/destinations/selectedDestination";
import {
  MIN_SEARCH_LENGTH,
  useDestinationSearch,
} from "@/features/destinations/useDestinationSearch";
import {
  clearPlaceFilters,
  filterPlaces,
} from "@/features/discovery/placeFilters";
import { useNearbyPlaces } from "@/features/discovery/useNearbyPlaces";
import { categories, mockPlaces } from "@/features/places/mockPlaces";
import { resolveNearbyPlace } from "@/features/places/placeRegistry";
import {
  placeTheme,
  type PlaceThemeColors,
} from "@/features/places/placeTheme";
import type { Destination } from "@/types/destination";

type Category = (typeof categories)[number];
type Colors = PlaceThemeColors;
const subscribe = () => () => {};
const client = () => true;
const server = () => false;

function PlacesState({
  kind,
  colors,
  titleOverride,
  bodyOverride,
  actionLabel,
  onRetry,
}: {
  kind: "loading" | "empty" | "error";
  colors: Colors;
  titleOverride?: string;
  bodyOverride?: string;
  actionLabel?: string;
  onRetry?: () => void;
}) {
  const copy = {
    loading: ["Finding real places", "Loading nearby places from OpenStreetMap."],
    empty: [
      "No matching places",
      "Try another name or category. Filters run locally on retrieved results.",
    ],
    error: [
      "Places are unavailable",
      "We could not load nearby places. Please try again.",
    ],
  }[kind];
  return (
    <View
      style={[
        styles.state,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      {kind === "loading" ? (
        <ActivityIndicator
          size="large"
          color={colors.accent}
          style={{ marginBottom: 12 }}
        />
      ) : (
        <Text style={[styles.stateIcon, { color: colors.accent }]}>
          {kind === "error" ? "!" : "✳"}
        </Text>
      )}
      <Text style={[styles.stateTitle, { color: colors.ink }]}>
        {titleOverride ?? copy[0]}
      </Text>
      <Text style={[styles.stateBody, { color: colors.muted }]}>
        {bodyOverride ?? copy[1]}
      </Text>
      {onRetry && (
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          style={[styles.stateButton, { backgroundColor: colors.accent }]}
        >
          <Text style={[styles.stateButtonText, { color: colors.background }]}>
            {actionLabel ?? (kind === "error" ? "Try again" : "Clear filters")}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { colorMode, toggleColorMode } = useThemeMode();
  const colors = placeTheme[colorMode];
  const homeColors = homeTheme[colorMode];

  const selectedDestination = useSelectedDestination();
  const recentDestinations = useRecentDestinations();
  const destSearch = useDestinationSearch();
  const destInputRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  const [editingDestination, setEditingDestination] = useState(false);

  const nearby = useNearbyPlaces(selectedDestination);

  const [category, setCategory] = useState<Category>("All");
  const [hoveredCategory, setHoveredCategory] = useState<Category | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const [modeHovered, setModeHovered] = useState(false);
  const [query, setQuery] = useState("");
  const [intro] = useState(() => new Animated.Value(0));
  const [heroHover] = useState(() => new Animated.Value(0));
  const [heroHovered, setHeroHovered] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const sectionY = useRef(0);
  const hydrated = useSyncExternalStore(subscribe, client, server);
  const isWide = width >= 760;
  const cardWidth: `${number}%` =
    width >= 1120 ? "31.8%" : isWide ? "48.5%" : "100%";

  useEffect(() => {
    Animated.timing(intro, {
      toValue: 1,
      duration: 650,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [intro]);

  const handleSelectDestination = (destination: Destination) => {
    const defaults = clearPlaceFilters();
    setSelectedDestination(destination);
    setCategory(defaults.category ?? "All");
    setQuery(defaults.searchQuery);
    setEditingDestination(false);
    destSearch.clear();
    Keyboard.dismiss();
  };

  const handleClearDestination = () => {
    const defaults = clearPlaceFilters();
    clearSelectedDestination();
    setCategory(defaults.category ?? "All");
    setQuery(defaults.searchQuery);
    setEditingDestination(true);
  };

  const destinationLocation = selectedDestination
    ? formatDestinationLocation(selectedDestination)
    : "";
  const fullDestinationLabel = selectedDestination
    ? destinationLocation
      ? `${selectedDestination.name}, ${destinationLocation}`
      : selectedDestination.name
    : "";

  const filteredResult = useMemo(
    () =>
      filterPlaces(nearby.places, {
        category,
        searchQuery: query,
      }),
    [nearby.places, category, query],
  );

  const hasActiveFilters = category !== "All" || query.trim().length > 0;

  const openPlace = (id: string) => {
    router.push({
      pathname: "/place/[id]",
      params: { id, from: "explore" },
    });
  };

  const reset = () => {
    const defaults = clearPlaceFilters();
    setQuery(defaults.searchQuery);
    setCategory(defaults.category ?? "All");
  };

  const animateHero = (toValue: number) =>
    Animated.spring(heroHover, {
      toValue,
      useNativeDriver: Platform.OS !== "web",
      friction: 8,
      tension: 65,
    }).start();

  if (!hydrated)
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;

  const showDestinationPicker = !selectedDestination || editingDestination;
  const isDestQueryActive = destSearch.trimmedQuery.length >= MIN_SEARCH_LENGTH;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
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
              / EXPLORE
            </Text>
          </Text>
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel="Dark mode"
            accessibilityState={{ checked: colorMode === "dark" }}
            onPress={toggleColorMode}
            onHoverIn={() => setModeHovered(true)}
            onHoverOut={() => setModeHovered(false)}
            style={({ pressed }) => [
              styles.modeToggle,
              {
                backgroundColor: modeHovered ? colors.pale : colors.surface,
                borderColor: modeHovered ? colors.accent : colors.border,
                opacity: pressed ? 0.75 : 1,
                transform: [{ translateY: modeHovered ? -2 : 0 }],
              },
            ]}
          >
            <Text style={[styles.modeToggleText, { color: colors.ink }]}>
              {colorMode === "dark" ? "☾ Dark" : "☀ Light"}
            </Text>
          </Pressable>
        </View>

        <Animated.View
          style={{
            opacity: intro,
            transform: [
              {
                translateY: intro.interpolate({
                  inputRange: [0, 1],
                  outputRange: [14, 0],
                }),
              },
            ],
          }}
        >
          <View style={styles.headingWrap}>
            <Text style={[styles.eyebrow, { color: colors.accent }]}>
              {selectedDestination
                ? `EXPLORING ${selectedDestination.name.toUpperCase()}`
                : "YOUR NEXT DISCOVERY STARTS HERE"}
            </Text>
            <Text style={[styles.heading, { color: colors.ink }]}>
              {selectedDestination
                ? selectedDestination.name
                : "Explore Places"}
              <Text style={{ color: colors.accent }}>.</Text>
            </Text>
            <Text style={[styles.subtitle, { color: colors.muted }]}>
              {selectedDestination
                ? fullDestinationLabel ||
                  "Real nearby places from OpenStreetMap within 3 km."
                : "Choose a destination to discover real restaurants, cafes, hotels, parks, museums and attractions."}
            </Text>
          </View>

          {/* Destination selection / switcher bar (separate from place search) */}
          <View
            style={[
              styles.destinationPanel,
              {
                backgroundColor: colors.pale,
                borderColor: colors.border,
              },
            ]}
          >
            {selectedDestination ? (
              <View style={styles.selectedBar}>
                <View style={{ flex: 1, minWidth: 180 }}>
                  <Text style={[styles.destLabel, { color: colors.accent }]}>
                    ACTIVE DESTINATION
                  </Text>
                  <Text style={[styles.destTitle, { color: colors.ink }]}>
                    {fullDestinationLabel}
                  </Text>
                </View>

                <View style={styles.destActions}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      setEditingDestination((prev) => {
                        const next = !prev;
                        if (next) {
                          setTimeout(() => destInputRef.current?.focus(), 50);
                        } else {
                          destSearch.clear();
                        }
                        return next;
                      });
                    }}
                    style={[
                      styles.destBtn,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.destBtnText, { color: colors.accent }]}>
                      {editingDestination ? "Done" : "Change destination"}
                    </Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    onPress={handleClearDestination}
                    style={[
                      styles.destBtn,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.destBtnText, { color: colors.muted }]}>
                      Clear
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={{ gap: 4 }}>
                <Text style={[styles.destLabel, { color: colors.accent }]}>
                  SELECT A DESTINATION
                </Text>
                <Text style={[styles.destPrompt, { color: colors.ink }]}>
                  Search a city or town to explore nearby places and weather.
                </Text>
              </View>
            )}

            {showDestinationPicker && (
              <View style={{ gap: 12 }}>
                <DestinationSearch
                  query={destSearch.query}
                  onChangeQuery={destSearch.setQuery}
                  onClear={destSearch.clear}
                  loading={destSearch.loading}
                  showMinLengthHint={destSearch.status === "too-short"}
                  colors={homeColors}
                  inputRef={destInputRef}
                />

                <DestinationSuggestions
                  status={destSearch.status}
                  trimmedQuery={destSearch.trimmedQuery}
                  results={destSearch.results}
                  error={destSearch.error}
                  colors={homeColors}
                  isDark={colorMode === "dark"}
                  onSelect={handleSelectDestination}
                  onRetry={destSearch.retry}
                  onClear={destSearch.clear}
                />

                {!isDestQueryActive && recentDestinations.length > 0 && (
                  <RecentDestinations
                    destinations={recentDestinations}
                    selectedId={selectedDestination?.id}
                    colors={homeColors}
                    onSelect={handleSelectDestination}
                    onClear={clearRecentDestinations}
                  />
                )}
              </View>
            )}
          </View>

          {selectedDestination ? (
            <View style={{ marginBottom: 20 }}>
              <CompactWeatherBar
                latitude={selectedDestination.latitude}
                longitude={selectedDestination.longitude}
                destinationName={selectedDestination.name}
              />
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Explore attractions"
            onPress={() => {
              setCategory("Attractions");
              scrollRef.current?.scrollTo({
                y: Math.max(0, sectionY.current - 12),
                animated: true,
              });
            }}
            onHoverIn={() => {
              setHeroHovered(true);
              animateHero(1);
            }}
            onHoverOut={() => {
              setHeroHovered(false);
              animateHero(0);
            }}
            onPressIn={() => animateHero(0.6)}
            onPressOut={() => animateHero(heroHovered ? 1 : 0)}
            style={styles.hero}
          >
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                {
                  transform: [
                    {
                      scale: heroHover.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 1.08],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Image
                source={mockPlaces[3].image}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
              />
            </Animated.View>
            <View style={[StyleSheet.absoluteFill, styles.heroShade]} />
            <View style={styles.heroContent}>
              <Text style={styles.heroLabel}>✦ GO SOMEWHERE NEW</Text>
              <Text style={styles.heroTitle}>
                {selectedDestination
                  ? `Discover ${selectedDestination.name} around you.`
                  : "Every great trip starts with curiosity."}
              </Text>
              <Text style={styles.heroDescription}>
                {selectedDestination
                  ? "Filter attractions, cafes, restaurants, hotels, parks, and museums sorted by distance."
                  : "Search a destination above to unlock live nearby places."}
              </Text>
              <Animated.View
                style={[
                  styles.heroCta,
                  {
                    transform: [
                      {
                        translateX: heroHover.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, 7],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Text style={styles.heroCtaText}>Explore attractions →</Text>
              </Animated.View>
            </View>
          </Pressable>
        </Animated.View>

        <View
          style={styles.sectionHeader}
          onLayout={(event) => {
            sectionY.current = event.nativeEvent.layout.y;
          }}
        >
          <View>
            <Text style={[styles.sectionEyebrow, { color: colors.accent }]}>
              {selectedDestination
                ? `NEAR ${selectedDestination.name.toUpperCase()}`
                : "MADE FOR EXPLORING"}
            </Text>
            <Text style={[styles.sectionTitle, { color: colors.ink }]}>
              Find your place
            </Text>
          </View>
          <View style={styles.countWrap}>
            {selectedDestination && !nearby.loading && !nearby.error && (
              <Text style={[styles.count, { color: colors.muted }]}>
                {hasActiveFilters
                  ? `${filteredResult.count} of ${nearby.places.length} places`
                  : `${filteredResult.count} places`}
              </Text>
            )}
            {selectedDestination && hasActiveFilters && (
              <Pressable
                accessibilityRole="button"
                onPress={reset}
                style={[styles.clearFilterBtn, { backgroundColor: colors.pale }]}
              >
                <Text style={[styles.clearFilterText, { color: colors.accent }]}>
                  Clear filters
                </Text>
              </Pressable>
            )}
          </View>
        </View>

        <View
          style={[
            styles.search,
            {
              backgroundColor: colors.surface,
              borderColor: searchFocused ? colors.accent : colors.border,
              shadowOpacity: searchFocused ? 0.12 : 0,
            },
          ]}
        >
          <Text style={[styles.searchIcon, { color: colors.accent }]}>⌕</Text>
          <TextInput
            accessibilityLabel="Search nearby places"
            placeholder={
              selectedDestination
                ? `Search nearby places in ${selectedDestination.name}...`
                : "Select a destination first to search places..."
            }
            placeholderTextColor={colors.muted}
            value={query}
            onChangeText={setQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            editable={Boolean(selectedDestination)}
            returnKeyType="search"
            style={[styles.searchInput, { color: colors.ink }]}
          />
          {query.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear place search"
              onPress={() => setQuery("")}
              hitSlop={12}
            >
              <Text style={[styles.clearIcon, { color: colors.muted }]}>✕</Text>
            </Pressable>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {categories.map((item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected: item === category }}
              onPress={() => setCategory(item)}
              onHoverIn={() => setHoveredCategory(item)}
              onHoverOut={() => setHoveredCategory(null)}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor:
                    item === category
                      ? colors.accent
                      : hoveredCategory === item
                        ? colors.pale
                        : colors.surface,
                  borderColor:
                    item === category ? colors.accent : colors.border,
                  opacity: pressed ? 0.7 : 1,
                  transform: [
                    {
                      translateY:
                        hoveredCategory === item && item !== category ? -3 : 0,
                    },
                  ],
                  elevation: hoveredCategory === item ? 3 : 0,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: item === category ? colors.background : colors.ink },
                ]}
              >
                {item}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {!selectedDestination ? (
          <PlacesState
            kind="empty"
            colors={colors}
            titleOverride="No destination selected"
            bodyOverride="Search and select a destination above (like Manali, Jaipur, or Paris) to discover real nearby places."
            actionLabel="Search destination"
            onRetry={() => {
              setEditingDestination(true);
              scrollRef.current?.scrollTo({ y: 0, animated: true });
              setTimeout(() => destInputRef.current?.focus(), 150);
            }}
          />
        ) : nearby.loading ? (
          <PlacesState kind="loading" colors={colors} />
        ) : nearby.error ? (
          <PlacesState
            kind="error"
            colors={colors}
            bodyOverride={nearby.error}
            onRetry={nearby.retry}
          />
        ) : nearby.places.length === 0 ? (
          <PlacesState
            kind="empty"
            colors={colors}
            titleOverride={`No places found near ${selectedDestination.name}`}
            bodyOverride="OpenStreetMap returned no matching places within 3 km. Try switching to another nearby city."
            actionLabel="Change destination"
            onRetry={() => {
              setEditingDestination(true);
              scrollRef.current?.scrollTo({ y: 0, animated: true });
              setTimeout(() => destInputRef.current?.focus(), 150);
            }}
          />
        ) : filteredResult.count === 0 ? (
          <PlacesState
            kind="empty"
            colors={colors}
            onRetry={reset}
          />
        ) : (
          <View style={styles.grid}>
            {filteredResult.places.map((place, index) => (
              <PlaceCard
                key={place.id}
                place={resolveNearbyPlace(
                  place,
                  fullDestinationLabel,
                  selectedDestination.name,
                )}
                index={index}
                colors={colors}
                width={cardWidth}
                onOpen={openPlace}
              />
            ))}
          </View>
        )}

        <View style={styles.attributionFooter}>
          <Text style={[styles.footerText, { color: colors.muted }]}>
            Places data ©{" "}
          </Text>
          <ExternalLink
            href="https://www.openstreetmap.org/copyright"
            style={{ color: colors.accent, fontSize: 12 }}
          >
            OpenStreetMap contributors
          </ExternalLink>
          <Text style={[styles.footerText, { color: colors.muted }]}>
            {" "}(ODbL) · Weather by{" "}
          </Text>
          <ExternalLink
            href="https://open-meteo.com/"
            style={{ color: colors.accent, fontSize: 12 }}
          >
            Open-Meteo
          </ExternalLink>
        </View>
      </ScrollView>
    </View>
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
    gap: 12,
    marginBottom: 40,
  },
  brand: {
    fontSize: 12,
    letterSpacing: 1.5,
    fontWeight: "800",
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
  headingWrap: { marginBottom: 20 },
  eyebrow: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2.3,
    marginBottom: 9,
  },
  heading: {
    fontSize: 43,
    lineHeight: 53,
    fontWeight: "800",
    letterSpacing: -2,
  },
  subtitle: { fontSize: 16, lineHeight: 25, marginTop: 5 },
  destinationPanel: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    gap: 14,
    marginBottom: 16,
  },
  selectedBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 12,
  },
  destLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  destTitle: {
    fontSize: 17,
    fontWeight: "800",
  },
  destPrompt: {
    fontSize: 15,
    fontWeight: "600",
  },
  destActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  destBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  destBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  hero: {
    height: 240,
    borderRadius: 22,
    overflow: "hidden",
    justifyContent: "flex-end",
    padding: 26,
  },
  heroShade: { backgroundColor: "rgba(8, 29, 27, 0.5)" },
  heroContent: { maxWidth: 600 },
  heroLabel: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 8,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "800",
    letterSpacing: -1,
  },
  heroDescription: { color: "#EDF5EE", fontSize: 14, marginTop: 8 },
  heroCta: {
    alignSelf: "flex-start",
    marginTop: 18,
    borderRadius: 100,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  heroCtaText: { color: "#18302E", fontSize: 12, fontWeight: "800" },
  sectionHeader: {
    marginTop: 42,
    marginBottom: 18,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 10,
  },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 30,
    lineHeight: 38,
    fontWeight: "800",
    letterSpacing: -1,
  },
  countWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingBottom: 4,
  },
  count: { fontSize: 12, fontWeight: "700" },
  clearFilterBtn: {
    borderRadius: 100,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  clearFilterText: { fontSize: 12, fontWeight: "700" },
  search: {
    height: 54,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 17,
    gap: 10,
    shadowColor: "#157367",
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
  },
  searchIcon: { fontSize: 27, lineHeight: 30 },
  searchInput: { flex: 1, fontSize: 14 },
  clearIcon: { fontSize: 16, paddingHorizontal: 5 },
  chips: { gap: 9, paddingVertical: 18 },
  chip: {
    borderWidth: 1,
    borderRadius: 100,
    paddingHorizontal: 17,
    paddingVertical: 10,
  },
  chipText: { fontSize: 13, fontWeight: "700" },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 19,
    marginTop: 2,
  },
  state: {
    borderWidth: 1,
    borderRadius: 18,
    alignItems: "center",
    paddingVertical: 58,
    paddingHorizontal: 20,
  },
  stateIcon: { fontSize: 34, marginBottom: 8 },
  stateTitle: { fontSize: 23, fontWeight: "800", textAlign: "center" },
  stateBody: { fontSize: 14, textAlign: "center", marginTop: 7, maxWidth: 460 },
  stateButton: {
    marginTop: 22,
    borderRadius: 100,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  stateButtonText: { fontSize: 13, fontWeight: "800" },
  attributionFooter: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
    marginTop: 40,
  },
  footerText: { fontSize: 12 },
});
