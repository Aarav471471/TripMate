import { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  Animated,
  Easing,
} from "react-native";
import type { TripsThemeColors } from "@/components/trips/TripCard";
import {
  formatISODate,
  getLocalTodayISO,
  isValidISODate,
  parseISODate,
} from "@/features/trips/tripUtils";

// Create animated versions of Pressable
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = {
  label: string;
  value: string;
  onChange: (date: string) => void;
  colors: TripsThemeColors;
  minDate?: string;
  maxDate?: string;
  disabled?: boolean;
  placeholder?: string;
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

function formatDisplay(dateStr: string): string {
  const d = parseISODate(dateStr);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)} ${d.getUTCFullYear()}`;
}

export function TripDateSelector({
  label,
  value,
  onChange,
  colors,
  minDate,
  maxDate,
  disabled,
  placeholder,
}: Props) {
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState<Date>(() => {
    const base = value && isValidISODate(value) ? parseISODate(value) : parseISODate(getLocalTodayISO());
    return new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), 1));
  });
  const [draft, setDraft] = useState(value);
  const [animValue] = useState(() => new Animated.Value(0));
  const [buttonAnim] = useState(() => new Animated.Value(0));

  const year = cursor.getUTCFullYear();
  const month = cursor.getUTCMonth();
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  const iso = (day: number) => formatISODate(new Date(Date.UTC(year, month, day)));
  const isDayDisabled = (dayIso: string) =>
    (minDate != null && dayIso < minDate) || (maxDate != null && dayIso > maxDate);

  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
  const next = new Date(Date.UTC(year, month + 1, 1));
  const nextMonthKey = `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
  const canGoBack = minDate == null || monthKey > `${minDate.slice(0, 7)}`;
  const canGoForward = maxDate == null || nextMonthKey <= `${maxDate.slice(0, 7)}`;

  const shiftMonth = (delta: number) =>
    setCursor(new Date(Date.UTC(year, month + delta, 1)));

  const openPicker = () => {
    if (disabled) return;
    setDraft(value);
    const base = value && isValidISODate(value) ? parseISODate(value) : parseISODate(getLocalTodayISO());
    setCursor(new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), 1)));
    setOpen(true);
    Animated.timing(animValue, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    Animated.timing(buttonAnim, {
      toValue: 1,
      duration: 150,
      useNativeDriver: false,
    }).start();
  };

  const closePicker = () => {
    Animated.timing(animValue, {
      toValue: 0,
      duration: 180,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) setOpen(false);
    });
    Animated.timing(buttonAnim, {
      toValue: 0,
      duration: 150,
      useNativeDriver: false,
    }).start();
  };

  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  // Dynamic styles that depend on colors
  const sheetStyle = {
    width: "100%",
    backgroundColor: colors.surfaceElevated,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 16,
    shadowColor: colors.unexpected,
    shadowOpacity: 0.2,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: -12 },
    elevation: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderHighlight || colors.border,
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  } as const;

  const navBtnStyle = {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.paleUnexpected,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.unexpected,
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  } as const;

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
      <AnimatedPressable
        onPress={openPicker}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: disabled ? colors.background : colors.surfaceElevated,
            borderColor: open ? colors.unexpected : buttonAnim ? colors.unexpected : colors.border,
            borderWidth: 1,
            borderTopWidth: 1,
            borderTopColor: colors.borderHighlight || colors.border,
            opacity: disabled ? 0.55 : pressed ? 0.85 : 1,
            shadowColor: open || buttonAnim ? colors.unexpected : "transparent",
            shadowOpacity: open || buttonAnim ? 0.15 : 0,
            shadowRadius: open || buttonAnim ? 10 : 0,
            elevation: open || buttonAnim ? 2 : 0,
          },
        ]}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
      >
        <Text
          style={[
            styles.buttonText,
            { color: value ? colors.ink : colors.muted },
            !value && styles.placeholder,
          ]}
        >
          {value ? formatDisplay(value) : placeholder || "Select date"}
        </Text>
        <Text style={[styles.calendarIcon, { color: colors.muted }]}>📅</Text>
      </AnimatedPressable>

      <Modal visible={open} animationType="none" transparent onRequestClose={closePicker}>
        <Animated.View
          style={[
            styles.overlay,
            { opacity: animValue },
          ]}
        >
          <Animated.View
            style={[
              sheetStyle,
              {
                transform: [
                  { translateY: animValue.interpolate({
                    inputRange: [0, 1],
                    outputRange: [48, 0],
                  }) },
                ],
              },
            ]}
          >
            <View style={styles.sheetHeader}>
              <AnimatedPressable
                onPress={() => shiftMonth(-1)}
                style={[
                  navBtnStyle,
                  { opacity: canGoBack ? 1 : 0.3 },
                ]}
                disabled={!canGoBack}
                accessibilityLabel="Previous month"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={[styles.navArrow, { color: colors.unexpected }]}>‹</Text>
              </AnimatedPressable>
              <Text style={[styles.sheetTitle, { color: colors.ink }]}>
                {MONTHS[month]} {year}
              </Text>
              <AnimatedPressable
                onPress={() => shiftMonth(1)}
                style={[
                  navBtnStyle,
                  { opacity: canGoForward ? 1 : 0.3 },
                ]}
                disabled={!canGoForward}
                accessibilityLabel="Next month"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={[styles.navArrow, { color: colors.unexpected }]}>›</Text>
              </AnimatedPressable>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((w, i) => (
                <Text key={i} style={[styles.weekday, { color: colors.muted }]}>
                  {w}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((day, i) => {
                if (day == null) return <View key={`pad-${i}`} style={styles.dayCell} />;
                const dayIso = iso(day);
                const off = isDayDisabled(dayIso);
                const selected = draft === dayIso;
                const isToday = dayIso === getLocalTodayISO();
                return (
                  <AnimatedPressable
                    key={dayIso}
                    style={[
                      styles.dayCell,
                      selected && { backgroundColor: colors.unexpected },
                      isToday && !selected && { borderWidth: 2, borderColor: colors.unexpected },
                      {
                        shadowColor: selected ? colors.unexpected : "transparent",
                        shadowOpacity: selected ? 0.3 : 0,
                        shadowRadius: selected ? 10 : 0,
                        elevation: selected ? 2 : 0,
                      },
                    ]}
                    disabled={off}
                    onPress={() => setDraft(dayIso)}
                    accessibilityLabel={dayIso}
                    accessibilityState={{ selected, disabled: off }}
                    hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        {
                          color: selected
                            ? colors.background
                            : off
                            ? colors.muted
                            : isToday
                            ? colors.unexpected
                            : colors.ink,
                          opacity: off ? 0.35 : 1,
                          fontWeight: isToday ? "800" : selected ? "700" : "600",
                        },
                      ]}
                    >
                      {day}
                    </Text>
                  </AnimatedPressable>
                );
              })}
            </View>

            <View style={styles.sheetFooter}>
              <AnimatedPressable
                style={styles.footerBtn}
                onPress={closePicker}
                accessibilityLabel="Cancel"
              >
                <Text style={[styles.footerText, { color: colors.muted }]}>Cancel</Text>
              </AnimatedPressable>
              <AnimatedPressable
                style={[
                  styles.footerBtn,
                  {
                    backgroundColor: draft ? colors.unexpected : colors.paleUnexpected,
                    opacity: draft ? 1 : 0.5,
                    shadowColor: draft ? colors.unexpected : "transparent",
                    shadowOpacity: draft ? 0.3 : 0,
                    shadowRadius: draft ? 12 : 0,
                    elevation: draft ? 2 : 0,
                  },
                ]}
                disabled={!draft}
                onPress={() => {
                  if (draft) onChange(draft);
                  closePicker();
                }}
                accessibilityLabel="Confirm date"
              >
                <Text
                  style={[
                    styles.footerText,
                    { color: draft ? colors.background : colors.muted },
                  ]}
                >
                  OK
                </Text>
              </AnimatedPressable>
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6, minWidth: 150 },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 0.8 },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 52,
    // Base liquid glass shadow
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  buttonText: { fontSize: 15, fontWeight: "600", flex: 1 },
  placeholder: { fontWeight: "400" },
  calendarIcon: { fontSize: 16 },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(7, 24, 20, 0.6)",
    justifyContent: "flex-end",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sheetTitle: { fontSize: 16, fontWeight: "800" },
  navArrow: { fontSize: 24, fontWeight: "600", lineHeight: 24 },
  weekRow: { flexDirection: "row" },
  weekday: { flex: 1, textAlign: "center", fontSize: 10, fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  dayCell: {
    width: `${100 / 7}%`,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
  },
  dayText: { fontSize: 14, fontWeight: "600" },
  sheetFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 4,
  },
  footerBtn: {
    borderRadius: 12,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  footerText: { fontSize: 14, fontWeight: "700" },
});