/**
 * Pick every document photo in one go. The gallery numbers them as they are
 * tapped, so each one is pre-labelled in that order; a sheet lets the rider
 * check and fix the labels before anything is uploaded.
 */
import { BottomSheet } from "@/components/BottomSheet";
import { Button } from "@/components/kit";
import { Alert } from "@/components/SheetAlert";
import { uploadImageToFirebase } from "@/services/storage";
import * as ImagePicker from "expo-image-picker";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type Slot<F extends string> = { field: F; label: string; done: boolean };

export default function BulkPick<F extends string>({
  slots,
  folder,
  onUploaded,
}: {
  slots: Slot<F>[];
  folder: string;
  onUploaded: (field: F, reference: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [picked, setPicked] = useState<{ uri: string; field?: F }[]>([]);
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState<number | null>(null);

  const pick = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.7,
        allowsMultipleSelection: true,
        orderedSelection: true,
        selectionLimit: slots.length,
      });
      if (result.canceled) return;
      // Missing documents come first, so re-picking never overwrites a saved one by default.
      const order = [...slots].sort((a, b) => Number(a.done) - Number(b.done));
      setPicked(result.assets.slice(0, slots.length).map((asset, i) => ({ uri: asset.uri, field: order[i]?.field })));
      setOpen(true);
    } catch {
      Alert.alert(t("signup.uploadFailed"), t("common.tryAgain"));
    }
  };

  // One photo per document: taking a label swaps it with whoever had it.
  const label = (index: number, field: F) =>
    setPicked((list) =>
      list.map((item, i) =>
        i === index ? { ...item, field } : item.field === field ? { ...item, field: list[index].field } : item,
      ),
    );

  const upload = async () => {
    let left = picked;
    setSent(0);
    try {
      for (const item of picked) {
        if (item.field) {
          const reference = await uploadImageToFirebase(item.uri, folder);
          if (!reference) throw new Error("upload");
          await onUploaded(item.field, reference);
        }
        left = left.slice(1);
        setSent((n) => (n ?? 0) + 1);
      }
      setOpen(false);
    } catch {
      // What already went up stays; only the rest is left to retry.
      setPicked(left);
      setOpen(false);
      Alert.alert(t("signup.uploadFailed"), t("common.tryAgain"));
    } finally {
      setSent(null);
    }
  };

  const busy = sent !== null;

  return (
    <View className="gap-1.5">
      <Button title={t("signup.pickAll")} icon="images" onPress={pick} />
      <Text className="text-xs text-muted text-center">
        {t("signup.pickOrder", { list: slots.map((s, i) => `${i + 1}. ${s.label}`).join("  ") })}
      </Text>

      <BottomSheet visible={open} onClose={() => !busy && setOpen(false)}>
        <View style={{ paddingTop: 34, paddingBottom: Math.max(insets.bottom, 16) }}>
          <View className="px-5 pb-3">
            <Text className="text-2xl font-extrabold text-ink">{t("signup.checkTitle")}</Text>
            <Text className="text-base text-ink-soft">{t("signup.checkBody")}</Text>
          </View>
          <ScrollView style={{ maxHeight: height * 0.55 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
            {picked.map((item, index) => (
              <View key={item.uri} className="flex-row gap-3 rounded-2xl bg-surface border border-line p-3">
                <Image source={{ uri: item.uri }} style={{ width: 84, height: 84, borderRadius: 12 }} />
                <View className="flex-1 flex-row flex-wrap gap-2 content-center">
                  {slots.map((slot) => {
                    const on = item.field === slot.field;
                    return (
                      <Pressable
                        key={slot.field}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                        disabled={busy}
                        onPress={() => label(index, slot.field)}
                        className={`rounded-full border px-3 py-2 ${on ? "bg-brand border-brand" : "bg-surface border-line"}`}>
                        <Text className={`text-sm font-bold ${on ? "text-white" : "text-ink"}`}>{slot.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </ScrollView>
          <View className="px-5 pt-3">
            <Button
              title={
                busy
                  ? t("signup.uploadingCount", { sent: sent + 1 > picked.length ? picked.length : sent + 1, total: picked.length })
                  : t("signup.uploadCount", { count: picked.filter((p) => p.field).length })
              }
              icon="cloud-upload"
              loading={busy}
              onPress={upload}
            />
          </View>
        </View>
      </BottomSheet>
    </View>
  );
}
