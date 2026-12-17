import { StyleSheet, Text, View } from "react-native";
import type { HomeColors } from "@/components/home/theme";
import { weatherCondition } from "@/features/weather/weatherCodes";
import type { DailyForecast } from "@/types/weather";

// Open-Meteo already supplies local calendar dates. Keep the device timezone out of formatting.
const dateLabel = new Intl.DateTimeFormat("en-GB", {
  weekday: "short", day: "numeric", month: "short", timeZone: "UTC",
});

export function ForecastCard({ day, colors }: { day: DailyForecast; colors: HomeColors }) {
  const { label, icon } = weatherCondition(day.code);
  const chance = day.precipitationProbability;
  return (
    <View style={[styles.card, { backgroundColor: colors.background }]}>
      <Text style={[styles.bold, { color: colors.ink }]}>{dateLabel.format(new Date(day.date))}</Text>
      <Text accessible={false} style={{ fontSize: 28 }}>{icon}</Text>
      <Text style={{ color: colors.ink, textAlign: "center", flexGrow: 1 }}>{label}</Text>
      <Text style={[styles.bold, { color: colors.ink }]}>
        {Math.round(day.high)}°C <Text style={{ color: colors.muted }}> / {Math.round(day.low)}°C</Text>
      </Text>
      <Text style={{ color: colors.accent, fontSize: 12 }}>
        Precip. {chance === null ? "—" : `${chance}%`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: 128, padding: 10, gap: 6, alignItems: "center", borderRadius: 14 },
  bold: { fontSize: 14, fontWeight: "700", textAlign: "center" },
});
