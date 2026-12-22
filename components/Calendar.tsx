import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Pressable, Text, View, type TextStyle } from "react-native";
import { useTranslation } from "react-i18next";
import { color as tokens } from "@/theme/tokens";

const c = { ink: tokens.ink, muted: tokens.muted, green: tokens.success, red: tokens.brand };
const WEIGHT = { Medium: "500", SemiBold: "600", Bold: "700" } as const;

function T({ size, weight, color, style, children }: { size: number; weight: keyof typeof WEIGHT; color?: string; style?: TextStyle; children: React.ReactNode }) {
  return <Text style={[{ fontSize: size, fontWeight: WEIGHT[weight], color: color ?? c.ink }, style]}>{children}</Text>;
}

/** Today in India, as YYYY-MM-DD. */
export const todayIST = () => new Date(Date.now() + 19800e3).toISOString().slice(0, 10);

const format = (date: string, locale: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date + "T00:00:00Z").toLocaleDateString(locale, { ...options, timeZone: "UTC" });

/** A month grid, Monday first. Dates are YYYY-MM-DD strings, so they compare as text. */
export function Calendar({ isOn, onPick, min, max }: {
  isOn: (date: string) => boolean;
  onPick: (date: string) => void;
  min?: string;
  max?: string;
}) {
  const { i18n } = useTranslation();
  const locale = `${i18n.language}-IN`;
  const today = todayIST();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [year, m] = month.split("-").map(Number);
  const blanks = (new Date(Date.UTC(year, m - 1, 1)).getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const shift = (by: number) => setMonth(new Date(Date.UTC(year, m - 1 + by, 1)).toISOString().slice(0, 7));

  const arrow = (icon: "chevron-back" | "chevron-forward", by: number, off: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={by < 0 ? "Previous month" : "Next month"}
      disabled={off}
      onPress={() => shift(by)}
      style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", opacity: off ? 0.3 : 1 }}>
      <Ionicons name={icon} size={24} color={c.ink} />
    </Pressable>
  );

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        {arrow("chevron-back", -1, !!min && month <= min.slice(0, 7))}
        <T size={18} weight="Bold" style={{ flex: 1, textAlign: "center" }}>{format(month + "-01", locale, { month: "long", year: "numeric" })}</T>
        {arrow("chevron-forward", 1, !!max && month >= max.slice(0, 7))}
      </View>
      <View style={{ flexDirection: "row" }}>
        {Array.from({ length: 7 }, (_, i) => (
          <T key={i} size={12} weight="SemiBold" color={c.muted} style={{ width: "14.28%", textAlign: "center" }}>
            {format(`2024-01-0${i + 1}`, locale, { weekday: "short" })}
          </T>
        ))}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 4 }}>
        {Array.from({ length: blanks }, (_, i) => (
          <View key={"b" + i} style={{ width: "14.28%" }} />
        ))}
        {Array.from({ length }, (_, i) => {
          const date = `${month}-${String(i + 1).padStart(2, "0")}`;
          const off = (!!min && date < min) || (!!max && date > max);
          const on = isOn(date);
          return (
            <Pressable
              key={date}
              disabled={off}
              onPress={() => onPick(date)}
              accessibilityRole="button"
              accessibilityState={{ selected: on, disabled: off }}
              accessibilityLabel={format(date, locale, { day: "numeric", month: "long" })}
              style={{ width: "14.28%", height: 46, alignItems: "center", justifyContent: "center" }}>
              <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: on ? c.green : "transparent", borderWidth: date === today ? 2 : 0, borderColor: c.red }}>
                <T size={16} weight={on ? "Bold" : "Medium"} color={on ? "#fff" : off ? "#C9BDB1" : c.ink}>{i + 1}</T>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
