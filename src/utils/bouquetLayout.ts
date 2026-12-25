import type { PhotoArrangementStyle } from '../types/bouquet';

export interface PhotoSlotGeometry {
  x: number;
  y: number;
  width: number;
  height: number;
  rotate: number;
  stemEndX: number;
  stemEndY: number;
  zOrder: number;
  isLandscape: boolean;
}

/**
 * Computes natural, hand-arranged bouquet photo layouts for 1 to 18 photos
 * inside the 560x700 Forever in Bloom Korean bouquet coordinate system.
 * Supports 4 distinct arrangement styles customers can switch live.
 */
export function getPhotoSlotLayout(
  count: number,
  arrangement: PhotoArrangementStyle = 'signature-fan'
): PhotoSlotGeometry[] {
  const n = Math.max(0, Math.min(count, 18));
  if (n === 0) return [];

  // Base signature fan preset coordinates [centerX, centerY, rotateDeg, width, height, isLandscape]
  const signaturePresets: Record<
    number,
    Array<[number, number, number, number, number, boolean]>
  > = {
    1: [[280, 224, -2, 118, 144, false]],
    2: [
      [226, 226, -12, 108, 132, false],
      [334, 224, 11, 108, 132, false],
    ],
    3: [
      [190, 240, -18, 100, 124, false],
      [280, 198, -1, 106, 130, false],
      [370, 238, 17, 100, 124, false],
    ],
    4: [
      [176, 246, -21, 96, 118, false],
      [244, 192, -7, 98, 120, false],
      [318, 194, 8, 98, 120, false],
      [384, 246, 20, 96, 118, false],
    ],
    5: [
      [166, 254, -23, 90, 112, false],
      [224, 188, -10, 92, 114, false],
      [284, 170, 1, 94, 116, false],
      [344, 192, 12, 92, 114, false],
      [394, 254, 22, 90, 112, false],
    ],
    6: [
      [178, 198, -19, 84, 104, false],
      [246, 166, -6, 86, 106, false],
      [318, 168, 7, 86, 106, false],
      [384, 202, 19, 84, 104, false],
      [224, 272, -11, 114, 86, true],
      [340, 272, 11, 90, 108, false],
    ],
    7: [
      [168, 206, -22, 82, 102, false],
      [228, 164, -9, 82, 102, false],
      [286, 156, 2, 84, 104, false],
      [346, 170, 12, 82, 102, false],
      [396, 214, 22, 82, 102, false],
      [222, 278, -12, 112, 84, true],
      [338, 276, 12, 88, 106, false],
    ],
    8: [
      [162, 212, -23, 78, 98, false],
      [220, 164, -10, 78, 98, false],
      [282, 152, 0, 80, 100, false],
      [342, 166, 11, 78, 98, false],
      [398, 212, 23, 78, 98, false],
      [196, 286, -15, 104, 78, true],
      [282, 266, -2, 106, 80, true],
      [364, 282, 15, 82, 100, false],
    ],
    9: [
      [162, 204, -24, 74, 94, false],
      [216, 146, -11, 74, 94, false],
      [282, 158, 2, 74, 96, false],
      [362, 204, 16, 76, 98, false],
      [172, 278, -26, 86, 68, true],
      [272, 250, -3, 114, 84, true],
      [342, 288, 17, 78, 98, false],
      [224, 308, -16, 118, 82, true],
      [322, 142, 12, 70, 88, false],
    ],
  };

  if (arrangement === 'signature-fan' && signaturePresets[n]) {
    return signaturePresets[n].map(
      ([cx, cy, rotate, width, height, isLandscape], idx) => ({
        x: Math.round(cx - width / 2),
        y: Math.round(cy - height / 2),
        width,
        height,
        rotate,
        stemEndX: 280 + (cx - 280) * 0.16,
        stemEndY: 416,
        zOrder: idx,
        isLandscape,
      })
    );
  }

  // Parametric generators for Balanced Arch, Cascading Tiers, Tight Cluster, and 10–18 photos
  const slots: PhotoSlotGeometry[] = [];
  const baseW = n <= 5 ? 96 : n <= 9 ? 82 : n <= 12 ? 72 : 64;
  const baseH = Math.round(baseW * 1.24);

  if (arrangement === 'classic-arch') {
    const outerCount = Math.ceil(n * 0.58);
    const innerCount = n - outerCount;
    const rows = [
      { count: outerCount, radiusX: Math.min(144, 60 + outerCount * 16), baseY: 162, archY: 78, maxAngle: 26 },
      { count: innerCount, radiusX: Math.min(92, innerCount * 22), baseY: 256, archY: 28, maxAngle: 14 },
    ];
    let idx = 0;
    for (const row of rows) {
      for (let i = 0; i < row.count; i++) {
        const t = row.count === 1 ? 0 : (i / (row.count - 1)) * 2 - 1;
        const cx = 280 + t * row.radiusX;
        const cy = row.baseY + t * t * row.archY;
        const rotate = Math.round(t * row.maxAngle);
        slots.push({
          x: Math.round(cx - baseW / 2),
          y: Math.round(cy - baseH / 2),
          width: baseW,
          height: baseH,
          rotate,
          stemEndX: 280 + (cx - 280) * 0.15,
          stemEndY: 418,
          zOrder: idx++,
          isLandscape: false,
        });
      }
    }
    return slots;
  }

  if (arrangement === 'tight-cluster') {
    const backCount = Math.ceil(n * 0.35);
    const midCount = Math.ceil((n - backCount) * 0.55);
    const frontCount = n - backCount - midCount;
    const rows = [
      { count: backCount, radiusX: 98, baseY: 168, archY: 24, maxAngle: 16 },
      { count: midCount, radiusX: 88, baseY: 224, archY: 18, maxAngle: 12 },
      { count: frontCount, radiusX: 68, baseY: 280, archY: 10, maxAngle: 10 },
    ];
    let idx = 0;
    for (const row of rows) {
      for (let i = 0; i < row.count; i++) {
        const t = row.count === 1 ? 0 : (i / (row.count - 1)) * 2 - 1;
        const cx = 280 + t * row.radiusX;
        const cy = row.baseY + t * t * row.archY;
        const rotate = Math.round(t * row.maxAngle);
        const w = Math.round(baseW * 1.06);
        const h = Math.round(baseH * 1.04);
        slots.push({
          x: Math.round(cx - w / 2),
          y: Math.round(cy - h / 2),
          width: w,
          height: h,
          rotate,
          stemEndX: 280 + (cx - 280) * 0.14,
          stemEndY: 416,
          zOrder: idx++,
          isLandscape: false,
        });
      }
    }
    return slots;
  }

  // Default cascading tiers (also handles 10–18 signature fan)
  const backCount = Math.ceil(n * 0.36);
  const midCount = Math.ceil((n - backCount) * 0.54);
  const frontCount = n - backCount - midCount;

  const rows = [
    { count: backCount, radiusX: 138, baseY: 142, archY: 48, maxAngle: 25 },
    { count: midCount, radiusX: 120, baseY: 214, archY: 36, maxAngle: 20 },
    { count: frontCount, radiusX: 94, baseY: 284, archY: 20, maxAngle: 15 },
  ];

  let idx = 0;
  for (const row of rows) {
    for (let i = 0; i < row.count; i++) {
      const t = row.count === 1 ? 0 : (i / (row.count - 1)) * 2 - 1;
      const cx = 280 + t * row.radiusX;
      const cy = row.baseY + t * t * row.archY;
      const rotate = Math.round(t * row.maxAngle);
      slots.push({
        x: Math.round(cx - baseW / 2),
        y: Math.round(cy - baseH / 2),
        width: baseW,
        height: baseH,
        rotate,
        stemEndX: 280 + (cx - 280) * 0.16,
        stemEndY: 416,
        zOrder: idx++,
        isLandscape: false,
      });
    }
  }
  return slots;
}

/**
 * High-visibility default placement anchors for newly added real sticker cutouts.
 * Carefully spread along the outer Korean wrap wings, top crown, and upper shoulders
 * so stickers NEVER hide faces or disappear behind gypsophila!
 */
export const DEFAULT_STICKER_SLOTS: Array<{
  x: number;
  y: number;
  rotate: number;
  scale: number;
}> = [
  { x: 118, y: 156, rotate: -14, scale: 1.08 },
  { x: 440, y: 158, rotate: 14, scale: 1.04 },
  { x: 208, y: 102, rotate: -8, scale: 0.98 },
  { x: 354, y: 104, rotate: 8, scale: 0.98 },
  { x: 96, y: 248, rotate: -18, scale: 0.96 },
  { x: 462, y: 248, rotate: 16, scale: 0.96 },
  { x: 150, y: 334, rotate: -12, scale: 0.94 },
  { x: 412, y: 334, rotate: 12, scale: 0.94 },
  { x: 280, y: 92, rotate: 0, scale: 1.0 },
  { x: 142, y: 212, rotate: -10, scale: 0.92 },
  { x: 418, y: 212, rotate: 10, scale: 0.92 },
  { x: 192, y: 354, rotate: -8, scale: 0.9 },
  { x: 368, y: 354, rotate: 8, scale: 0.9 },
  { x: 280, y: 348, rotate: -4, scale: 0.92 },
  { x: 112, y: 300, rotate: -20, scale: 0.88 },
  { x: 448, y: 300, rotate: 20, scale: 0.88 },
];

export function getNextStickerSlot(existingCount: number): {
  x: number;
  y: number;
  rotate: number;
  scale: number;
} {
  const base = DEFAULT_STICKER_SLOTS[existingCount % DEFAULT_STICKER_SLOTS.length];
  if (existingCount < DEFAULT_STICKER_SLOTS.length) return { ...base };
  // Slight organic nudge so stacked additions remain visibly clickable
  const ring = Math.floor(existingCount / DEFAULT_STICKER_SLOTS.length);
  return {
    x: Math.min(480, Math.max(80, base.x + (ring % 2 === 0 ? 14 : -14))),
    y: Math.min(390, Math.max(86, base.y + (ring % 2 === 0 ? -10 : 12))),
    rotate: base.rotate,
    scale: base.scale,
  };
}
