import { Alert } from "@/components/SheetAlert";
import i18n from "@/i18n";
import { apiClient } from "@/services/api";
import { openPhoneDialer } from "@/utils/phone";

/**
 * Calls go through the KhaaoNow number, so nobody sees anyone else's. The server says which number
 * to dial and whether it connects straight to the person or to KhaaoNow support.
 */
export async function callThrough(orderId: string, target: "customer" | "restaurant") {
  try {
    const res = await apiClient.post<{ data: { number: string; masked: boolean; direct?: boolean } }>("/calls", { orderId, target });
    const { number, masked, direct } = res.data;
    if (masked || direct) {
      openPhoneDialer(number);
      return;
    }
    Alert.alert(i18n.t("order.callSupport"), i18n.t("order.viaSupport"), [
      { text: i18n.t("order.notNow"), style: "cancel" },
      { text: i18n.t("order.call"), onPress: () => void openPhoneDialer(number) },
    ]);
  } catch (error: any) {
    Alert.alert(error?.response?.data?.message || i18n.t("order.callFailed"));
  }
}
