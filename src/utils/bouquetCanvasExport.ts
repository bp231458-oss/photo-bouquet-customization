/**
 * Renders the live BouquetPreview SVG onto a high-resolution HTML5 Canvas
 * with all external/blob photograph hrefs converted to inline base64 data URIs,
 * then downloads a crisp PNG file completely client-side (keeping photos private).
 */

async function urlToDataUrl(url: string): Promise<string> {
  if (url.startsWith('data:')) return url;
  const response = await fetch(url);
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not convert image to data URL'));
      }
    };
    reader.onerror = () => reject(new Error('Image read failed'));
    reader.readAsDataURL(blob);
  });
}

export async function downloadBouquetDesignPng(
  svgElement: SVGSVGElement,
  subtitle: string
): Promise<boolean> {
  try {
    const clonedSvg = svgElement.cloneNode(true) as SVGSVGElement;
    clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clonedSvg.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
    clonedSvg.setAttribute('width', '1120');
    clonedSvg.setAttribute('height', '1400');

    // Convert every <image> inside the SVG to an embedded base64 data URI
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
            // Leave original href if conversion fails
          }
        }
      })
    );

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(clonedSvg);
    const svgBlob = new Blob([svgString], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const svgUrl = URL.createObjectURL(svgBlob);

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to render bouquet image'));
      image.src = svgUrl;
    });

    const canvas = document.createElement('canvas');
    const width = 1200;
    const height = 1560;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      URL.revokeObjectURL(svgUrl);
      return false;
    }

    // Soft pastel studio backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#FCF8F9');
    bgGrad.addColorStop(0.5, '#FFFFFF');
    bgGrad.addColorStop(1, '#F6F1F8');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle hairline editorial border
    ctx.strokeStyle = '#E8DCE1';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, width - 56, height - 56);

    // Top studio wordmark
    ctx.fillStyle = '#2D2128';
    ctx.font = '600 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Forever in Bloom', width / 2, 92);

    ctx.fillStyle = '#7D6772';
    ctx.font = '400 20px sans-serif';
    ctx.fillText('Custom Photo Bouquet Design', width / 2, 124);

    // Draw bouquet artwork centered preserving 560:700 aspect ratio
    ctx.drawImage(img, 64, 130, 1072, 1340);
    URL.revokeObjectURL(svgUrl);

    // Bottom clean summary caption
    ctx.fillStyle = '#6E5B64';
    ctx.font = '500 20px sans-serif';
    ctx.fillText(subtitle, width / 2, height - 58);

    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = 'forever-in-bloom-bouquet.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch {
    return false;
  }
}
