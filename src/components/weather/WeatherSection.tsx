import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { ExternalLink } from "@/components/external-link";
import { homeTheme, type HomeColors } from "@/components/home/theme";
import { useThemeMode } from "@/context/theme-mode";
import { useWeather } from "@/features/weather/useWeather";
import { CurrentWeatherCard } from "./CurrentWeatherCard";
import { WeeklyForecast } from "./WeeklyForecast";

export type WeatherSectionProps = {
  latitude: number;
  longitude: number;
  destinationName: string;
};

export function WeatherLoading({ colors }: { colors: HomeColors }) {
  return (
    <View style={styles.row}>
      <ActivityIndicator color={colors.accent} />
      <Text style={{ color: colors.muted }}>Loading weather…</Text>
    </View>
  );
}

export function WeatherError({ message, colors }: { message: string; colors: HomeColors }) {
  return <Text accessibilityRole="alert" style={{ color: colors.ink }}>{message}</Text>;
}

export function WeatherSection({ latitude, longitude, destinationName }: WeatherSectionProps) {
  const { colorMode } = useThemeMode();
  const colors = homeTheme[colorMode];
  const { data, error, loading, refresh } = useWeather(latitude, longitude);

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.row}>
        <Text style={[styles.title, { color: colors.ink }]}>{destinationName}</Text>
        {!loading && (
          <Pressable accessibilityRole="button" onPress={refresh}
            style={[styles.action, { backgroundColor: colors.pale }]}>
            <Text style={{ color: colors.accent, fontWeight: "700" }}>{error ? "Retry" : "Refresh"}</Text>
          </Pressable>
        )}
      </View>
      {loading && <WeatherLoading colors={colors} />}
      {error && <WeatherError message={error} colors={colors} />}
      {data && (
        <>
          <CurrentWeatherCard current={data.current} colors={colors} />
          <WeeklyForecast days={data.daily} colors={colors} />
          <View style={styles.row}>
            <ExternalLink href="https://open-meteo.com/" style={{ color: colors.accent, fontSize: 12 }}>
              Weather by Open-Meteo
            </ExternalLink>
            <ExternalLink href="https://creativecommons.org/licenses/by/4.0/" style={{ color: colors.muted, fontSize: 12 }}>
              CC BY 4.0
            </ExternalLink>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 20, borderWidth: 1, gap: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  title: { flex: 1, fontSize: 22, fontWeight: "700" },
  action: { paddingHorizontal: 14, minHeight: 44, justifyContent: "center", borderRadius: 14 },
});
