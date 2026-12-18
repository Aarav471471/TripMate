import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { ExternalLink } from "@/components/external-link";
import type { HomeColors } from "@/components/home/theme";
import { useThemeMode } from "@/context/theme-mode";
import { useWeather } from "@/features/weather/useWeather";
import { weatherCondition } from "@/features/weather/weatherCodes";
import { homeTheme } from "@/components/home/theme";

type Props = {
  latitude: number;
  longitude: number;
  destinationName: string;
};

/**
 * Compact single-bar weather summary reusing the existing useWeather hook
 * and weather cache for the Explore screen.
 */
export function CompactWeatherBar({ latitude, longitude, destinationName }: Props) {
  const { colorMode } = useThemeMode();
  const colors: HomeColors = homeTheme[colorMode];
  const { data, error, loading, refresh } = useWeather(latitude, longitude);

  const today = data?.daily[0];
  const condition = data
    ? weatherCondition(data.current.code, data.current.isDay)
    : null;

  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      {loading ? (
        <View style={styles.row}>
          <ActivityIndicator size="small" color={colors.accent} />
          <Text style={[styles.mutedText, { color: colors.muted }]}>
            Loading weather for {destinationName}…
          </Text>
        </View>
      ) : error ? (
        <View style={styles.rowBetween}>
          <Text style={[styles.mutedText, { color: colors.muted, flex: 1 }]}>
            {error}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={refresh}
            style={[styles.retryBtn, { backgroundColor: colors.pale }]}
          >
            <Text style={{ color: colors.accent, fontWeight: "700", fontSize: 12 }}>
              Retry weather
            </Text>
          </Pressable>
        </View>
      ) : data && condition ? (
        <View style={styles.rowBetween}>
          <View style={styles.summaryRow}>
            <Text accessible={false} style={styles.icon}>
              {condition.icon}
            </Text>
            <Text style={[styles.temp, { color: colors.ink }]}>
              {Math.round(data.current.temperature)}°C
            </Text>
            <View style={{ gap: 2 }}>
              <Text style={[styles.condition, { color: colors.ink }]}>
                {condition.label} · {destinationName}
              </Text>
              <Text style={[styles.meta, { color: colors.muted }]}>
                {today ? `H ${Math.round(today.high)}° / L ${Math.round(today.low)}°` : ""}
                {data.current.humidity !== null ? ` · Humidity ${data.current.humidity}%` : ""}
                {data.current.windSpeed !== null ? ` · Wind ${data.current.windSpeed} km/h` : ""}
              </Text>
            </View>
          </View>

          <ExternalLink
            href="https://open-meteo.com/"
            style={{ color: colors.accent, fontSize: 11, fontWeight: "700" }}
          >
            Open-Meteo
          </ExternalLink>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    minWidth: 200,
  },
  icon: { fontSize: 28 },
  temp: { fontSize: 24, fontWeight: "800" },
  condition: { fontSize: 14, fontWeight: "700" },
  meta: { fontSize: 12 },
  mutedText: { fontSize: 13 },
  retryBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
});
