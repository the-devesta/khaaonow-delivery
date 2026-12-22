/**
 * Every popup in the app: the same bottom sheet as the customer app.
 * `Alert.alert(title, message, buttons)` works like React Native's, so screens
 * only change their import.
 */
import { BottomSheet } from "@/components/BottomSheet";
import { Button } from "@/components/kit";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Text, View, type AlertButton } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Ask = { title: string; message?: string; buttons?: AlertButton[] };

let show: ((ask: Ask) => void) | null = null;

export const Alert = {
  alert: (title: string, message?: string, buttons?: AlertButton[]) => show?.({ title, message, buttons }),
};

export function SheetAlertHost() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [ask, setAsk] = useState<Ask | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    // A short wait lets a sheet that is closing get out of the way first; iOS
    // cannot present one while another is leaving.
    show = (next) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        setAsk(next);
        setOpen(true);
      }, 320);
    };
    return () => {
      clearTimeout(timer);
      show = null;
    };
  }, []);

  const buttons: AlertButton[] = ask?.buttons?.length ? ask.buttons : [{ text: t("common.close"), style: "cancel" }];
  const press = (button: AlertButton) => {
    setOpen(false);
    button.onPress?.();
  };
  // The action first, "cancel" last.
  const ordered = [...buttons].sort((a, b) => Number(a.style === "cancel") - Number(b.style === "cancel"));

  return (
    <BottomSheet visible={open} onClose={() => press(buttons.find((b) => b.style === "cancel") ?? {})}>
      <View style={{ paddingHorizontal: 20, paddingTop: 34, paddingBottom: Math.max(insets.bottom, 16), gap: 10 }}>
        <Text className="text-2xl font-extrabold text-ink">{ask?.title}</Text>
        {ask?.message ? <Text className="text-base text-ink-soft">{ask.message}</Text> : null}
        <View style={{ gap: 8, marginTop: 8 }}>
          {ordered.map((button, i) => (
            <Button
              key={i}
              title={button.text ?? "OK"}
              variant={button.style === "destructive" ? "danger" : button.style === "cancel" ? "outline" : "primary"}
              onPress={() => press(button)}
            />
          ))}
        </View>
      </View>
    </BottomSheet>
  );
}
