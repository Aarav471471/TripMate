import { ScrollView, Text, View } from "react-native";
import type { HomeColors } from "@/components/home/theme";
import type { DailyForecast } from "@/types/weather";
import { ForecastCard } from "./ForecastCard";

export function WeeklyForecast({ days, colors }: { days: DailyForecast[]; colors: HomeColors }) {
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ color: colors.ink, fontWeight: "700", fontSize: 16 }}>
        {days.length}-day forecast
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {days.map(day => <ForecastCard key={day.date} day={day} colors={colors} />)}
      </ScrollView>
    </View>
  );
}
