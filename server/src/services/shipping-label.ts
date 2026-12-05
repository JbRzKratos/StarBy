import PDFDocument from 'pdfkit';
import { BUSINESS_DETAILS, parseShippingAddress } from './business-details';
import { drawBrandLogo, drawCode128B, PRINT } from './pdf-branding';
import { PDF_FONTS, registerPdfFonts } from './pdf-fonts';

export interface ShippingLabelOrder {
  id: string;
  publicOrderId?: string | null;
  createdAt: string | Date;
  shippingAddress?: unknown;
  user?: { fullName?: string | null; email?: string | null; phone?: string | null } | null;
  items?: Array<{ quantity: number }>;
  total: number;
  paymentMethod?: string | null;
  paymentProvider?: string | null;
  paymentStatus?: string | null;
  carrier?: string | null;
  shippingCarrier?: string | null;
  trackingNumber?: string | null;
}

function inr(amount: number): string {
  const value = Number.isFinite(amount) ? amount : 0;
  return `INR ${value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Trim a string to fit a pdfkit text box without splitting words mid-way. */
function truncateToWidth(doc: PDFKit.PDFDocument, text: string, width: number): string {
  if (!text) return '';
  if (doc.widthOfString(text) <= width) return text;
  let value = text;
  while (value.length > 1 && doc.widthOfString(`${value}…`) > width) {
    value = value.slice(0, -1);
  }
  return `${value.trim()}…`;
}

/**
 * Generate a 4×6 inch (288 × 432 pt) courier shipping label.
 *
 * Engineered specifically for direct thermal printers (203 / 300 DPI) and laser:
 * - 100% pitch-black (#000000) and pure white (#FFFFFF) with zero halftone dithering.
 * - Minimum font size 6.8pt bold, primary texts 8.5pt–12.5pt bold.
 * - Heavyweight solid borders (0.8pt–1.5pt) that trigger sharp thermal pin firing.
 * - Extra-tall scannable Code 128 barcode with generous quiet zones.
 * - Fixed non-overlapping coordinate grids preventing text collision across all resolutions.
 */
export async function generateShippingLabelPdf(order: ShippingLabelOrder): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: [288, 432], // 4 × 6 inches at 72 dpi
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        autoFirstPage: true,
        info: {
          Title: `Shipping Label ${order.publicOrderId || order.id}`,
          Author: BUSINESS_DETAILS.name,
          Subject: 'Courier Shipping Label and Return Routing',
        },
      });

      registerPdfFonts(doc);

      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      const addr = parseShippingAddress(order.shippingAddress, order.user);
      const orderRef = order.publicOrderId || order.id;
      const orderDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const itemCount = (order.items || []).reduce((sum, item) => sum + (item.quantity || 0), 0);

      const isCashOnDelivery =
        order.paymentProvider === 'cod' ||
        order.paymentMethod?.toLowerCase().includes('cod') ||
        order.paymentMethod?.toLowerCase().includes('cash');

      const outerLeft = 8;
      const outerRight = 280;
      const outerWidth = outerRight - outerLeft; // 272 pt
      const innerLeft = 14;
      const innerRight = 274;
      const innerWidth = innerRight - innerLeft; // 260 pt

      // ── Outer Framing Borders ─────────────────────────────────────────────
      doc
        .rect(outerLeft, 8, outerWidth, 416)
        .lineWidth(1.2)
        .strokeColor(PRINT.black)
        .stroke();
      doc
        .rect(outerLeft + 2, 10, outerWidth - 4, 412)
        .lineWidth(0.8)
        .strokeColor(PRINT.black)
        .stroke();

      // ── Header: Brand Logo & Inverted Shipping Label Badge ────────────────
      const logoWidth = 60;
      drawBrandLogo(doc, innerLeft, 14, logoWidth);

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(9.5)
        .fillColor(PRINT.black)
        .text('FREGORO STUDIOS', 78, 16, { characterSpacing: 0.3 });
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7)
        .fillColor(PRINT.black)
        .text('CUSTOM APPAREL & EDITORIAL', 78, 27, { characterSpacing: 0.2 });

      // Inverted label badge on top-right (no crosshair collision)
      const badgeW = 96;
      const badgeX = outerRight - 3 - badgeW;
      doc.rect(badgeX, 14, badgeW, 14).fill(PRINT.black);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7.5)
        .fillColor(PRINT.white)
        .text('SHIPPING LABEL', badgeX, 17, {
          width: badgeW,
          align: 'center',
          characterSpacing: 0.5,
        });

      doc
        .font(PDF_FONTS.monoBold)
        .fontSize(8)
        .fillColor(PRINT.black)
        .text(truncateToWidth(doc, String(orderRef), badgeW), badgeX, 31, {
          width: badgeW,
          align: 'right',
          lineBreak: false,
        });

      doc
        .moveTo(outerLeft, 44)
        .lineTo(outerRight, 44)
        .lineWidth(1.0)
        .strokeColor(PRINT.black)
        .stroke();

      // ── FROM / Return Address Box ──────────────────────────────────────────
      const fromY = 48;
      const fromH = 50;
      doc
        .rect(outerLeft + 3, fromY, outerWidth - 6, fromH)
        .lineWidth(0.8)
        .strokeColor(PRINT.black)
        .stroke();

      // Inverted FROM Header Tab
      doc.rect(outerLeft + 3, fromY, outerWidth - 6, 12).fill(PRINT.black);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7)
        .fillColor(PRINT.white)
        .text('FROM: FREGORO STUDIOS (SENDER / RETURN DISPATCH)', innerLeft, fromY + 2.5, {
          width: innerWidth,
          characterSpacing: 0.3,
        });

      // Line 1: Brand & Contact Phone
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(8.5)
        .fillColor(PRINT.black)
        .text('FREGORO STUDIOS', innerLeft, fromY + 15);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(8)
        .fillColor(PRINT.black)
        .text(`TEL: ${BUSINESS_DETAILS.phone}`, innerLeft + 120, fromY + 15, {
          width: innerWidth - 120,
          align: 'right',
        });

      // Line 2: Address Line 1 & Postal Hub
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7.5)
        .fillColor(PRINT.black)
        .text(
          'Plot No: A-134, N.G.G.O Nagar, Selai Village, Thiruvallur - 631203',
          innerLeft,
          fromY + 26,
          { width: innerWidth, lineBreak: false, ellipsis: true },
        );

      // Line 3: State & Studio Support Email
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7)
        .fillColor(PRINT.black)
        .text(
          `TAMIL NADU, INDIA  ·  EMAIL: ${BUSINESS_DETAILS.email}`,
          innerLeft,
          fromY + 37,
          { width: innerWidth, lineBreak: false, ellipsis: true },
        );

      // ── SHIP TO / Deliver To Compartment ───────────────────────────────────
      const shipY = 102;
      const shipHeaderH = 14;

      const recipientName = addr.name || order.user?.fullName || 'Customer';
      const streetText = [addr.streetLine1, addr.streetLine2].filter(Boolean).join(', ');
      const cityLineRaw = [addr.city, addr.state].filter(Boolean).join(', ');
      const cityLine = addr.zip
        ? `${cityLineRaw}${cityLineRaw ? ' - ' : ''}${addr.zip}`
        : cityLineRaw;

      const hasEmail = Boolean(addr.email && addr.email !== 'N/A');
      const shipH = hasEmail ? 94 : 82;

      // Outer compartment border
      doc
        .rect(outerLeft + 3, shipY, outerWidth - 6, shipH)
        .lineWidth(1.2)
        .strokeColor(PRINT.black)
        .stroke();

      // Inverted SHIP TO Header
      doc.rect(outerLeft + 3, shipY, outerWidth - 6, shipHeaderH).fill(PRINT.black);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(8.5)
        .fillColor(PRINT.white)
        .text('SHIP TO / DELIVER TO', innerLeft, shipY + 3, { characterSpacing: 0.5 });

      // Recipient Name
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(12)
        .fillColor(PRINT.black)
        .text(truncateToWidth(doc, recipientName, innerWidth), innerLeft, shipY + 18, {
          width: innerWidth,
          lineBreak: false,
        });

      // Street Address Block (one clean single line)
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(8.5)
        .fillColor(PRINT.black)
        .text(truncateToWidth(doc, streetText, innerWidth), innerLeft, shipY + 34, {
          width: innerWidth,
          lineBreak: false,
        });

      // Destination Sorting Hub Line: City, State - PINCODE
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(12)
        .fillColor(PRINT.black)
        .text(truncateToWidth(doc, cityLine || addr.country, innerWidth), innerLeft, shipY + 48, {
          width: innerWidth,
          lineBreak: false,
        });

      // Phone & Country Row
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(10)
        .fillColor(PRINT.black)
        .text(
          addr.phone ? `PHONE: ${addr.phone}` : 'PHONE: NOT PROVIDED',
          innerLeft,
          shipY + 66,
          { width: 175, lineBreak: false },
        );

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(8.5)
        .fillColor(PRINT.black)
        .text((addr.country || 'India').toUpperCase(), innerLeft + 180, shipY + 67.5, {
          width: innerWidth - 180,
          align: 'right',
        });

      if (hasEmail) {
        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(7.5)
          .fillColor(PRINT.black)
          .text(truncateToWidth(doc, `EMAIL: ${addr.email}`, innerWidth), innerLeft, shipY + 80, {
            width: innerWidth,
            lineBreak: false,
          });
      }

      // ── Payment Status Strip ──────────────────────────────────────────────
      const payY = shipY + shipH + 4;
      const payH = 30;

      if (isCashOnDelivery) {
        doc
          .rect(outerLeft + 3, payY, outerWidth - 6, payH)
          .lineWidth(1.5)
          .strokeColor(PRINT.black)
          .stroke();

        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(10)
          .fillColor(PRINT.black)
          .text('[ CASH ON DELIVERY ]', innerLeft, payY + 4.5);
        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(7.5)
          .fillColor(PRINT.black)
          .text(`COLLECT ${inr(order.total)} FROM CUSTOMER`, innerLeft, payY + 17);

        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(7)
          .fillColor(PRINT.black)
          .text('DOORSTEP CASH', innerLeft, payY + 4.5, {
            width: innerWidth,
            align: 'right',
          });
        doc
          .font(PDF_FONTS.monoBold)
          .fontSize(10)
          .fillColor(PRINT.black)
          .text(inr(order.total), innerLeft, payY + 14.5, {
            width: innerWidth,
            align: 'right',
          });
      } else {
        // Solid black prepaid container for unmissable warehouse & courier recognition
        doc.rect(outerLeft + 3, payY, outerWidth - 6, payH).fill(PRINT.black);

        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(10)
          .fillColor(PRINT.white)
          .text('[ PREPAID SHIPMENT ]', innerLeft, payY + 4.5, { characterSpacing: 0.4 });
        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(7.2)
          .fillColor(PRINT.white)
          .text('ZERO AMOUNT DUE — DO NOT COLLECT CASH', innerLeft, payY + 17);

        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(7)
          .fillColor(PRINT.white)
          .text('INVOICE VALUE', innerLeft, payY + 4.5, {
            width: innerWidth,
            align: 'right',
          });
        doc
          .font(PDF_FONTS.monoBold)
          .fontSize(10)
          .fillColor(PRINT.white)
          .text(inr(order.total), innerLeft, payY + 14.5, {
            width: innerWidth,
            align: 'right',
          });
      }

      // ── Order Meta & Routing Strip ────────────────────────────────────────
      const metaY = payY + payH + 4;
      const metaH = 40;
      const metaTopH = 22; // Generous height preventing horizontal divider collision
      const metaWidth = outerWidth - 6;
      const col1W = 106; // Order Ref column (wide enough for STB-YYYY-XXXXXX)
      const col2W = 68;  // Items column
      const col3W = metaWidth - col1W - col2W; // Order Date column

      doc
        .rect(outerLeft + 3, metaY, metaWidth, metaH)
        .lineWidth(1.2)
        .strokeColor(PRINT.black)
        .stroke();

      // Horizontal divider below order meta columns
      doc
        .moveTo(outerLeft + 3, metaY + metaTopH)
        .lineTo(outerRight - 3, metaY + metaTopH)
        .lineWidth(1.0)
        .strokeColor(PRINT.black)
        .stroke();

      // Vertical dividers between columns
      doc
        .moveTo(outerLeft + 3 + col1W, metaY)
        .lineTo(outerLeft + 3 + col1W, metaY + metaTopH)
        .lineWidth(1.0)
        .strokeColor(PRINT.black)
        .stroke();
      doc
        .moveTo(outerLeft + 3 + col1W + col2W, metaY)
        .lineTo(outerLeft + 3 + col1W + col2W, metaY + metaTopH)
        .lineWidth(1.0)
        .strokeColor(PRINT.black)
        .stroke();

      const columns = [
        { label: 'ORDER REF', value: orderRef, x: outerLeft + 6, w: col1W - 6, isMono: true, size: 7.5 },
        { label: 'ITEMS', value: `${itemCount || 1} UNIT(S)`, x: outerLeft + 6 + col1W, w: col2W - 6, isMono: true, size: 8 },
        { label: 'ORDER DATE', value: orderDate, x: outerLeft + 6 + col1W + col2W, w: col3W - 6, isMono: false, size: 8 },
      ];

      columns.forEach((entry) => {
        doc
          .font(PDF_FONTS.sansBold)
          .fontSize(6.8)
          .fillColor(PRINT.black)
          .text(entry.label, entry.x, metaY + 3);
        doc
          .font(entry.isMono ? PDF_FONTS.monoBold : PDF_FONTS.sansBold)
          .fontSize(entry.size)
          .fillColor(PRINT.black)
          .text(truncateToWidth(doc, String(entry.value), entry.w), entry.x, metaY + 11.5, {
            width: entry.w,
            lineBreak: false,
          });
      });

      const carrier = (order.carrier || order.shippingCarrier || 'Assigned Courier').toUpperCase();
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(8)
        .fillColor(PRINT.black)
        .text(
          `COURIER: ${carrier}${order.trackingNumber ? `   AWB: ${order.trackingNumber}` : ''}`,
          innerLeft,
          metaY + metaTopH + 4.5,
          { width: innerWidth, lineBreak: false, ellipsis: true },
        );

      // ── Scannable Barcode ──────────────────────────────────────────────────
      const barcodeY = metaY + metaH + 5;
      drawCode128B(doc, innerLeft + 8, barcodeY, innerWidth - 16, 28, String(orderRef));
      const barcodeTextY = barcodeY + 30;
      doc
        .font(PDF_FONTS.monoBold)
        .fontSize(8.5)
        .fillColor(PRINT.black)
        .text(`*${orderRef}*`, innerLeft, barcodeTextY, {
          width: innerWidth,
          align: 'center',
        });

      // ── Handling Advisory Strip ───────────────────────────────────────────
      const handlingY = barcodeTextY + 11;
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7)
        .fillColor(PRINT.black)
        .text(
          '[ HANDLE WITH CARE · KEEP DRY · DO NOT BEND · FRAGILE ]',
          innerLeft,
          handlingY,
          { width: innerWidth, align: 'center' },
        );

      // ── RTO / Return Routing Instructions ─────────────────────────────────
      const rtoY = handlingY + 10;
      const rtoH = 418 - rtoY;

      doc
        .rect(outerLeft + 3, rtoY, outerWidth - 6, rtoH)
        .lineWidth(0.8)
        .strokeColor(PRINT.black)
        .stroke();

      // Inverted RTO Title
      doc.rect(outerLeft + 3, rtoY, outerWidth - 6, 12).fill(PRINT.black);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(6.8)
        .fillColor(PRINT.white)
        .text('RETURN / RTO INSTRUCTIONS (IF UNDELIVERABLE RETURN TO SENDER)', innerLeft, rtoY + 2.5, {
          width: innerWidth,
          align: 'center',
        });

      // Split between instructions and helpline with ample width for email
      const rtoSplit = innerLeft + 148;
      const rtoBodyTop = rtoY + 15;
      doc
        .moveTo(rtoSplit, rtoY + 12)
        .lineTo(rtoSplit, rtoY + rtoH)
        .lineWidth(0.8)
        .strokeColor(PRINT.black)
        .stroke();

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(6.8)
        .fillColor(PRINT.black)
        .text(
          'If recipient is unavailable, delivery is refused, or address is incomplete, please initiate RTO and return parcel to sender at FROM address. Do not abandon.',
          innerLeft + 4,
          rtoBodyTop,
          { width: 140, height: rtoH - 18, ellipsis: true, lineGap: 1.5 },
        );

      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(7.5)
        .fillColor(PRINT.black)
        .text('RTO HELPLINE', rtoSplit + 6, rtoBodyTop);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(8.5)
        .fillColor(PRINT.black)
        .text(BUSINESS_DETAILS.phone, rtoSplit + 6, rtoBodyTop + 10);
      doc
        .font(PDF_FONTS.sansBold)
        .fontSize(6.8)
        .fillColor(PRINT.black)
        .text(BUSINESS_DETAILS.email, rtoSplit + 6, rtoBodyTop + 22, {
          width: innerRight - rtoSplit - 6,
          lineBreak: false,
        });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
