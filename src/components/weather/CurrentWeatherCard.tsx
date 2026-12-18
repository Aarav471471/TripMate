import { StyleSheet, Text, View } from "react-native";
import type { HomeColors } from "@/components/home/theme";
import { weatherCondition } from "@/features/weather/weatherCodes";
import type { CurrentWeather } from "@/types/weather";

type Props = { current: CurrentWeather; colors: HomeColors };

export function WeatherDetails({ current, colors }: Props) {
  const metrics = [
    { label: "Humidity", value: current.humidity, unit: "%" },
    { label: "Wind", value: current.windSpeed, unit: " km/h" },
    { label: "Precipitation", value: current.precipitation, unit: " mm" },
  ];

  return (
    <View style={styles.metrics}>
      {metrics.map(({ label, value, unit }) => (
        <View key={label} style={{ flexGrow: 1 }}>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{label}</Text>
          <Text style={[styles.value, { color: colors.ink }]}>
            {value === null ? "—" : value + unit}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function CurrentWeatherCard({ current, colors }: Props) {
  const { icon, label } = weatherCondition(current.code, current.isDay);
  return (
    <View style={{ gap: 16 }}>
      <View style={styles.summary}>
        <Text style={[styles.temperature, { color: colors.ink }]}>
          {Math.round(current.temperature)}°C
        </Text>
        <View style={{ flexGrow: 1, flexBasis: 80 }}>
          <Text style={[styles.value, { color: colors.ink }]}>{label}</Text>
          {current.feelsLike !== null && (
            <Text style={{ color: colors.muted }}>Feels like {Math.round(current.feelsLike)}°C</Text>
          )}
          {current.isDay !== null && (
            <Text style={{ color: colors.accent }}>{current.isDay ? "Day" : "Night"}</Text>
          )}
        </View>
        <Text accessible={false} style={{ fontSize: 36 }}>{icon}</Text>
      </View>
      <WeatherDetails current={current} colors={colors} />
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  temperature: { fontSize: 44, fontWeight: "700", letterSpacing: -2 },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  value: { fontSize: 15, fontWeight: "700", lineHeight: 22 },
});
