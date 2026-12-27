/** Collect payment if needed, then hand the order to the customer. */
import UPIQRCodeView from "@/components/delivery/UPIQRCodeView";
import { Banner, BottomBar, Button, Choice, rupees, Screen, NoteBox } from "@/components/kit";
import { ApiService } from "@/services/api";
import { useOrderStore } from "@/store/orders";
import { color } from "@/theme/tokens";
import { OrderView, transformApiOrder } from "@/utils/orderView";
import * as Haptics from "expo-haptics";
import * as ExpoLocation from "expo-location";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert } from "@/components/SheetAlert";
import { ActivityIndicator, Text, View } from "react-native";

type Stage = "method" | "qr" | "confirm";

export default function HandoverScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { t } = useTranslation();
  const { completeOrder, setDriverLocation } = useOrderStore();
  const [order, setOrder] = useState<OrderView | null>(null);
  const [loadingError, setLoadingError] = useState(false);
  const [chosenStage, setStage] = useState<Stage | null>(null);
  const [paidByQr, setPaidByQr] = useState(false);
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    ApiService.getOrderById(id)
      .then((res) => {
        if (!alive) return;
        if (res.success && res.data) setOrder(transformApiOrder(res.data));
        else setLoadingError(true);
      })
      .catch(() => {
        if (alive) setLoadingError(true);
      });
    return () => { alive = false; };
  }, [id]);

  const isCash = order?.paymentType === "cash";
  const isPaid = order?.paymentStatus === "completed" || order?.paymentStatus === "paid";
  const collectCash = Boolean(isCash && !isPaid);
  // A paid order that was changed to cost more: the difference can be taken in cash or by QR.
  const extra = isPaid && !collectCash && !paidByQr ? (order?.extraToCollect ?? 0) : 0;
  const due = extra || (order?.totalAmount ?? 0);
  const amount = order?.totalAmount ?? 0;
  const stage: Stage = chosenStage ?? (collectCash || extra ? "method" : "confirm");
  const cashSelected = collectCash && stage === "confirm" && !paidByQr;
  const canDeliver = cashSelected || isPaid || paidByQr;

  const finish = async () => {
    if (!id || finishing) return;
    setFinishing(true);
    try {
      const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(t("order.locationNeeded"), t("order.locationNeededBody"));
        return;
      }
      const position = await ExpoLocation.getCurrentPositionAsync({ accuracy: ExpoLocation.Accuracy.High });
      const currentLocation = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      setDriverLocation(currentLocation);
      const response = await ApiService.updateOrderStatus(String(id), "delivered", {
        currentLocation,
        ...(cashSelected || extra > 0 ? { cashCollected: true } : {}),
      });
      if (!response.success) {
        Alert.alert(t("order.couldNotComplete"), response.message || t("common.tryAgain"));
        return;
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      completeOrder(String(id));
      router.dismissAll();
      router.replace({ pathname: "/(tabs)", params: { delivered: String(id) } });
    } catch (error: any) {
      Alert.alert(t("order.couldNotComplete"), error?.message || t("common.tryAgain"));
    } finally {
      setFinishing(false);
    }
  };

  const confirmFinish = () => {
    if (!canDeliver) return;
    if (!cashSelected && !extra) {
      void finish();
      return;
    }
    Alert.alert(t("handover.confirmCashTitle"), t("handover.confirmCashBody", { amount: rupees(extra || amount) }), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("handover.cashReceivedDeliver"), onPress: () => void finish() },
    ]);
  };

  if (!order) {
    return (
      <Screen back title={t("handover.confirmDelivery")}>
        {loadingError ? (
          <Banner tone="danger" icon="alert-circle" title={t("order.couldNotComplete")} body={t("common.tryAgain")} />
        ) : (
          <ActivityIndicator color={color.ink} style={{ paddingVertical: 48 }} />
        )}
      </Screen>
    );
  }

  const title = stage === "method" ? t("handover.howPaying") : stage === "qr" ? t("handover.scanToPay") : t("handover.confirmDelivery");
  const back = (collectCash && (stage === "qr" || cashSelected)) || (extra > 0 && stage !== "method") ? () => setStage("method") : true;

  return (
    <Screen
      back={back}
      title={title}
      subtitle={order.customerName}
      footer={stage === "confirm" ? (
        <BottomBar>
          <Button
            title={cashSelected || extra ? t("handover.cashReceivedDeliver") : t("handover.markDelivered")}
            icon="checkmark-circle"
            variant="success"
            loading={finishing}
            disabled={!canDeliver}
            onPress={confirmFinish}
          />
        </BottomBar>
      ) : undefined}>
      <NoteBox label={t("v2.note")} text={order.deliveryNote} />
      {stage === "method" && (
        <>
          <View className="bg-brand-soft rounded-3xl p-5 items-center">
            <Text className="text-sm font-semibold text-ink-soft">{t("handover.amountToCollect")}</Text>
            <Text className="text-4xl font-extrabold text-ink mt-1">{rupees(due)}</Text>
            {extra > 0 ? <Text className="text-sm text-ink-soft mt-1 text-center">{t("handover.orderChanged")}</Text> : null}
          </View>
          <View className="flex-row gap-3">
            <Choice icon="cash-outline" title={t("handover.cash")} subtitle={t("handover.cashHint")} selected={false} onPress={() => setStage("confirm")} />
            <Choice icon="qr-code-outline" title={t("handover.upi")} subtitle={t("handover.upiHint")} selected={false} onPress={() => setStage("qr")} />
          </View>
        </>
      )}

      {stage === "qr" && (
        <UPIQRCodeView
          orderId={String(id)}
          totalAmount={due}
          onPaymentConfirmed={() => {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setPaidByQr(true);
            setStage("confirm");
          }}
        />
      )}

      {stage === "confirm" && (
        <>
          {extra > 0 ? (
            <Banner tone="warning" icon="cash-outline" title={t("handover.takeCash", { amount: rupees(extra) })} body={t("handover.orderChanged")} />
          ) : paidByQr ? (
            <Banner tone="success" icon="checkmark-circle" title={t("handover.upiReceived")} />
          ) : cashSelected ? (
            <Banner tone="warning" icon="cash-outline" title={t("handover.takeCash", { amount: rupees(amount) })} body={t("handover.cashConfirmationHint")} />
          ) : isPaid ? (
            <Banner tone="info" icon="card-outline" title={t("handover.alreadyPaid")} body={t("handover.dontCollect")} />
          ) : (
            <Banner tone="warning" icon="time-outline" title={t("handover.waitForPayment")} />
          )}
        </>
      )}
    </Screen>
  );
}
