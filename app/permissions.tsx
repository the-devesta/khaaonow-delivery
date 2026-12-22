/**
 * Asked once, right after sign in, in plain words: why the app needs location
 * and notifications, with one button each.
 */
import { BottomBar, Button, Card, Screen } from "@/components/kit";
import { color } from "@/theme/tokens";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Linking, Text, View } from "react-native";

export const PERMISSIONS_SEEN = "permissions_seen";

export default function PermissionsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [location, setLocation] = useState(false);
  const [notify, setNotify] = useState(false);

  useEffect(() => {
    void Location.getForegroundPermissionsAsync().then((r) => setLocation(r.granted));
    void Notifications.getPermissionsAsync().then((r) => setNotify(r.granted));
  }, []);

  // Once refused, only the phone's settings can turn it on.
  const askLocation = async () => {
    const result = await Location.requestForegroundPermissionsAsync();
    setLocation(result.granted);
    if (!result.granted && !result.canAskAgain) void Linking.openSettings();
  };
  const askNotify = async () => {
    const result = await Notifications.requestPermissionsAsync();
    setNotify(result.granted);
    if (!result.granted && !result.canAskAgain) void Linking.openSettings();
  };
  const done = async () => {
    await AsyncStorage.setItem(PERMISSIONS_SEEN, "1");
    router.replace("/(tabs)");
  };

  const rows = [
    { icon: "location" as const, title: t("v2.permLocation"), body: t("v2.permLocationBody"), on: location, ask: askLocation },
    { icon: "notifications" as const, title: t("v2.permNotify"), body: t("v2.permNotifyBody"), on: notify, ask: askNotify },
  ];

  return (
    <Screen
      title={t("v2.permTitle")}
      subtitle={t("v2.permBody")}
      footer={
        <BottomBar>
          <Button title={location && notify ? t("v2.cont") : t("v2.later")} variant={location && notify ? "primary" : "outline"} onPress={done} />
        </BottomBar>
      }>
      {rows.map((row) => (
        <Card key={row.title}>
          <View className="flex-row items-center gap-3">
            <View style={{ backgroundColor: row.on ? color.successSoft : color.brandSoft }} className="w-14 h-14 rounded-full items-center justify-center">
              <Ionicons name={row.on ? "checkmark" : row.icon} size={28} color={row.on ? color.success : color.brand} />
            </View>
            <View className="flex-1">
              <Text className="text-lg font-extrabold text-ink">{row.title}</Text>
              <Text className="text-sm text-muted">{row.body}</Text>
            </View>
          </View>
          <View className="mt-3">
            {row.on ? (
              <Text className="text-base font-bold text-success text-center">{t("v2.allowed")}</Text>
            ) : (
              <Button title={t("v2.allow")} size="md" onPress={row.ask} />
            )}
          </View>
        </Card>
      ))}
    </Screen>
  );
}
