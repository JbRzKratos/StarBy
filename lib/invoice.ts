import PDFDocument from 'pdfkit';
import { BUSINESS_DETAILS, parseShippingAddress } from './business-details';
import { formatPaymentProvider } from './payment-display';
import { drawBrandLogo, drawCode128B, drawRegistrationMarks, PRINT } from './pdf-branding';
import { PDF_FONTS, registerPdfFonts } from './pdf-fonts';

export interface InvoiceItem {
  productId: string;
  quantity: number;
  price?: number | null;
  unitPrice?: number;
  totalPrice?: number;
  productNameSnapshot?: string | null;
  product?: { name?: string };
  variant?: string | null;
  size?: string | null;
  skuSnapshot?: string | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  customization?: any;
}

export interface InvoiceAddress {
  name?: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  addressLine1?: string;
  addressLine2?: string;
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
  pincode?: string;
  country?: string;
  phone?: string;
  email?: string;
}

export interface InvoiceOrder {
  id: string;
  publicOrderId?: string | null;
  invoiceNumber?: string | null;
  createdAt: string | Date;
  shippingAddress?: unknown;
  user?: { fullName?: string | null; email?: string | null; phone?: string | null } | null;
  items: InvoiceItem[];
  discount?: number | null;
  couponCode?: string | null;
  subtotal?: number;
  shippingFee?: number;
  tax?: number;
  total: number;
  paymentMethod?: string | null;
  paymentProvider?: string | null;
  paymentStatus?: string | null;
  paymentGatewayPaymentId?: string | null;
  shippingCarrier?: string | null;
  carrier?: string | null;
  trackingNumber?: string | null;
  status?: string | null;
}

// Convert numbers up to 99,99,999 to Indian English words
function numberToWordsINR(num: number): string {
  const a = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const n = Math.floor(Math.abs(num));
  if (n === 0) return 'Indian Rupees Zero Only';

  function convertChunk(val: number): string {
    let str = '';
    if (val > 99) {
      str += a[Math.floor(val / 100)] + ' Hundred ';
      val %= 100;
    }
    if (val > 19) {
      str += b[Math.floor(val / 10)] + (val % 10 ? ' ' + a[val % 10] : '');
    } else if (val > 0) {
      str += a[val];
    }
    return str.trim();
  }

  let words = '';
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const hundred = n % 1000;

  if (crore > 0) words += convertChunk(crore) + ' Crore ';
  if (lakh > 0) words += convertChunk(lakh) + ' Lakh ';
  if (thousand > 0) words += convertChunk(thousand) + ' Thousand ';
  if (hundred > 0) words += convertChunk(hundred);

  const cleanWords = words.trim();
  return `Indian Rupees ${cleanWords} Only`;
}

function money(amount: number): string {
  const value = Number.isFinite(amount) ? amount : 0;
  return `₹${value.toFixed(2)}`;
}

function inr(amount: number): string {
  const value = Number.isFinite(amount) ? amount : 0;
  return `INR ${value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function truncateToWidth(doc: PDFKit.PDFDocument, text: string, width: number): string {
  if (!text) return '';
  if (doc.widthOfString(text) <= width) return text;
  let value = text;
  while (value.length > 1 && doc.widthOfString(`${value}…`) > width) {
    value = value.slice(0, -1);
  }
  return `${value.trim()}…`;
}

function itemUnitPrice(item: InvoiceItem): number {
  return (
    item.unitPrice ??
    item.price ??
    (item.totalPrice && item.quantity ? item.totalPrice / item.quantity : 0)
  );
}

/**
 * Generate a customer invoice / bill label PDF.
 *
 * Defaults to 4×6 inches ([288, 432] pt) for direct thermal printers (203 / 300 DPI).
 * Supports { format: 'a4' } when full sheet document is explicitly desired.
 *
 * Engineered with:
 * - 100% pitch black (#000000) and pure white (#FFFFFF) with zero dithering.
 * - Bold weights and minimum 6.8pt font size across all text.
 * - High-contrast inverted black status banners and table headers.
 * - Crisp, scannable Code 128 barcode.
 */
export async function generateInvoicePdf(
  order: InvoiceOrder,
  options?: { format?: 'thermal' | 'a4' },
): Promise<Buffer> {
  const isA4 = options?.format === 'a4';

  if (isA4) {
    return generateA4InvoicePdf(order);
  }
  return generateThermalInvoicePdf(order);
}

/**
 * 4×6 inch (288 × 432 pt) Thermal Invoice Bill Label.
 * Matches thermal rolls 1:1 with zero printer scaling or downsampling artifacts.
 */
async function generateThermalInvoicePdf(order: InvoiceOrder): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: [288, 432], // 4 × 6 inches at 72 dpi
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        autoFirstPage: true,
        info: {
          Title: `Tax Invoice ${order.invoiceNumber || order.publicOrderId || order.id}`,
          Author: BUSINESS_DETAILS.name,
          Subject: 'Tax Invoice & Packing Slip',
        },
      });

      registerPdfFonts(doc);

      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      const orderRef = order.publicOrderId || order.id;
      const invoiceNo =
        order.invoiceNumber ||
        `INV-${String(orderRef).replace(/[^a-zA-Z0-9-]/g, '')}`;
      const formattedDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      const isCashOnDelivery =
        order.paymentProvider === 'cod' ||
        order.paymentMethod?.toLowerCase().includes('cod') ||
        order.paymentMethod?.toLowerCase().includes('cash');

      const addr = parseShippingAddress(order.shippingAddress, order.user);
      const recipientName = addr.name || order.user?.fullName || 'Customer';
      const cityLineRaw = [addr.city, addr.state].filter(Boolean).join(', ');
      const cityLine = addr.zip
        ? `${cityLineRaw}${cityLineRaw ? ' - ' : ''}${addr.zip}`
        : cityLineRaw;

      const items = order.items || [];
      const subtotal =
        order.subtotal ??
        items.reduce((sum, item) => sum + itemUnitPrice(item) * item.quantity, 0);
      const discount = order.discount || 0;
      const shippingFee = order.shippingFee || 0;

      const outerLeft = 8;
      const outerRight = 280;
      const outerWidth = outerRight - outerLeft; // 272 pt
      const innerLeft = 14;
      const innerRight = 274;
      const innerWidth = innerRight - innerLeft; // 260 pt

      // ── Outer Framing Border ──────────────────────────────────────────────
      // Solid 1.5pt crisp direct-thermal perimeter without inner collisions
      doc
        .rect(outerLeft, 8, outerWidth, 416)
        .lineWidth(1.5)
        .strokeColor(PRINT.black)
        .stroke();

      // ── Header: Logo, Brand & Inverted Tax Invoice Badge ──────────────────
      const logoWidth = 56;
      drawBrandLogo(doc, innerLeft, 14, logoWidth);

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(9.5)
        .fillColor(PRINT.black)
        .text('FREGORO STUDIOS', 78, 16, { characterSpacing: 0.4 });
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7)
        .fillColor(PRINT.black)
        .text('TAX INVOICE / BILL', 78, 27, { characterSpacing: 0.3 });

      // Inverted Badge on top-right (width 98pt gives 10pt clearance to Fregoro brand title)
      const badgeW = 98;
      const badgeX = outerRight - 3 - badgeW;
      doc.rect(badgeX, 14, badgeW, 14).fill(PRINT.black);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7.5)
        .fillColor(PRINT.white)
        .text('TAX INVOICE', badgeX, 17, {
          width: badgeW,
          align: 'center',
          characterSpacing: 0.6,
        });

      doc
        .font(PDF_FONTS.monoBold)
        .fontSize(7)
        .fillColor(PRINT.black)
        .text(truncateToWidth(doc, invoiceNo, badgeW), badgeX, 31, {
          width: badgeW,
          align: 'right',
          lineBreak: false,
        });

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7)
        .fillColor(PRINT.black)
        .text(formattedDate, badgeX, 40, {
          width: badgeW,
          align: 'right',
          lineBreak: false,
        });

      doc
        .moveTo(outerLeft, 49)
        .lineTo(outerRight, 49)
        .lineWidth(1.0)
        .strokeColor(PRINT.black)
        .stroke();

      // ── Dispatch & Payment Status Strip ───────────────────────────────────
      const stripY = 53;
      const stripH = 26;

      if (isCashOnDelivery) {
        doc
          .rect(outerLeft + 3, stripY, outerWidth - 6, stripH)
          .lineWidth(1.5)
          .strokeColor(PRINT.black)
          .stroke();

        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(9.5)
          .fillColor(PRINT.black)
          .text('[ CASH ON DELIVERY ]', innerLeft, stripY + 4);
        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(7)
          .fillColor(PRINT.black)
          .text('COLLECT CASH AT DOORSTEP', innerLeft, stripY + 15.5);

        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(7)
          .fillColor(PRINT.black)
          .text('TOTAL DUE', innerLeft, stripY + 4, {
            width: innerWidth,
            align: 'right',
          });
        doc
          .font(PDF_FONTS.monoBold)
          .fontSize(10.5)
          .fillColor(PRINT.black)
          .text(money(order.total), innerLeft, stripY + 13, {
            width: innerWidth,
            align: 'right',
          });
      } else {
        doc.rect(outerLeft + 3, stripY, outerWidth - 6, stripH).fill(PRINT.black);

        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(9.5)
          .fillColor(PRINT.white)
          .text('[ PREPAID INVOICE ]', innerLeft, stripY + 4, { characterSpacing: 0.4 });
        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(7)
          .fillColor(PRINT.white)
          .text('ZERO AMOUNT DUE — PAID ONLINE', innerLeft, stripY + 15.5);

        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(7)
          .fillColor(PRINT.white)
          .text('PAID ONLINE', innerLeft, stripY + 4, {
            width: innerWidth,
            align: 'right',
          });
        doc
          .font(PDF_FONTS.monoBold)
          .fontSize(10.5)
          .fillColor(PRINT.white)
          .text(money(order.total), innerLeft, stripY + 13, {
            width: innerWidth,
            align: 'right',
          });
      }

      // ── Parties Block (Shipper / Customer) ─────────────────────────────────
      const partiesY = 83;
      const partiesH = 68;

      doc
        .rect(outerLeft + 3, partiesY, outerWidth - 6, partiesH)
        .lineWidth(1.2)
        .strokeColor(PRINT.black)
        .stroke();

      const midX = innerLeft + 118;
      doc
        .moveTo(midX, partiesY)
        .lineTo(midX, partiesY + partiesH)
        .lineWidth(1.0)
        .strokeColor(PRINT.black)
        .stroke();

      // Left Column: Shipper (Exact fixed coordinates prevent line-wrap collisions)
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7)
        .fillColor(PRINT.black)
        .text('SOLD BY / SHIPPER:', innerLeft, partiesY + 4);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(8.5)
        .fillColor(PRINT.black)
        .text(BUSINESS_DETAILS.name.toUpperCase(), innerLeft, partiesY + 14);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7)
        .fillColor(PRINT.black)
        .text('Plot No: A-134, NGGO Nagar', innerLeft, partiesY + 25, { width: 114, lineBreak: false })
        .text('Selai, Thiruvallur, TN - 631203', innerLeft, partiesY + 35, { width: 114, lineBreak: false })
        .text(`TEL: ${BUSINESS_DETAILS.phone}`, innerLeft, partiesY + 45, { width: 114, lineBreak: false })
        .text('NATURE: RETAIL B2C SALE', innerLeft, partiesY + 55, { width: 114, lineBreak: false });

      // Right Column: Customer
      const rightX = midX + 6;
      const rightW = innerRight - rightX;

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7)
        .fillColor(PRINT.black)
        .text('BILLED TO / DELIVER TO:', rightX, partiesY + 4);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(9.5)
        .fillColor(PRINT.black)
        .text(truncateToWidth(doc, recipientName, rightW), rightX, partiesY + 14, {
          width: rightW,
          lineBreak: false,
        });

      const street = [addr.streetLine1, addr.streetLine2].filter(Boolean).join(', ');
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7.5)
        .fillColor(PRINT.black)
        .text(truncateToWidth(doc, street || 'Direct Delivery', rightW), rightX, partiesY + 25, {
          width: rightW,
          lineBreak: false,
          ellipsis: true,
        });

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(8)
        .fillColor(PRINT.black)
        .text(truncateToWidth(doc, cityLine || addr.country, rightW), rightX, partiesY + 35, {
          width: rightW,
          lineBreak: false,
          ellipsis: true,
        });

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(8)
        .fillColor(PRINT.black)
        .text(
          addr.phone ? `PHONE: ${addr.phone}` : 'PHONE: NOT PROVIDED',
          rightX,
          partiesY + 45,
          { width: rightW, lineBreak: false },
        );

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7)
        .fillColor(PRINT.black)
        .text(
          `${(addr.country || 'INDIA').toUpperCase()} · B2C CONSUMER`,
          rightX,
          partiesY + 55,
          { width: rightW, lineBreak: false },
        );

      // ── Itemized Table ────────────────────────────────────────────────────
      const tableY = 155;
      const tableHeaderH = 14;

      // Inverted table header
      doc.rect(outerLeft + 3, tableY, outerWidth - 6, tableHeaderH).fill(PRINT.black);

      const colItemX = innerLeft;
      const colItemW = 154;
      const colQtyX = innerLeft + 156;
      const colQtyW = 22;
      const colRateX = innerLeft + 180;
      const colRateW = 36;
      const colTotalX = innerLeft + 218;
      const colTotalW = 42;

      doc.font(PDF_FONTS.sansBold).fontSize(7).fillColor(PRINT.white);
      doc.text('ITEM DESCRIPTION', colItemX, tableY + 3.5, { width: colItemW });
      doc.text('QTY', colQtyX, tableY + 3.5, { width: colQtyW, align: 'center' });
      doc.text('RATE', colRateX, tableY + 3.5, { width: colRateW, align: 'right' });
      doc.text('AMOUNT', colTotalX, tableY + 3.5, { width: colTotalW, align: 'right' });

      let rowY = tableY + tableHeaderH;
      const maxRows = Math.min(items.length, 4);

      for (let i = 0; i < maxRows; i++) {
        const item = items[i];
        const price = itemUnitPrice(item);
        const lineTotal = price * item.quantity;
        const title =
          item.productNameSnapshot || item.product?.name || `Product #${item.productId}`;

        // Build brief specification line
        const specs: string[] = [];
        if (item.size) specs.push(`Size: ${item.size}`);
        if (item.variant && item.variant !== 'default') specs.push(item.variant);
        const specText = specs.join(' · ');

        const itemRowH = specText ? 21 : 16;

        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(7.5)
          .fillColor(PRINT.black)
          .text(truncateToWidth(doc, title, colItemW), colItemX, rowY + 3, {
            width: colItemW,
            lineBreak: false,
          });

        if (specText) {
          doc
            .font(PDF_FONTS.sansBold)
            .fontSize(6.8)
            .fillColor(PRINT.black)
            .text(truncateToWidth(doc, specText, colItemW), colItemX, rowY + 11.5, {
              width: colItemW,
              lineBreak: false,
            });
        }

        doc
          .font(PDF_FONTS.monoBold)
          .fontSize(7.5)
          .fillColor(PRINT.black)
          .text(String(item.quantity), colQtyX, rowY + 3, {
            width: colQtyW,
            align: 'center',
          });

        doc
          .font(PDF_FONTS.monoBold)
          .fontSize(7.5)
          .fillColor(PRINT.black)
          .text(money(price), colRateX, rowY + 3, {
            width: colRateW,
            align: 'right',
          });

        doc
          .font(PDF_FONTS.monoBold)
          .fontSize(7.5)
          .fillColor(PRINT.black)
          .text(money(lineTotal), colTotalX, rowY + 3, {
            width: colTotalW,
            align: 'right',
          });

        doc
          .moveTo(outerLeft + 3, rowY + itemRowH)
          .lineTo(outerRight - 3, rowY + itemRowH)
          .lineWidth(1.0)
          .strokeColor(PRINT.black)
          .stroke();

        rowY += itemRowH;
      }

      if (items.length > 4) {
        const extraCount = items.length - 4;
        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(7)
          .fillColor(PRINT.black)
          .text(`+ ${extraCount} additional item(s) included in shipment`, innerLeft, rowY + 2.5);
        rowY += 12;
      }

      // Outer table border
      doc
        .rect(outerLeft + 3, tableY, outerWidth - 6, rowY - tableY)
        .lineWidth(0.8)
        .strokeColor(PRINT.black)
        .stroke();

      // ── Subtotal, Shipping & Grand Total Breakdown ────────────────────────
      let calcY = rowY + 4;

      const subtotalLine = (label: string, val: string) => {
        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(7)
          .fillColor(PRINT.black)
          .text(label, innerLeft + 90, calcY, { width: 90, align: 'right' });
        doc
          .font(PDF_FONTS.monoBold)
          .fontSize(7.5)
          .fillColor(PRINT.black)
          .text(val, colTotalX, calcY, { width: colTotalW, align: 'right' });
        calcY += 10;
      };

      subtotalLine('ITEM SUBTOTAL:', money(subtotal));
      if (discount > 0) {
        subtotalLine(
          `DISCOUNT ${order.couponCode ? `(${order.couponCode})` : ''}:`,
          `- ${money(discount)}`,
        );
      }
      subtotalLine('SHIPPING FEE:', shippingFee > 0 ? money(shippingFee) : 'FREE');

      // Highlighted Inverted Total Box
      const totalBoxY = calcY + 1;
      const totalBoxH = 20;
      doc.rect(outerLeft + 3, totalBoxY, outerWidth - 6, totalBoxH).fill(PRINT.black);

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(8.5)
        .fillColor(PRINT.white)
        .text('TOTAL INVOICE AMOUNT', innerLeft, totalBoxY + 5.5, { characterSpacing: 0.5 });

      doc
        .font(PDF_FONTS.monoBold)
        .fontSize(11.5)
        .fillColor(PRINT.white)
        .text(money(order.total), innerLeft, totalBoxY + 4.5, {
          width: innerWidth,
          align: 'right',
        });

      // Amount in words
      const wordsY = totalBoxY + totalBoxH + 3;
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(6.8)
        .fillColor(PRINT.black)
        .text(`IN WORDS: ${numberToWordsINR(order.total).toUpperCase()}`, innerLeft, wordsY, {
          width: innerWidth,
          lineBreak: false,
          ellipsis: true,
        });

      // ── Barcode & Order Reference ──────────────────────────────────────────
      const barcodeY = wordsY + 12;
      drawCode128B(doc, innerLeft + 20, barcodeY, innerWidth - 40, 24, String(orderRef));
      const barcodeTextY = barcodeY + 26;
      doc
        .font(PDF_FONTS.monoBold)
        .fontSize(8)
        .fillColor(PRINT.black)
        .text(`*${orderRef}*`, innerLeft, barcodeTextY, {
          width: innerWidth,
          align: 'center',
        });

      // ── Customer Support Terms & Signatory Footer ─────────────────────────
      const footerY = barcodeTextY + 11;
      const footerH = 418 - footerY;

      doc
        .rect(outerLeft + 3, footerY, outerWidth - 6, footerH)
        .lineWidth(1.2)
        .strokeColor(PRINT.black)
        .stroke();

      // Divider inside footer
      const footerSplit = innerLeft + 155;
      doc
        .moveTo(footerSplit, footerY)
        .lineTo(footerSplit, footerY + footerH)
        .lineWidth(1.0)
        .strokeColor(PRINT.black)
        .stroke();

      // Left Column: Support terms (single-line dedicated slots prevent overlapping)
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(6.8)
        .fillColor(PRINT.black)
        .text('CUSTOMER SUPPORT & RETURNS:', innerLeft + 4, footerY + 4);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(6.5)
        .fillColor(PRINT.black)
        .text('1. Report transit damage within 24h', innerLeft + 4, footerY + 13.5, {
          width: 145,
          lineBreak: false,
        })
        .text(`2. Helpline: ${BUSINESS_DETAILS.phone} (WhatsApp)`, innerLeft + 4, footerY + 23, {
          width: 145,
          lineBreak: false,
        })
        .text(`3. Email: ${BUSINESS_DETAILS.email}`, innerLeft + 4, footerY + 32.5, {
          width: 145,
          lineBreak: false,
        });

      // Right Column: Signatory
      const rightFootW = innerRight - footerSplit - 8;
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7.2)
        .fillColor(PRINT.black)
        .text('FOR FREGORO STUDIOS', footerSplit + 6, footerY + 4, {
          width: rightFootW,
          lineBreak: false,
        });
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(6.5)
        .fillColor(PRINT.black)
        .text('Authorised Fulfilment Centre', footerSplit + 6, footerY + 13.5, {
          width: rightFootW,
          lineBreak: false,
        });
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(6.2)
        .fillColor(PRINT.black)
        .text('Computer Generated Invoice', footerSplit + 6, footerY + 23, {
          width: rightFootW,
          lineBreak: false,
        });
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(6.2)
        .fillColor(PRINT.black)
        .text('No signature required', footerSplit + 6, footerY + 32.5, {
          width: rightFootW,
          lineBreak: false,
        });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Full-page A4 Tax Invoice PDF.
 * Available when format === 'a4' is explicitly requested.
 */
async function generateA4InvoicePdf(order: InvoiceOrder): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 28, bottom: 28, left: 32, right: 32 },
        autoFirstPage: true,
        info: {
          Title: `Tax Invoice ${order.invoiceNumber || order.publicOrderId || order.id}`,
          Author: BUSINESS_DETAILS.name,
          Subject: 'Tax Invoice & Packing Slip',
        },
      });

      registerPdfFonts(doc);

      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      const pageLeft = 32;
      const pageRight = 563;
      const contentWidth = pageRight - pageLeft; // 531 pt

      const orderRef = order.publicOrderId || order.id;
      const invoiceNo =
        order.invoiceNumber ||
        `INV-${String(orderRef)
          .replace(/[^a-zA-Z0-9-]/g, '')
          .slice(-10)}`;
      const formattedDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      const isCashOnDelivery =
        order.paymentProvider === 'cod' ||
        order.paymentMethod?.toLowerCase().includes('cod') ||
        order.paymentMethod?.toLowerCase().includes('cash');

      const addr = parseShippingAddress(order.shippingAddress, order.user);
      const email = addr.email && addr.email !== 'N/A' ? addr.email : '';

      const items = order.items || [];
      const subtotal =
        order.subtotal ??
        items.reduce((sum, item) => sum + itemUnitPrice(item) * item.quantity, 0);
      const discount = order.discount || 0;
      const shippingFee = order.shippingFee || 0;

      // Registration marks
      drawRegistrationMarks(doc, pageLeft - 6, 22, contentWidth + 12, 794, 5);

      // Header
      const logoWidth = 98;
      drawBrandLogo(doc, pageLeft, 30, logoWidth);

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(11)
        .fillColor(PRINT.black)
        .text('FREGORO STUDIOS', pageLeft, 76, { characterSpacing: 0.5 });
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7)
        .fillColor(PRINT.black)
        .text('BESPOKE PRINT · CUSTOM APPAREL · EDITORIAL STUDIO', pageLeft, 89, {
          characterSpacing: 0.3,
        });

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7.5)
        .fillColor(PRINT.black)
        .text(BUSINESS_DETAILS.addressLine1, pageLeft, 100)
        .text(BUSINESS_DETAILS.addressLine2, pageLeft, 110)
        .text(
          `TEL: ${BUSINESS_DETAILS.phone}   ·   EMAIL: ${BUSINESS_DETAILS.email}`,
          pageLeft,
          120,
        );

      // Right Header Block
      const rightX = pageLeft + 310;
      const rightWidth = pageRight - rightX;

      doc.rect(rightX, 30, rightWidth, 16).fill(PRINT.black);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7.5)
        .fillColor(PRINT.white)
        .text('TAX INVOICE & PACKING SLIP', rightX, 34.5, {
          width: rightWidth,
          align: 'center',
          characterSpacing: 0.8,
        });

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(22)
        .fillColor(PRINT.black)
        .text('INVOICE', rightX, 50, { width: rightWidth, align: 'right', characterSpacing: 0.5 });

      // Invoice metadata box
      const metaBoxY = 76;
      doc
        .rect(rightX, metaBoxY, rightWidth, 50)
        .lineWidth(0.8)
        .strokeColor(PRINT.black)
        .stroke();

      const metaRow = (label: string, val: string, yPos: number, isMono = false) => {
        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(7)
          .fillColor(PRINT.black)
          .text(label, rightX + 8, yPos, { width: 76 });
        doc
          .font(isMono ? PDF_FONTS.monoBold : PDF_FONTS.sansBold)
          .fontSize(7.5)
          .fillColor(PRINT.black)
          .text(val, rightX + 84, yPos, { width: rightWidth - 92, align: 'right' });
      };

      metaRow('INVOICE NO.', invoiceNo, metaBoxY + 6, true);
      metaRow('ORDER REF.', String(orderRef), metaBoxY + 17, true);
      metaRow('DATE ISSUED', formattedDate, metaBoxY + 28, false);
      metaRow('TAX TYPE', 'RETAIL INVOICE', metaBoxY + 39, false);

      // Divider line
      doc
        .moveTo(pageLeft, 134)
        .lineTo(pageRight, 134)
        .lineWidth(1.2)
        .strokeColor(PRINT.black)
        .stroke();

      // Dispatch & Payment High-Contrast Strip
      const stripY = 142;
      const stripH = 34;

      doc
        .rect(pageLeft, stripY, contentWidth, stripH)
        .lineWidth(1.0)
        .strokeColor(PRINT.black)
        .stroke();

      const badgeW = isCashOnDelivery ? 130 : 120;
      doc.rect(pageLeft + 8, stripY + 6, badgeW, 14).fill(PRINT.black);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7.5)
        .fillColor(PRINT.white)
        .text(
          isCashOnDelivery ? '[ CASH ON DELIVERY ]' : '[ PREPAID SHIPMENT ]',
          pageLeft + 8,
          stripY + 9,
          { width: badgeW, align: 'center', characterSpacing: 0.5 },
        );

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(8.5)
        .fillColor(PRINT.black)
        .text(
          isCashOnDelivery
            ? `COLLECT ${money(order.total)} FROM CUSTOMER AT DOORSTEP`
            : 'ZERO AMOUNT DUE — DO NOT COLLECT CASH AT DELIVERY',
          pageLeft + 8,
          stripY + 23,
          { width: 320 },
        );

      const barcodeWidth = 175;
      const barcodeX = pageRight - barcodeWidth - 8;
      drawCode128B(doc, barcodeX, stripY + 5, barcodeWidth, 16, String(orderRef));
      doc
        .font(PDF_FONTS.monoBold)
        .fontSize(7)
        .fillColor(PRINT.black)
        .text(`*${orderRef}*`, barcodeX, stripY + 23, {
          width: barcodeWidth,
          align: 'center',
        });

      // Addresses Grid
      const addressY = 184;
      const addressGap = 14;
      const colWidth = (contentWidth - addressGap) / 2;
      const rightColX = pageLeft + colWidth + addressGap;
      const boxHeight = 114;

      // Left Box: Billed / Shipped To
      doc
        .rect(pageLeft, addressY, colWidth, boxHeight)
        .lineWidth(0.8)
        .strokeColor(PRINT.black)
        .stroke();
      doc.rect(pageLeft, addressY, colWidth, 15).fill(PRINT.black);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7)
        .fillColor(PRINT.white)
        .text('BILLED TO / SHIPPED TO', pageLeft + 8, addressY + 4, {
          characterSpacing: 0.6,
        });

      let addrCursorY = addressY + 20;
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(10.5)
        .fillColor(PRINT.black)
        .text(addr.name || 'Valued Customer', pageLeft + 8, addrCursorY, {
          width: colWidth - 16,
          lineBreak: false,
          ellipsis: true,
        });
      addrCursorY += 14;

      for (const line of [addr.streetLine1, addr.streetLine2].filter(Boolean)) {
        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(8)
          .fillColor(PRINT.black)
          .text(line, pageLeft + 8, addrCursorY, { width: colWidth - 16 });
        addrCursorY += 11;
      }

      if (addr.cityStateZip) {
        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(9)
          .fillColor(PRINT.black)
          .text(addr.cityStateZip, pageLeft + 8, addrCursorY, { width: colWidth - 16 });
        addrCursorY += 12;
      }

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(8)
        .fillColor(PRINT.black)
        .text(`Phone: ${addr.phone || 'Not provided'}`, pageLeft + 8, addrCursorY);

      // Right Box: Fulfilment Specifications
      doc
        .rect(rightColX, addressY, colWidth, boxHeight)
        .lineWidth(0.8)
        .strokeColor(PRINT.black)
        .stroke();
      doc.rect(rightColX, addressY, colWidth, 15).fill(PRINT.black);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7)
        .fillColor(PRINT.white)
        .text('PAYMENT & FULFILMENT SPECIFICATIONS', rightColX + 8, addressY + 4, {
          characterSpacing: 0.6,
        });

      let specY = addressY + 21;
      const specRow = (label: string, value: string, isMono = false) => {
        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(7)
          .fillColor(PRINT.black)
          .text(label.toUpperCase(), rightColX + 8, specY, { width: 88 });
        doc
          .font(isMono ? PDF_FONTS.monoBold : PDF_FONTS.sansBold)
          .fontSize(7.5)
          .fillColor(PRINT.black)
          .text(value, rightColX + 96, specY, { width: colWidth - 104, ellipsis: true });
        specY += 13;
      };

      specRow('Payment Mode', isCashOnDelivery ? 'Cash on Delivery' : 'Paid Online');
      specRow('Payment Status', (order.paymentStatus || (isCashOnDelivery ? 'Pending' : 'Paid')).toUpperCase());
      specRow('Fulfilment Hub', 'Fregoro Studios Hub, Thiruvallur');
      specRow('Dispatch SLA', 'Within 24 – 48 Hours');
      const carrier = order.carrier || order.shippingCarrier;
      specRow('Courier / AWB', `${carrier || 'Assigned Courier'}${order.trackingNumber ? ` · ${order.trackingNumber}` : ''}`, true);

      // Itemized Table
      const colNo = pageLeft + 6;
      const colDesc = pageLeft + 26;
      const colQty = pageLeft + 356;
      const colRate = pageLeft + 394;
      const colAmount = pageLeft + 466;

      const drawItemsHeader = (y: number) => {
        doc.rect(pageLeft, y, contentWidth, 17).fill(PRINT.black);
        doc.font(PDF_FONTS.sansBold).fontSize(7).fillColor(PRINT.white);
        doc.text('#', colNo, y + 5, { width: 16 });
        doc.text('ITEM DESCRIPTION & SPECIFICATIONS', colDesc, y + 5, { width: 320 });
        doc.text('QTY', colQty, y + 5, { width: 32, align: 'center' });
        doc.text('UNIT PRICE', colRate, y + 5, { width: 66, align: 'right' });
        doc.text('AMOUNT', colAmount, y + 5, { width: 62, align: 'right' });
        return y + 17;
      };

      const tableTop = addressY + boxHeight + 12;
      let currentY = drawItemsHeader(tableTop);

      items.forEach((item, index) => {
        const price = itemUnitPrice(item);
        const lineTotal = price * item.quantity;
        const title =
          item.productNameSnapshot || item.product?.name || `Product #${item.productId}`;

        const specs: string[] = [];
        if (item.size) specs.push(`Size: ${item.size}`);
        if (item.variant && item.variant !== 'default') specs.push(`Variant: ${item.variant}`);
        const specLine = specs.join(' · ');
        const rowHeight = specLine ? 26 : 20;

        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(8.5)
          .fillColor(PRINT.black)
          .text(String(index + 1).padStart(2, '0'), colNo, currentY + 5, { width: 16 });

        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(8.5)
          .fillColor(PRINT.black)
          .text(title, colDesc, currentY + 5, { width: 320, lineBreak: false });

        if (specLine) {
          doc
            .font(PDF_FONTS.sansBold)
            .fontSize(7)
            .fillColor(PRINT.black)
            .text(specLine, colDesc, currentY + 15, { width: 320 });
        }

        doc
          .font(PDF_FONTS.monoBold)
          .fontSize(8.5)
          .fillColor(PRINT.black)
          .text(String(item.quantity), colQty, currentY + 5, { width: 32, align: 'center' });

        doc
          .font(PDF_FONTS.monoBold)
          .fontSize(8.5)
          .fillColor(PRINT.black)
          .text(money(price), colRate, currentY + 5, { width: 66, align: 'right' });

        doc
          .font(PDF_FONTS.monoBold)
          .fontSize(8.5)
          .fillColor(PRINT.black)
          .text(money(lineTotal), colAmount, currentY + 5, { width: 62, align: 'right' });

        doc
          .moveTo(pageLeft, currentY + rowHeight)
          .lineTo(pageRight, currentY + rowHeight)
          .lineWidth(0.8)
          .strokeColor(PRINT.black)
          .stroke();

        currentY += rowHeight;
      });

      // Outer table border
      doc
        .rect(pageLeft, tableTop, contentWidth, currentY - tableTop)
        .lineWidth(0.8)
        .strokeColor(PRINT.black)
        .stroke();

      // Totals Box
      const totalsY = currentY + 12;
      const wordsBoxWidth = 285;

      doc
        .rect(pageLeft, totalsY, wordsBoxWidth, 76)
        .lineWidth(0.8)
        .strokeColor(PRINT.black)
        .stroke();
      doc.rect(pageLeft, totalsY, wordsBoxWidth, 14).fill(PRINT.black);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7)
        .fillColor(PRINT.white)
        .text('AMOUNT IN WORDS', pageLeft + 8, totalsY + 4, { characterSpacing: 0.6 });

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(8)
        .fillColor(PRINT.black)
        .text(numberToWordsINR(order.total), pageLeft + 8, totalsY + 20, {
          width: wordsBoxWidth - 16,
          lineGap: 1.5,
        });

      // Right Totals Box
      const totalsBoxX = pageRight - 226;
      const totalsBoxW = 226;
      doc
        .rect(totalsBoxX, totalsY, totalsBoxW, 76)
        .lineWidth(0.8)
        .strokeColor(PRINT.black)
        .stroke();

      let rowY2 = totalsY + 6;
      const totalRow = (label: string, value: string) => {
        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(7.5)
          .fillColor(PRINT.black)
          .text(label, totalsBoxX + 10, rowY2, { width: 120 });
        doc
          .font(PDF_FONTS.monoBold)
          .fontSize(8)
          .fillColor(PRINT.black)
          .text(value, totalsBoxX + 130, rowY2, { width: totalsBoxW - 140, align: 'right' });
        rowY2 += 12;
      };

      totalRow('Item Subtotal', money(subtotal));
      if (discount > 0) {
        totalRow(`Discount${order.couponCode ? ` (${order.couponCode})` : ''}`, `- ${money(discount)}`);
      }
      totalRow('Shipping & Packaging', shippingFee > 0 ? money(shippingFee) : 'FREE');

      const grandTotalY = totalsY + 48;
      doc.rect(totalsBoxX, grandTotalY, totalsBoxW, 28).fill(PRINT.black);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(8.5)
        .fillColor(PRINT.white)
        .text('TOTAL AMOUNT', totalsBoxX + 10, grandTotalY + 9, { characterSpacing: 0.5 });
      doc
        .font(PDF_FONTS.monoBold)
        .fontSize(12)
        .fillColor(PRINT.white)
        .text(money(order.total), totalsBoxX + 90, grandTotalY + 8, {
          width: totalsBoxW - 100,
          align: 'right',
        });

      // Footer
      const footerY = totalsY + 88;
      doc
        .moveTo(pageLeft, footerY)
        .lineTo(pageRight, footerY)
        .lineWidth(1.0)
        .strokeColor(PRINT.black)
        .stroke();

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7.5)
        .fillColor(PRINT.black)
        .text('CUSTOMER SUPPORT & REPLACEMENT POLICY', pageLeft, footerY + 8);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7)
        .fillColor(PRINT.black)
        .text(
          [
            '1. Inspect the parcel upon delivery. Report any courier damage within 24 hours of receipt.',
            '2. Bespoke and custom-printed goods are crafted exclusively according to your order specs.',
            `3. Support Desk: WhatsApp / Call ${BUSINESS_DETAILS.phone}   ·   Email: ${BUSINESS_DETAILS.email}`,
            '4. Retain this invoice and packing slip for any warranty or exchange enquiries.',
          ].join('\n'),
          pageLeft,
          footerY + 19,
          { width: 310, lineGap: 2 },
        );

      const signX = pageLeft + 335;
      const signWidth = pageRight - signX;
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7.5)
        .fillColor(PRINT.black)
        .text('FOR FREGORO STUDIOS', signX, footerY + 8);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7)
        .fillColor(PRINT.black)
        .text('Authorised Fulfilment Centre, Thiruvallur', signX, footerY + 18);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(9.5)
        .fillColor(PRINT.black)
        .text('Fregoro Studios Fulfilment', signX, footerY + 32);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(6.5)
        .fillColor(PRINT.black)
        .text('Authorised Signatory · Computer-Generated Document', signX, footerY + 46);

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
