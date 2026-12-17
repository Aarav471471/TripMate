import { useState, useEffect, useCallback, useRef } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  View,
  Animated,
  Easing,
  Platform,
} from "react-native";
import { searchDestinations } from "@/services/destinationService";
import type { Destination } from "@/types/trip";
import type { TripsThemeColors } from "@/components/trips/TripCard";

type Props = {
  value: Destination | null;
  onChange: (destination: Destination | null) => void;
  colors: TripsThemeColors;
  disabled?: boolean;
};

function formatLocation(dest: Destination): string {
  return [dest.region, dest.country].filter(Boolean).join(", ") || "Global";
}

export function TripDestinationField({
  value,
  onChange,
  colors,
  disabled,
}: Props) {
  const [query, setQuery] = useState(value?.name ?? "");
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    setQuery(value?.name ?? "");
  }
  const [suggestions, setSuggestions] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [focused, setFocused] = useState(false);
  const dropdownAnim = useState(() => new Animated.Value(0))[0];
  const inputAnim = useState(() => new Animated.Value(0))[0];
  const requestSeq = useRef(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    Animated.timing(dropdownAnim, {
      toValue: showDropdown ? 1 : 0,
      duration: showDropdown ? 180 : 120,
      easing: showDropdown ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [showDropdown, dropdownAnim]);

  useEffect(() => {
    Animated.timing(inputAnim, {
      toValue: focused || showDropdown ? 1 : 0,
      duration: 150,
      useNativeDriver: false,
    }).start();
  }, [focused, showDropdown, inputAnim]);

  const runSearch = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      setSearchError(null);
      setLoading(false);
      return;
    }

    const seq = ++requestSeq.current;
    setLoading(true);
    setSearchError(null);

    try {
      const results = await searchDestinations(trimmed);
      if (seq !== requestSeq.current) return;
      setSuggestions(results);
    } catch (err) {
      if (seq !== requestSeq.current) return;
      setSuggestions([]);
      setSearchError(
        err instanceof Error ? err.message : "Could not search destinations."
      );
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, []);

  const handleSearchChange = useCallback(
    (text: string) => {
      setQuery(text);
      if (value && text !== value.name) {
        onChange(null);
      }
      setShowDropdown(true);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (text.trim().length < 3) {
        setSuggestions([]);
        setSearchError(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      debounceRef.current = setTimeout(() => {
        runSearch(text);
      }, 280);
    },
    [onChange, runSearch, value]
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const selectDestination = (dest: Destination) => {
    onChange(dest);
    setQuery(dest.name);
    setShowDropdown(false);
    setFocused(false);
    setSearchError(null);
  };

  const clearDestination = () => {
    onChange(null);
    setQuery("");
    setSuggestions([]);
    setSearchError(null);
    setShowDropdown(false);
    inputRef.current?.focus();
  };

  useEffect(() => {
    if (Platform.OS !== "web") return;
    const handleBlur = () => {
      setTimeout(() => setShowDropdown(false), 200);
    };
    window.addEventListener("blur", handleBlur);
    return () => window.removeEventListener("blur", handleBlur);
  }, []);

  const dropdownStyle = {
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
    marginTop: 6,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    zIndex: 60,
    maxHeight: 260,
    shadowColor: colors.unexpected,
    shadowOpacity: 0.22,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  } as const;

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.inputWrap,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: focused || showDropdown ? colors.unexpected : colors.border,
            borderWidth: 1,
            borderTopWidth: 1,
            borderTopColor: colors.borderHighlight || colors.border,
            shadowColor: colors.unexpected,
            shadowOpacity: inputAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.16],
            }),
            shadowRadius: inputAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 12],
            }),
          },
        ]}
      >
        <TextInput
          ref={inputRef}
          style={[styles.input, { color: colors.ink }]}
          value={query}
          onChangeText={handleSearchChange}
          onFocus={() => {
            setFocused(true);
            if (query.trim().length >= 3 && !value) {
              setShowDropdown(true);
              runSearch(query);
            }
          }}
          onBlur={() => setFocused(false)}
          placeholder="Search city or destination (e.g., Manali)"
          placeholderTextColor={colors.muted}
          selectionColor={colors.unexpected}
          autoCapitalize="words"
          autoCorrect={false}
          editable={!disabled}
          accessibilityLabel="Search destination"
        />
        {loading && (
          <ActivityIndicator
            size="small"
            color={colors.unexpected}
            style={styles.spinner}
          />
        )}
        {(value || query.length > 0) && !disabled && (
          <Pressable
            onPress={clearDestination}
            style={styles.clearBtn}
            accessibilityRole="button"
            accessibilityLabel="Clear destination"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={[styles.clearText, { color: colors.muted }]}>✕</Text>
          </Pressable>
        )}
      </Animated.View>

      {value !== null && !showDropdown && (
        <View
          style={[
            styles.selectedBadge,
            {
              backgroundColor: colors.paleUnexpected || colors.pale,
              borderColor: colors.unexpected,
            },
          ]}
        >
          <Text style={[styles.selectedText, { color: colors.ink }]}>
            ⌖ {value.name} · {formatLocation(value)}
          </Text>
          <Text style={[styles.coordsText, { color: colors.muted }]}>
            {value.latitude.toFixed(2)}°, {value.longitude.toFixed(2)}°
          </Text>
          {!disabled && (
            <Pressable
              onPress={clearDestination}
              accessibilityRole="button"
              accessibilityLabel="Change destination"
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Text style={[styles.changeText, { color: colors.unexpected }]}>
                Change
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {showDropdown && (
        <Animated.View
          pointerEvents="auto"
          style={[
            dropdownStyle,
            {
              opacity: dropdownAnim,
              transform: [
                {
                  translateY: dropdownAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-6, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            style={{ maxHeight: 256 }}
          >
            {query.trim().length < 3 ? (
              <Text style={[styles.stateText, { color: colors.muted }]}>
                Type at least 3 characters to search real destinations…
              </Text>
            ) : loading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={colors.unexpected} />
                <Text style={[styles.stateText, { color: colors.muted }]}>
                  Searching destinations…
                </Text>
              </View>
            ) : searchError ? (
              <View style={styles.errorBox}>
                <Text style={[styles.errorMsg, { color: colors.error }]}>
                  {searchError}
                </Text>
                <Pressable
                  onPress={() => runSearch(query)}
                  style={[styles.retryBtn, { backgroundColor: colors.unexpected }]}
                >
                  <Text style={[styles.retryText, { color: colors.background }]}>
                    Retry
                  </Text>
                </Pressable>
              </View>
            ) : suggestions.length === 0 ? (
              <Text style={[styles.stateText, { color: colors.muted }]}>
                No destinations found for &ldquo;{query.trim()}&rdquo;
              </Text>
            ) : (
              suggestions.map((dest) => (
                <Pressable
                  key={dest.id}
                  onPress={() => selectDestination(dest)}
                  style={({ pressed }) => [
                    styles.suggestionRow,
                    {
                      borderBottomColor: colors.border,
                      backgroundColor: pressed
                        ? colors.paleUnexpected || colors.pale
                        : "transparent",
                    },
                  ]}
                >
                  <View style={[styles.pinBadge, { backgroundColor: colors.paleUnexpected || colors.pale }]}>
                    <Text style={{ color: colors.unexpected, fontSize: 15 }}>⌖</Text>
                  </View>
                  <View style={styles.suggestionInfo}>
                    <Text style={[styles.suggestionName, { color: colors.ink }]}>
                      {dest.name}
                    </Text>
                    <Text style={[styles.suggestionMeta, { color: colors.muted }]}>
                      {formatLocation(dest)} · {dest.latitude.toFixed(2)}°,{" "}
                      {dest.longitude.toFixed(2)}°
                    </Text>
                  </View>
                  {Boolean(value?.id === dest.id) && (
                    <Text style={[styles.suggestionCheck, { color: colors.unexpected }]}>
                      ✓
                    </Text>
                  )}
                </Pressable>
              ))
            )}
          </ScrollView>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: "relative", zIndex: 40 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    overflow: "hidden",
  },
  input: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
  },
  spinner: {
    marginRight: 8,
  },
  clearBtn: {
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  clearText: {
    fontSize: 15,
    fontWeight: "700",
  },
  selectedBadge: {
    marginTop: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  selectedText: {
    fontSize: 12,
    fontWeight: "700",
    flex: 1,
  },
  coordsText: {
    fontSize: 11,
    fontWeight: "600",
  },
  changeText: {
    fontSize: 11,
    fontWeight: "800",
    marginLeft: 4,
  },
  suggestionRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 12,
    borderBottomWidth: 1,
  },
  pinBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionInfo: {
    flex: 1,
    gap: 2,
  },
  suggestionName: {
    fontSize: 14,
    fontWeight: "700",
  },
  suggestionMeta: {
    fontSize: 12,
  },
  suggestionCheck: {
    fontSize: 16,
    fontWeight: "800",
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 16,
  },
  stateText: {
    padding: 16,
    fontSize: 13,
    textAlign: "center",
  },
  errorBox: {
    padding: 14,
    alignItems: "center",
    gap: 10,
  },
  errorMsg: {
    fontSize: 12,
    textAlign: "center",
  },
  retryBtn: {
    borderRadius: 100,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  retryText: {
    fontSize: 12,
    fontWeight: "700",
  },
});
