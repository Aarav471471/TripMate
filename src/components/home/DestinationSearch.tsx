import { useState, type ComponentRef, type RefObject } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { HomeColors } from "./theme";

type Props = {
  query: string;
  onChangeQuery: (value: string) => void;
  onClear: () => void;
  loading: boolean;
  showMinLengthHint: boolean;
  colors: HomeColors;
  inputRef?: RefObject<ComponentRef<typeof TextInput> | null>;
};

export function DestinationSearch({
  query,
  onChangeQuery,
  onClear,
  loading,
  showMinLengthHint,
  colors,
  inputRef,
}: Props) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.search,
          {
            backgroundColor: colors.surface,
            borderColor: focused ? colors.accent : colors.border,
          },
        ]}
      >
        <Text style={{ fontSize: 25, color: colors.accent }}>⌕</Text>

        <TextInput
          ref={inputRef}
          accessibilityLabel="Search destinations"
          placeholder="Search destinations..."
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={onChangeQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, { color: colors.ink }]}
          returnKeyType="search"
          autoCorrect={false}
        />

        {loading && <ActivityIndicator size="small" color={colors.accent} />}

        {query.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={onClear}
            hitSlop={10}
          >
            <Text style={{ color: colors.accent, fontSize: 23 }}>×</Text>
          </Pressable>
        )}
      </View>

      {showMinLengthHint && (
        <Text style={[styles.hint, { color: colors.muted }]}>
          Type at least 3 characters to search real destinations.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    maxWidth: 720,
    width: "100%",
    gap: 8,
    marginTop: 8,
  },
  search: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 16,
    minHeight: 60,
    paddingHorizontal: 17,
    gap: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 15,
  },
  hint: {
    fontSize: 12,
    paddingHorizontal: 4,
  },
});
