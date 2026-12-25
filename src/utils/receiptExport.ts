/**
 * Generates a downloadable Digital Design Receipt PNG entirely client-side
 * (preserving customer photo privacy) with Forever in Bloom branding,
 * customer name, design reference number, date, preview, itemized selections,
 * estimated price, and clear estimate disclaimer.
 */

export interface ReceiptData {
  businessName: string;
  customerName: string;
  designRef: string;
  dateLabel: string;
  bouquetSizeName: string;
  options: Array<{ label: string; value: string }>;
  priceLines: Array<{ label: string; value: string }>;
  totalLabel: string;
  totalValue: string;
}

async function urlToDataUrl(url: string): Promise<string> {
  if (url.startsWith('data:')) return url;
  const response = await fetch(url);
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not convert image'));
    };
    reader.onerror = () => reject(new Error('Image read failed'));
    reader.readAsDataURL(blob);
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function downloadDigitalDesignReceipt(
  svgElement: SVGSVGElement,
  data: ReceiptData
): Promise<boolean> {
  try {
    const clonedSvg = svgElement.cloneNode(true) as SVGSVGElement;
    clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clonedSvg.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
    clonedSvg.setAttribute('width', '560');
    clonedSvg.setAttribute('height', '700');

    const imageNodes = Array.from(clonedSvg.querySelectorAll('image'));
    await Promise.all(
      imageNodes.map(async (imgNode) => {
        const href =
          imgNode.getAttribute('href') ||
          imgNode.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
        if (href) {
          try {
            const dataUri = await urlToDataUrl(href);
            imgNode.setAttribute('href', dataUri);
            imgNode.setAttributeNS(
              'http://www.w3.org/1999/xlink',
              'href',
              dataUri
            );
          } catch {
            // keep original
          }
        }
      })
    );

    const svgString = new XMLSerializer().serializeToString(clonedSvg);
    const svgBlob = new Blob([svgString], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const svgUrl = URL.createObjectURL(svgBlob);
    const bouquetImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Preview render failed'));
      image.src = svgUrl;
    });

    const W = 1240;
    const H = 1680;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      URL.revokeObjectURL(svgUrl);
      return false;
    }

    // Warm cream background
    ctx.fillStyle = '#FBF9F4';
    ctx.fillRect(0, 0, W, H);

    // Outer frame
    ctx.strokeStyle = '#D6D3C4';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    // Forest green header band
    ctx.fillStyle = '#14532D';
    ctx.fillRect(32, 32, W - 64, 152);

    ctx.fillStyle = '#DCFCE7';
    ctx.font = '700 18px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('DIGITAL DESIGN ESTIMATE RECEIPT', 72, 82);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 44px Georgia, serif';
    ctx.fillText(data.businessName, 72, 138);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#E0F2FE';
    ctx.font = '700 22px sans-serif';
    ctx.fillText(`REF: ${data.designRef}`, W - 72, 92);
    ctx.font = '500 18px sans-serif';
    ctx.fillText(data.dateLabel, W - 72, 128);

    // Customer meta bar
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(32, 184, W - 64, 72);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E3A8A';
    ctx.font = '700 20px sans-serif';
    ctx.fillText(`Designed by: ${data.customerName}`, 72, 228);
    ctx.textAlign = 'right';
    ctx.fillText(`Style: ${data.bouquetSizeName}`, W - 72, 228);

    // Bouquet Preview Card (left column)
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(68, 294, 520, 660);
    ctx.strokeStyle = '#D6D3C4';
    ctx.lineWidth = 2;
    ctx.strokeRect(68, 294, 520, 660);
    ctx.drawImage(bouquetImg, 78, 304, 500, 625);
    URL.revokeObjectURL(svgUrl);

    // Selected Options (right column)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#5B21B6';
    ctx.font = '700 20px sans-serif';
    ctx.fillText('SELECTED OPTIONS', 628, 326);

    let y = 368;
    for (const opt of data.options) {
      ctx.fillStyle = '#475569';
      ctx.font = '700 15px sans-serif';
      ctx.fillText(opt.label.toUpperCase(), 628, y);
      y += 24;
      ctx.fillStyle = '#0F172A';
      ctx.font = '600 19px sans-serif';
      const wrapped = wrapText(ctx, opt.value, 540);
      for (const ln of wrapped.slice(0, 2)) {
        ctx.fillText(ln, 628, y);
        y += 26;
      }
      y += 14;
    }

    // Price Breakdown Section
    const tableTop = 1004;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(68, tableTop, W - 136, 460);
    ctx.strokeStyle = '#D6D3C4';
    ctx.lineWidth = 2;
    ctx.strokeRect(68, tableTop, W - 136, 460);

    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(68, tableTop, W - 136, 54);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ITEMIZED PRICE ESTIMATE', 96, tableTop + 34);

    let py = tableTop + 96;
    for (const line of data.priceLines) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#334155';
      ctx.font = '500 20px sans-serif';
      ctx.fillText(line.label, 96, py);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 20px sans-serif';
      ctx.fillText(line.value, W - 96, py);
      py += 38;
    }

    // Total Bar
    ctx.fillStyle = '#DCFCE7';
    ctx.fillRect(70, tableTop + 372, W - 140, 86);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#14532D';
    ctx.font = '700 28px Georgia, serif';
    ctx.fillText(data.totalLabel, 96, tableTop + 425);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#14532D';
    ctx.font = '800 32px sans-serif';
    ctx.fillText(data.totalValue, W - 96, tableTop + 426);

    // Clear Disclaimer Footer
    ctx.fillStyle = '#EDE9FE';
    ctx.fillRect(68, 1496, W - 136, 112);
    ctx.strokeStyle = '#5B21B6';
    ctx.lineWidth = 2;
    ctx.strokeRect(68, 1496, W - 136, 112);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#5B21B6';
    ctx.font = '700 18px sans-serif';
    ctx.fillText(
      'IMPORTANT: DESIGN ESTIMATE ONLY — NOT A PAYMENT RECEIPT OR CONFIRMED INVOICE',
      W / 2,
      1540
    );
    ctx.fillStyle = '#334155';
    ctx.font = '500 17px sans-serif';
    ctx.fillText(
      `Your order is confirmed only after ${data.businessName} reviews and accepts your enquiry.`,
      W / 2,
      1574
    );

    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `forever-in-bloom-receipt-${data.designRef}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}
