export const FREE_SHIPPING_THRESHOLD_INR = 1000;
export const STANDARD_DELIVERY_FEE_INR = 70;

/**
 * Standard domestic delivery fee rule:
 * - Orders with payable items total >= Rs. 1,000 qualify for free delivery (Rs. 0).
 * - Non-empty orders with payable items total < Rs. 1,000 incur Rs. 70 delivery charge.
 */
export function calculateShippingFee(payableAmount: number, hasItems = true): number {
  if (!hasItems) return 0;
  const normalized = Math.max(0, Number.isFinite(payableAmount) ? Math.round(payableAmount) : 0);
  if (normalized <= 0) return STANDARD_DELIVERY_FEE_INR;
  return normalized < FREE_SHIPPING_THRESHOLD_INR ? STANDARD_DELIVERY_FEE_INR : 0;
}

export function amountForFreeShipping(payableAmount: number): number {
  const normalized = Math.max(0, Number.isFinite(payableAmount) ? Math.round(payableAmount) : 0);
  return Math.max(0, FREE_SHIPPING_THRESHOLD_INR - normalized);
}
