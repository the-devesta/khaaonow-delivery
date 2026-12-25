/**
 * Has the restaurant said the food is ready? Before a rider takes the order this is the order's
 * status; afterwards the status shows the rider's progress, so the server keeps it separately.
 */
export function isFoodReady(order: any): boolean {
  return (
    order?.status === "ready" ||
    !!order?.deliveryInfo?.restaurantReadyAt ||
    !!order?.history?.some((h: any) => h?.status === "ready" && h?.event !== "reassignment_requested")
  );
}

/** Stages where the rider has not picked the food up yet, so "ready or not" still matters. */
export const BEFORE_PICKUP = ["confirmed", "preparing", "ready", "accepted", "delivery_partner_accepted", "delivery_partner_reached"];
