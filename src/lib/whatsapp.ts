export function getWhatsappNumber(): string {
  const raw = (import.meta.env.PUBLIC_WHATSAPP_NUMBER as string | undefined)?.replace(/[^0-9]/g, '');
  return raw || '918680991921';
}

export function getWhatsappLink(message: string): string {
  return `https://wa.me/${getWhatsappNumber()}?text=${encodeURIComponent(message.trim())}`;
}

export interface BulkOrderSummaryForWhatsApp {
  requestId?: string;
  customerName?: string;
  orderType?: string;
  companyName?: string;
  eventName?: string;
  apparelTypes?: string[];
  totalQuantity?: number;
  colours?: string[];
  printingMethod?: string;
  requiredDate?: string;
  city?: string;
}

export function formatBulkOrderWhatsappMessage(summary: BulkOrderSummaryForWhatsApp): string {
  const lines: string[] = ['Hi Fregoro Studios,', '', 'I have submitted a bulk order request.', ''];
  if (summary.requestId) lines.push(`Request ID: ${summary.requestId}`);
  if (summary.customerName) lines.push(`Customer: ${summary.customerName}`);
  if (summary.companyName) lines.push(`Company: ${summary.companyName}`);
  if (summary.orderType) lines.push(`Order Type: ${summary.orderType}`);
  if (summary.apparelTypes?.length) lines.push(`Apparel: ${summary.apparelTypes.join(', ')}`);
  if (summary.totalQuantity && summary.totalQuantity > 0) lines.push(`Quantity: ${summary.totalQuantity}`);
  if (summary.requiredDate) lines.push(`Required Date: ${summary.requiredDate}`);
  lines.push('', "I'd like to discuss the order with your team.");
  return lines.join('\n');
}
