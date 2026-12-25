import React, { useId, useRef, useState } from 'react';
import {
  DEFAULT_STUDIO_CONFIG,
  GYPSOPHILA_COLORS,
  RIBBON_COLORS,
  STICKER_SHEET_THEMES,
  getAllStickers,
  getAllWrappings,
} from '../data/studioCatalog';
import type {
  BouquetDesignState,
  BouquetPhoto,
  GypsophilaColorId,
  GypsophilaCoverageId,
  HandleBowSizeId,
  PlacedSticker,
  RibbonColorOption,
  StudioConfig,
  WrappingPaperOption,
} from '../types/bouquet';
import { getPhotoSlotLayout } from '../utils/bouquetLayout';

interface BouquetPreviewProps {
  design: BouquetDesignState;
  config?: StudioConfig;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  selectedPhotoId?: string | null;
  selectedStickerId?: string | null;
  onSelectPhoto?: (photo: BouquetPhoto) => void;
  onSelectSticker?: (stickerId: string | null) => void;
  onMoveSticker?: (stickerId: string, x: number, y: number) => void;
  onEmptySlotClick?: () => void;
  showEmptySlots?: boolean;
  interactive?: boolean;
  zoom?: number;
  className?: string;
}

/** Lush multi-petal botanical baby's breath blossom — noticeably larger & recognizable */
function BotanicalFloret({
  cx,
  cy,
  r,
  petal,
  petalTint,
  center,
}: {
  cx: number;
  cy: number;
  r: number;
  petal: string;
  petalTint: string;
  center: string;
}) {
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <circle cx="0" cy={r * 0.22} r={r * 0.44} fill="#5C7A58" opacity="0.52" />
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse
          key={deg}
          cx="0"
          cy={-r * 0.62}
          rx={r * 0.48}
          ry={r * 0.68}
          fill={deg % 144 === 0 ? petal : petalTint}
          stroke="rgba(15, 23, 42, 0.08)"
          strokeWidth="0.4"
          transform={`rotate(${deg})`}
        />
      ))}
      <circle cx="0" cy="0" r={r * 0.32} fill={center} />
    </g>
  );
}

interface BranchData {
  path: string;
  florets: Array<[number, number, number]>;
  leaves?: Array<[number, number, number]>;
}

/**
 * Larger, fuller, multi-colour botanical Gypsophila supporting 1, 2, or 3
 * selected colours simultaneously plus Small vs Fuller coverage.
 */
function GypsophilaArrangement({
  colors,
  coverage,
  hasStickers,
  layer,
}: {
  colors: GypsophilaColorId[];
  coverage: GypsophilaCoverageId;
  hasStickers: boolean;
  layer: 'front' | 'back-accents';
}) {
  if (colors.length === 0) return null;

  const palettes = colors.map(
    (cid) => GYPSOPHILA_COLORS.find((c) => c.id === cid) ?? GYPSOPHILA_COLORS[0]
  );
  const pickPalette = (idx: number) => palettes[idx % palettes.length];
  const stemColor = '#4F6E4A';
  const isFuller = coverage === 'fuller';

  if (layer === 'back-accents') {
    // Only shown in Case B (Gypsophila only) so flowers never hide stickers
    if (hasStickers) return null;

    const backBranches: BranchData[] = [
      // Left upper-side airy branching spray
      {
        path: 'M244 374 Q180 282 126 218 M172 276 Q134 268 104 278 M158 250 Q158 206 146 178',
        leaves: [
          [192, 304, -38],
          [148, 276, -14],
          [156, 224, -74],
        ],
        florets: [
          [126, 218, 6.2],
          [140, 200, 5.4],
          [146, 178, 5.6],
          [108, 238, 5.2],
          [104, 278, 5.8],
          [126, 268, 5.2],
          [166, 240, 5.5],
          [176, 276, 5.0],
          ...(isFuller
            ? ([
                [96, 212, 5.0],
                [114, 192, 5.2],
                [134, 248, 5.4],
                [148, 294, 5.0],
              ] as Array<[number, number, number]>)
            : []),
        ],
      },
      // Right upper-side airy branching spray
      {
        path: 'M316 374 Q380 282 434 218 M388 276 Q426 268 456 278 M402 250 Q402 206 414 178',
        leaves: [
          [368, 304, 38],
          [412, 276, 14],
          [404, 224, 74],
        ],
        florets: [
          [434, 218, 6.2],
          [420, 200, 5.4],
          [414, 178, 5.6],
          [452, 238, 5.2],
          [456, 278, 5.8],
          [434, 268, 5.2],
          [394, 240, 5.5],
          [384, 276, 5.0],
          ...(isFuller
            ? ([
                [464, 212, 5.0],
                [446, 192, 5.2],
                [426, 248, 5.4],
                [412, 294, 5.0],
              ] as Array<[number, number, number]>)
            : []),
        ],
      },
      // Middle-between-photos delicate crown sprays
      {
        path: 'M274 344 Q248 220 238 118 M248 172 Q220 148 206 130',
        florets: [
          [238, 118, 5.4],
          [254, 134, 4.9],
          [206, 130, 5.1],
          [226, 154, 4.8],
          ...(isFuller
            ? ([
                [264, 112, 4.8],
                [222, 176, 4.9],
              ] as Array<[number, number, number]>)
            : []),
        ],
      },
      {
        path: 'M286 344 Q312 220 322 118 M312 172 Q340 148 354 130',
        florets: [
          [322, 118, 5.4],
          [306, 134, 4.9],
          [354, 130, 5.1],
          [334, 154, 4.8],
          ...(isFuller
            ? ([
                [296, 112, 4.8],
                [338, 176, 4.9],
              ] as Array<[number, number, number]>)
            : []),
        ],
      },
    ];

    let flIdx = 0;
    return (
      <g className="gypsophila-back-accents">
        {backBranches.map((br, bi) => (
          <g key={`gb-${bi}`}>
            <path
              d={br.path}
              fill="none"
              stroke={stemColor}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            {br.leaves?.map(([lx, ly, rot], li) => (
              <ellipse
                key={`gl-${li}`}
                cx={lx}
                cy={ly}
                rx="7"
                ry="2.8"
                fill="#65885E"
                opacity="0.88"
                transform={`rotate(${rot} ${lx} ${ly})`}
              />
            ))}
            {br.florets.map(([fx, fy, fr], fi) => {
              const p = pickPalette(flIdx++);
              return (
                <BotanicalFloret
                  key={`gf-${fi}`}
                  cx={fx}
                  cy={fy}
                  r={fr}
                  petal={p.petal}
                  petalTint={p.petalTint}
                  center={p.center}
                />
              );
            })}
          </g>
        ))}
      </g>
    );
  }

  // Front lower botanical bed (visibly lush, larger florets & branching stems!)
  const frontBranches: BranchData[] = [
    // Far-left low branching cluster
    {
      path: 'M266 416 Q226 392 182 370 M216 388 Q196 374 180 358 M232 394 Q208 400 188 398',
      leaves: [
        [222, 396, -24],
        [198, 382, -38],
        [188, 366, -48],
      ],
      florets: [
        [182, 370, 5.8],
        [180, 358, 5.2],
        [202, 368, 5.5],
        [188, 398, 5.1],
        [216, 382, 6.0],
        ...(isFuller
          ? ([
              [166, 362, 5.4],
              [162, 384, 5.0],
              [194, 344, 5.0],
            ] as Array<[number, number, number]>)
          : []),
      ],
    },
    // Center-left cluster
    {
      path: 'M274 416 Q250 380 232 346 M258 380 Q238 364 224 358 M256 368 Q260 350 266 338',
      leaves: [
        [246, 390, -18],
        [254, 370, -45],
      ],
      florets: [
        [232, 346, 6.1],
        [224, 358, 5.5],
        [250, 360, 6.4],
        [266, 338, 5.6],
        [244, 376, 6.2],
        [260, 380, 5.9],
        [228, 384, 5.3],
        ...(isFuller
          ? ([
              [216, 340, 5.1],
              [246, 328, 5.2],
            ] as Array<[number, number, number]>)
          : []),
      ],
    },
    // Center lush crown cluster
    {
      path: 'M280 416 Q278 372 280 330 M278 372 Q264 358 256 348 M282 368 Q296 354 306 344',
      leaves: [
        [272, 390, -8],
        [288, 388, 12],
      ],
      florets: [
        [280, 330, 6.4],
        [268, 346, 5.8],
        [294, 344, 6.0],
        [280, 358, 6.6],
        [266, 368, 5.8],
        [296, 366, 5.9],
        [280, 380, 6.4],
        [270, 392, 5.4],
        [292, 390, 5.5],
        ...(isFuller
          ? ([
              [280, 314, 5.5],
              [262, 324, 5.2],
              [300, 324, 5.2],
            ] as Array<[number, number, number]>)
          : []),
      ],
    },
    // Center-right cluster
    {
      path: 'M286 416 Q310 380 328 346 M302 380 Q322 364 336 358 M304 368 Q300 350 294 338',
      leaves: [
        [314, 390, 18],
        [306, 370, 45],
      ],
      florets: [
        [328, 346, 6.1],
        [336, 358, 5.5],
        [310, 360, 6.4],
        [316, 376, 6.2],
        [300, 380, 5.9],
        [332, 384, 5.3],
        ...(isFuller
          ? ([
              [344, 340, 5.1],
              [314, 328, 5.2],
            ] as Array<[number, number, number]>)
          : []),
      ],
    },
    // Far-right low branching cluster
    {
      path: 'M294 416 Q334 392 378 370 M344 388 Q364 374 380 358 M328 394 Q352 400 372 398',
      leaves: [
        [338, 396, 24],
        [362, 382, 38],
        [372, 366, 48],
      ],
      florets: [
        [378, 370, 5.8],
        [380, 358, 5.2],
        [358, 368, 5.5],
        [372, 398, 5.1],
        [344, 382, 6.0],
        ...(isFuller
          ? ([
              [394, 362, 5.4],
              [398, 384, 5.0],
              [366, 344, 5.0],
            ] as Array<[number, number, number]>)
          : []),
      ],
    },
  ];

  let idx = 0;
  return (
    <g
      className="gypsophila-front-bed"
      transform={hasStickers ? 'translate(0, 12) scale(1, 0.94)' : undefined}
    >
      {frontBranches.map((br, bi) => (
        <g key={`fb-${bi}`}>
          <path
            d={br.path}
            fill="none"
            stroke={stemColor}
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {br.leaves?.map(([lx, ly, rot], li) => (
            <ellipse
              key={`flf-${li}`}
              cx={lx}
              cy={ly}
              rx="7.5"
              ry="3"
              fill="#65885E"
              opacity="0.9"
              transform={`rotate(${rot} ${lx} ${ly})`}
            />
          ))}
          {br.florets.map(([fx, fy, fr], fi) => {
            const p = pickPalette(idx++);
            return (
              <BotanicalFloret
                key={`ff-${fi}`}
                cx={fx}
                cy={fy}
                r={fr}
                petal={p.petal}
                petalTint={p.petalTint}
                center={p.center}
              />
            );
          })}
        </g>
      ))}
    </g>
  );
}

/** Decorative Top Bow tied cleanly at the bouquet collar/waist (y=424) */
function DecorativeTopBow({
  ribbon,
  style,
  bowCount,
}: {
  ribbon: RibbonColorOption;
  style: 'classic' | 'double' | 'trailing';
  bowCount: number;
}) {
  const isTrailing = style === 'trailing';
  const isDouble = style === 'double';

  return (
    <g className="decorative-top-bow">
      {/* Waist ribbon band */}
      <path
        d="M234 416 Q280 430 326 416 L329 438 Q280 452 231 438 Z"
        fill={ribbon.color}
        stroke={ribbon.shadow}
        strokeWidth="0.9"
      />
      <path
        d="M236 422 Q280 436 324 422"
        fill="none"
        stroke={ribbon.highlight}
        strokeWidth="2.4"
        opacity="0.58"
      />

      {/* Flowing tails */}
      {isTrailing ? (
        <g>
          <path
            d="M268 438 C248 480 232 522 226 592 L240 578 L248 594 C256 534 266 488 278 444 Z"
            fill={ribbon.color}
            stroke={ribbon.shadow}
            strokeWidth="0.8"
          />
          <path
            d="M292 438 C312 480 328 522 334 592 L320 578 L312 594 C304 534 294 488 282 444 Z"
            fill={ribbon.color}
            stroke={ribbon.shadow}
            strokeWidth="0.8"
          />
        </g>
      ) : (
        <g>
          <path
            d="M268 438 C252 466 238 494 232 526 L246 514 L252 528 C260 500 268 474 278 444 Z"
            fill={ribbon.color}
            stroke={ribbon.shadow}
            strokeWidth="0.8"
          />
          <path
            d="M292 438 C308 466 322 494 328 526 L314 514 L308 528 C300 500 292 474 282 444 Z"
            fill={ribbon.color}
            stroke={ribbon.shadow}
            strokeWidth="0.8"
          />
        </g>
      )}

      {isDouble && (
        <g>
          <path
            d="M278 430 C232 392 186 408 194 438 C201 466 244 462 278 438 Z"
            fill={ribbon.shadow}
            opacity="0.92"
          />
          <path
            d="M282 430 C328 392 374 408 366 438 C359 466 316 462 282 438 Z"
            fill={ribbon.shadow}
            opacity="0.92"
          />
        </g>
      )}

      {/* Main satin loops */}
      <path
        d="M278 429 C240 398 202 414 209 440 C215 462 248 456 278 438 Z"
        fill={ribbon.color}
        stroke={ribbon.shadow}
        strokeWidth="0.9"
      />
      <path
        d="M282 429 C320 398 358 414 351 440 C345 462 312 456 282 438 Z"
        fill={ribbon.color}
        stroke={ribbon.shadow}
        strokeWidth="0.9"
      />
      <path
        d="M270 432 C244 416 222 424 224 437 C226 446 248 446 270 436 Z"
        fill={ribbon.shadow}
        opacity="0.32"
      />
      <path
        d="M290 432 C316 416 338 424 336 437 C334 446 312 446 290 436 Z"
        fill={ribbon.shadow}
        opacity="0.32"
      />
      <path
        d="M266 422 C244 408 220 415 218 428"
        fill="none"
        stroke={ribbon.highlight}
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.6"
      />
      <path
        d="M294 422 C316 408 340 415 342 428"
        fill="none"
        stroke={ribbon.highlight}
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.6"
      />
      <rect
        x="268"
        y="420"
        width="24"
        height="23"
        rx="8"
        fill={ribbon.color}
        stroke={ribbon.shadow}
        strokeWidth="0.9"
      />
      <path
        d="M272 426 Q280 423 288 426"
        fill="none"
        stroke={ribbon.highlight}
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.68"
      />

      {bowCount >= 2 && (
        <g transform="translate(184, 376) rotate(-18) scale(0.42)">
          <path d="M-2 0 C-30 -24 -58 -12 -52 10 C-48 26 -20 22 -2 6 Z" fill={ribbon.color} stroke={ribbon.shadow} strokeWidth="1.8" />
          <path d="M2 0 C30 -24 58 -12 52 10 C48 26 20 22 2 6 Z" fill={ribbon.color} stroke={ribbon.shadow} strokeWidth="1.8" />
          <path d="M-4 6 L-18 46 L-6 40 L0 12 L6 40 L18 46 L4 6 Z" fill={ribbon.color} stroke={ribbon.shadow} strokeWidth="1.5" />
          <circle cx="0" cy="3" r="9" fill={ribbon.color} stroke={ribbon.shadow} strokeWidth="1.8" />
        </g>
      )}
      {bowCount >= 3 && (
        <g transform="translate(376, 376) rotate(18) scale(0.42)">
          <path d="M-2 0 C-30 -24 -58 -12 -52 10 C-48 26 -20 22 -2 6 Z" fill={ribbon.color} stroke={ribbon.shadow} strokeWidth="1.8" />
          <path d="M2 0 C30 -24 58 -12 52 10 C48 26 20 22 2 6 Z" fill={ribbon.color} stroke={ribbon.shadow} strokeWidth="1.8" />
          <path d="M-4 6 L-18 46 L-6 40 L0 12 L6 40 L18 46 L4 6 Z" fill={ribbon.color} stroke={ribbon.shadow} strokeWidth="1.5" />
          <circle cx="0" cy="3" r="9" fill={ribbon.color} stroke={ribbon.shadow} strokeWidth="1.8" />
        </g>
      )}
    </g>
  );
}

/** Handle Satin Bow tied visibly around the lower bouquet handle/stem area */
function HandleSatinBow({
  ribbon,
  size,
}: {
  ribbon: RibbonColorOption;
  size: HandleBowSizeId;
}) {
  const scale = size === 'large' ? 1.12 : 0.78;
  return (
    <g
      className="handle-satin-bow"
      filter="drop-shadow(0 3px 5px rgba(15,23,42,0.22))"
    >
      {/* Satin band wrapping around the cylindrical bouquet handle */}
      <path
        d="M234 560 Q280 572 326 560 L327 578 Q280 590 233 578 Z"
        fill={ribbon.color}
        stroke={ribbon.shadow}
        strokeWidth="0.9"
      />
      <path
        d="M236 565 Q280 577 324 565"
        fill="none"
        stroke={ribbon.highlight}
        strokeWidth="2.4"
        opacity="0.58"
      />

      <g transform={`translate(280, 574) scale(${scale})`}>
        {/* Flowing satin tails down the lower handle */}
        <path
          d="M-8 6 C-22 28 -30 50 -34 78 L-21 68 L-14 80 C-10 54 -5 30 -2 10 Z"
          fill={ribbon.color}
          stroke={ribbon.shadow}
          strokeWidth="0.9"
        />
        <path
          d="M8 6 C22 28 30 50 34 78 L21 68 L14 80 C10 54 5 30 2 10 Z"
          fill={ribbon.color}
          stroke={ribbon.shadow}
          strokeWidth="0.9"
        />
        <path d="M-9 14 C-18 32 -24 50 -26 68" fill="none" stroke={ribbon.highlight} strokeWidth="1.8" opacity="0.55" />
        <path d="M9 14 C18 32 24 50 26 68" fill="none" stroke={ribbon.highlight} strokeWidth="1.8" opacity="0.55" />

        {/* Satin bow loops with crisp folds */}
        <path
          d="M-2 -2 C-34 -26 -64 -10 -56 12 C-50 30 -22 24 -2 6 Z"
          fill={ribbon.color}
          stroke={ribbon.shadow}
          strokeWidth="1.1"
        />
        <path
          d="M2 -2 C34 -26 64 -10 56 12 C50 30 22 24 2 6 Z"
          fill={ribbon.color}
          stroke={ribbon.shadow}
          strokeWidth="1.1"
        />
        {/* Inner deep crease */}
        <path
          d="M-8 1 C-30 -10 -46 -1 -44 10 C-42 18 -24 18 -8 6 Z"
          fill={ribbon.shadow}
          opacity="0.34"
        />
        <path
          d="M8 1 C30 -10 46 -1 44 10 C42 18 24 18 8 6 Z"
          fill={ribbon.shadow}
          opacity="0.34"
        />
        {/* Glossy silk highlights */}
        <path
          d="M-12 -8 C-30 -18 -48 -10 -48 2"
          fill="none"
          stroke={ribbon.highlight}
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.65"
        />
        <path
          d="M12 -8 C30 -18 48 -10 48 2"
          fill="none"
          stroke={ribbon.highlight}
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.65"
        />
        {/* Sculpted center knot */}
        <rect
          x="-11"
          y="-10"
          width="22"
          height="21"
          rx="7"
          fill={ribbon.color}
          stroke={ribbon.shadow}
          strokeWidth="1.1"
        />
        <path
          d="M-7 -4 Q0 -7 7 -4"
          fill="none"
          stroke={ribbon.highlight}
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.68"
        />
      </g>
    </g>
  );
}

function TuckedMessageCards({
  message,
  from,
}: {
  message: string;
  from: string;
}) {
  const trimmed = message.trim();
  if (!trimmed) return null;

  const words = trimmed.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= 15) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word.slice(0, 17);
      if (lines.length === 3) break;
    }
  }
  if (current && lines.length < 4) lines.push(current);

  return (
    <g>
      <g
        transform="translate(132, 318) rotate(-32)"
        filter="drop-shadow(0 4px 8px rgba(15,23,42,0.18))"
      >
        <rect x="-32" y="-44" width="64" height="88" rx="4" fill="#FB923C" />
        <rect x="-26" y="-36" width="52" height="72" rx="2" fill="none" stroke="#FED7AA" strokeWidth="0.8" opacity="0.85" />
        {lines.map((line, i) => (
          <text
            key={i}
            x="0"
            y={-18 + i * 13}
            textAnchor="middle"
            fill="#0F172A"
            fontSize="8.8"
            fontFamily="'Plus Jakarta Sans', sans-serif"
            fontWeight="700"
          >
            {line}
          </text>
        ))}
        {from.trim() && (
          <text
            x="0"
            y={30}
            textAnchor="middle"
            fill="#1E293B"
            fontSize="7.4"
            fontFamily="'Plus Jakarta Sans', sans-serif"
            fontWeight="600"
          >
            — {from.trim().slice(0, 14)}
          </text>
        )}
      </g>

      <g
        transform="translate(428, 322) rotate(28)"
        filter="drop-shadow(0 4px 8px rgba(15,23,42,0.18))"
      >
        <rect x="-26" y="-36" width="52" height="72" rx="4" fill="#FDE047" />
        <circle cx="0" cy="-20" r="3" fill="#4C1D95" opacity="0.9" />
        <text
          x="0"
          y="-4"
          textAnchor="middle"
          fill="#0F172A"
          fontSize="7.8"
          fontFamily="'Fraunces', Georgia, serif"
          fontWeight="700"
        >
          Forever
        </text>
        <text
          x="0"
          y="7"
          textAnchor="middle"
          fill="#0F172A"
          fontSize="7.8"
          fontFamily="'Fraunces', Georgia, serif"
          fontWeight="700"
        >
          in Bloom
        </text>
        <line x1="-14" y1="18" x2="14" y2="18" stroke="#0F172A" strokeWidth="0.9" opacity="0.45" />
        <text
          x="0"
          y="27"
          textAnchor="middle"
          fill="#0F172A"
          fontSize="6.4"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontWeight="600"
        >
          made for you
        </text>
      </g>
    </g>
  );
}

function getPaperPatternFill(
  wrap: WrappingPaperOption | undefined,
  uid: string
): string {
  if (!wrap) return '#F5F0E6';
  if (wrap.pattern === 'solid' || wrap.pattern === 'gold-border') {
    return `url(#${uid}-paper-grad)`;
  }
  return `url(#${uid}-pattern-${wrap.pattern})`;
}

export function BouquetPreview({
  design,
  config,
  svgRef,
  selectedPhotoId,
  selectedStickerId,
  onSelectPhoto,
  onSelectSticker,
  onMoveSticker,
  onEmptySlotClick,
  showEmptySlots,
  interactive = true,
  zoom = 1,
  className = '',
}: BouquetPreviewProps) {
  const uid = useId().replace(/:/g, '');
  const internalSvgRef = useRef<SVGSVGElement | null>(null);
  const [draggingStickerId, setDraggingStickerId] = useState<string | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  const setSvgRefs = (el: SVGSVGElement | null) => {
    internalSvgRef.current = el;
    if (svgRef) {
      (svgRef as React.MutableRefObject<SVGSVGElement | null>).current = el;
    }
  };

  const resolvedConfig = config ?? DEFAULT_STUDIO_CONFIG;
  const allWraps = getAllWrappings(resolvedConfig);
  const allStickers = getAllStickers(resolvedConfig);

  const activeWrap = allWraps.find((w) => w.id === design.wrappingPaperId);
  const activeTopRibbon = RIBBON_COLORS.find((r) => r.id === design.ribbonColorId);
  const activeHandleRibbon = RIBBON_COLORS.find(
    (r) => r.id === design.handleBowColorId
  );
  const sheetTheme =
    STICKER_SHEET_THEMES.find((t) => t.id === design.stickerSheetThemeId) ??
    STICKER_SHEET_THEMES[0];

  const shouldShowEmptySlots = showEmptySlots ?? interactive;
  const totalSlots = shouldShowEmptySlots
    ? Math.max(
        design.photos.length,
        Math.min(18, Math.max(1, design.targetPhotoSlots || 9))
      )
    : design.photos.length;
  const slots = getPhotoSlotLayout(totalSlots, design.photoArrangement);

  const sheetVisualStickers: Array<PlacedSticker & { src: string; name: string }> =
    design.stickerSheetCount > 0
      ? sheetTheme.stickerIds
          .slice(0, Math.min(8, 4 + design.stickerSheetCount * 2))
          .map((sid, i) => {
            const item = allStickers.find((st) => st.id === sid);
            const fallbackPositions: Array<[number, number, number, number]> = [
              [104, 174, -14, 0.88],
              [456, 174, 14, 0.88],
              [186, 108, -8, 0.82],
              [374, 108, 8, 0.82],
              [96, 268, -18, 0.8],
              [464, 268, 18, 0.8],
              [162, 344, -10, 0.8],
              [398, 344, 10, 0.8],
            ];
            const [x, y, rotate, scale] =
              fallbackPositions[i % fallbackPositions.length];
            return {
              id: `sheet-vis-${sheetTheme.id}-${i}`,
              stickerId: sid,
              x,
              y,
              rotate,
              scale,
              placement: 'wrapping-paper' as const,
              pricingKind: 'individual' as const,
              fromSheet: true,
              src: item?.src ?? '',
              name: item?.name ?? 'Sheet Sticker',
            };
          })
          .filter((s) => Boolean(s.src))
      : [];

  const userPlacedStickers: Array<PlacedSticker & { src: string; name: string }> =
    design.placedStickers
      .map((ps) => {
        const item = allStickers.find((st) => st.id === ps.stickerId);
        return {
          ...ps,
          src: item?.src ?? '',
          name: item?.name ?? 'Sticker',
        };
      })
      .filter((s) => Boolean(s.src));

  const hasAnyStickers =
    userPlacedStickers.length > 0 || sheetVisualStickers.length > 0;
  const hasGypsophila = design.gypsophilaColors.length > 0;

  const isGoldTrim =
    activeWrap?.pattern === 'gold-border' ||
    activeWrap?.pattern === 'gold-detail' ||
    activeWrap?.pattern === 'luxury-minimal';
  const paperPrimary = activeWrap?.primaryColor ?? '#F5F0E6';
  const paperInner = activeWrap?.innerColor ?? '#FFFDF9';
  const paperAccent = activeWrap?.accentColor ?? '#E2DACB';
  const paperEdge = activeWrap?.edgeColor ?? '#C7BCA8';
  const trimStroke = isGoldTrim ? `url(#${uid}-gold-trim)` : paperEdge;
  const trimWidth =
    activeWrap?.pattern === 'gold-border' || activeWrap?.pattern === 'gold-detail'
      ? 4.6
      : activeWrap?.pattern === 'luxury-minimal'
      ? 2.2
      : activeWrap
      ? 1.5
      : 1.4;
  const paperFill = getPaperPatternFill(activeWrap, uid);

  const material = design.wrappingMaterial;
  const sheetOpacity = material === 'korean-plastic' ? 0.91 : 1;
  const textureOverlayId =
    material === 'standard-paper'
      ? `${uid}-tex-paper`
      : material === 'soft-fabric'
      ? `${uid}-tex-cotton`
      : `${uid}-tex-korean-sheen`;

  const pointerToSvg = (e: React.PointerEvent) => {
    const svg = internalSvgRef.current;
    if (!svg) return { x: 280, y: 200 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 560,
      y: ((e.clientY - rect.top) / rect.height) * 700,
    };
  };

  const handleStickerPointerDown = (
    e: React.PointerEvent<SVGGElement>,
    st: PlacedSticker
  ) => {
    if (!interactive || !onMoveSticker || st.fromSheet) return;
    e.stopPropagation();
    const pt = pointerToSvg(e);
    dragOffsetRef.current = { dx: pt.x - st.x, dy: pt.y - st.y };
    setDraggingStickerId(st.id);
    onSelectSticker?.(st.id);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingStickerId || !onMoveSticker) return;
    const pt = pointerToSvg(e);
    const nx = Math.max(46, Math.min(514, Math.round(pt.x - dragOffsetRef.current.dx)));
    const ny = Math.max(48, Math.min(560, Math.round(pt.y - dragOffsetRef.current.dy)));
    onMoveSticker(draggingStickerId, nx, ny);
  };

  const handleSvgPointerUp = () => {
    if (draggingStickerId) setDraggingStickerId(null);
  };

  const BASE_STICKER_SIZE = 74;

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl select-none ${className}`}>
      <div
        className="w-full transition-transform duration-200 origin-center"
        style={{ transform: `scale(${zoom})` }}
      >
        <svg
          ref={setSvgRefs}
          viewBox="0 0 560 700"
          xmlns="http://www.w3.org/2000/svg"
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onPointerCancel={handleSvgPointerUp}
          onClick={() => {
            if (interactive) onSelectSticker?.(null);
          }}
          className="w-full h-auto block mx-auto max-h-[620px] touch-none"
          role="img"
          aria-label={`Live preview of your custom Forever in Bloom photo bouquet with ${design.photos.length} photographs`}
        >
          <defs>
            <linearGradient id={`${uid}-gold-trim`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EBD095" />
              <stop offset="48%" stopColor="#BA944A" />
              <stop offset="100%" stopColor="#E5C886" />
            </linearGradient>

            <linearGradient id={`${uid}-paper-grad`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={paperInner} />
              <stop offset="52%" stopColor={paperPrimary} />
              <stop offset="100%" stopColor={paperAccent} />
            </linearGradient>

            <linearGradient id={`${uid}-skirt-grad`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={paperAccent} />
              <stop offset="32%" stopColor={paperInner} />
              <stop offset="68%" stopColor={paperPrimary} />
              <stop offset="100%" stopColor={paperAccent} />
            </linearGradient>

            {/* Standard Paper matte craft speckle */}
            <pattern id={`${uid}-tex-paper`} width="18" height="18" patternUnits="userSpaceOnUse">
              <rect width="18" height="18" fill="transparent" />
              <circle cx="3" cy="5" r="0.85" fill="#1E293B" opacity="0.08" />
              <circle cx="11" cy="2" r="0.7" fill="#FFFFFF" opacity="0.1" />
              <circle cx="14" cy="13" r="0.9" fill="#1E293B" opacity="0.06" />
              <circle cx="6" cy="15" r="0.6" fill="#1E293B" opacity="0.07" />
            </pattern>

            {/* Soft Fabric / Cotton woven crosshatch */}
            <pattern id={`${uid}-tex-cotton`} width="9" height="9" patternUnits="userSpaceOnUse">
              <path d="M0 4.5 L9 4.5 M4.5 0 L4.5 9" stroke="#FFFFFF" strokeWidth="0.85" opacity="0.24" />
              <path d="M0 0 L9 0 M0 0 L0 9" stroke="#0F172A" strokeWidth="0.6" opacity="0.11" />
            </pattern>

            {/* Premium Plastic / Korean glossy sheen */}
            <linearGradient id={`${uid}-tex-korean-sheen`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
              <stop offset="28%" stopColor="#FFFFFF" stopOpacity="0.02" />
              <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.34" />
              <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.22" />
            </linearGradient>

            {/* Automatic glossy photo lamination sheen */}
            <linearGradient id={`${uid}-laminate-sheen`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="36%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.4" />
              <stop offset="56%" stopColor="#FFFFFF" stopOpacity="0.12" />
              <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            <pattern id={`${uid}-pattern-gold-detail`} width="46" height="46" patternUnits="userSpaceOnUse">
              <rect width="46" height="46" fill={paperPrimary} />
              <path d="M0 23 L46 23 M23 0 L23 46" stroke="#D9B972" strokeWidth="0.65" opacity="0.34" />
              <path d="M23 15 L31 23 L23 31 L15 23 Z" fill="none" stroke="#E5C886" strokeWidth="0.9" opacity="0.48" />
              <circle cx="23" cy="23" r="1.4" fill="#EBD095" opacity="0.6" />
            </pattern>

            <pattern id={`${uid}-pattern-elegant-dark-pink`} width="44" height="44" patternUnits="userSpaceOnUse">
              <rect width="44" height="44" fill={paperPrimary} />
              <g opacity="0.42">
                <circle cx="14" cy="14" r="5" fill="#F09BB7" />
                <circle cx="14" cy="14" r="2.2" fill="#8B2A4D" />
                <path d="M28 30 Q34 22 40 30" fill="none" stroke="#E5BF78" strokeWidth="1" />
                <circle cx="34" cy="32" r="2.2" fill="#E5BF78" />
              </g>
            </pattern>

            <pattern id={`${uid}-pattern-floral-purple`} width="50" height="50" patternUnits="userSpaceOnUse">
              <rect width="50" height="50" fill={paperPrimary} />
              <g opacity="0.62">
                <ellipse cx="14" cy="16" rx="5.5" ry="2.2" fill="#7D9681" transform="rotate(-28 14 16)" />
                <circle cx="18" cy="12" r="4.6" fill="#B693D4" />
                <circle cx="18" cy="12" r="1.8" fill="#E6D6F5" />
                <circle cx="36" cy="34" r="4.2" fill="#9E76C2" />
                <circle cx="36" cy="34" r="1.6" fill="#E6D6F5" />
              </g>
            </pattern>

            <pattern id={`${uid}-pattern-floral-cream`} width="48" height="48" patternUnits="userSpaceOnUse">
              <rect width="48" height="48" fill={paperPrimary} />
              <g opacity="0.7">
                <path d="M12 24 Q16 14 20 10" fill="none" stroke="#8FA588" strokeWidth="1.2" />
                <circle cx="20" cy="10" r="3.4" fill="#E2A4B4" />
                <circle cx="20" cy="10" r="1.3" fill="#FFF7EB" />
                <circle cx="36" cy="32" r="3.2" fill="#C9A96E" />
                <circle cx="36" cy="32" r="1.2" fill="#FFF9EE" />
              </g>
            </pattern>

            <pattern id={`${uid}-pattern-floral-blue`} width="44" height="44" patternUnits="userSpaceOnUse">
              <rect width="44" height="44" fill={paperPrimary} />
              <path d="M0 0 L44 44 M44 0 L0 44" stroke="#8FB2CF" strokeWidth="0.6" opacity="0.34" />
              <circle cx="22" cy="22" r="4" fill="#FFFFFF" opacity="0.62" />
              <circle cx="22" cy="22" r="1.5" fill="#7097BA" opacity="0.7" />
            </pattern>

            <pattern id={`${uid}-pattern-luxury-minimal`} width="28" height="28" patternUnits="userSpaceOnUse">
              <rect width="28" height="28" fill={paperPrimary} />
              <line x1="14" y1="0" x2="14" y2="28" stroke="#C5AD82" strokeWidth="0.75" opacity="0.48" />
            </pattern>

            <pattern id={`${uid}-pattern-floral-rose`} width="48" height="48" patternUnits="userSpaceOnUse">
              <rect width="48" height="48" fill={paperPrimary} />
              <g opacity="0.65">
                <circle cx="16" cy="12" r="5" fill="#D9839C" />
                <circle cx="16" cy="12" r="2.2" fill="#F5C7D4" />
                <circle cx="34" cy="34" r="4.6" fill="#D9839C" />
                <circle cx="34" cy="34" r="2" fill="#F5C7D4" />
              </g>
            </pattern>

            <pattern id={`${uid}-pattern-gingham`} width="28" height="28" patternUnits="userSpaceOnUse">
              <rect width="28" height="28" fill="#FFF9FB" />
              <rect width="14" height="28" fill="#F4CAD6" opacity="0.45" />
              <rect width="28" height="14" fill="#F4CAD6" opacity="0.45" />
            </pattern>

            <pattern id={`${uid}-pattern-pearl-dot`} width="26" height="26" patternUnits="userSpaceOnUse">
              <rect width="26" height="26" fill={paperPrimary} />
              <circle cx="7" cy="7" r="2.3" fill="#FFFFFF" opacity="0.88" />
              <circle cx="20" cy="20" r="2.3" fill="#FFFFFF" opacity="0.88" />
            </pattern>

            {activeWrap?.customImageUrl && (
              <pattern
                id={`${uid}-pattern-custom-image`}
                width="160"
                height="160"
                patternUnits="userSpaceOnUse"
              >
                <image
                  href={activeWrap.customImageUrl}
                  width="160"
                  height="160"
                  preserveAspectRatio="xMidYMid slice"
                />
              </pattern>
            )}

            <filter id={`${uid}-soft-shadow`} x="-15%" y="-10%" width="130%" height="130%">
              <feDropShadow dx="0" dy="8" stdDeviation="9" floodColor="#0F172A" floodOpacity="0.18" />
            </filter>

            <filter id={`${uid}-photo-shadow`} x="-22%" y="-18%" width="144%" height="144%">
              <feDropShadow dx="0" dy="4" stdDeviation="4.5" floodColor="#0F172A" floodOpacity="0.24" />
            </filter>

            <filter id={`${uid}-sticker-shadow`} x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="3" stdDeviation="3.4" floodColor="#0F172A" floodOpacity="0.3" />
            </filter>

            {design.photos.map((photo, idx) => {
              const baseSlot = slots[idx];
              if (!baseSlot) return null;
              const wantsLandscape =
                photo.orientation === 'landscape'
                  ? true
                  : photo.orientation === 'portrait'
                  ? false
                  : baseSlot.isLandscape;
              const w = wantsLandscape
                ? Math.max(baseSlot.width, Math.round(baseSlot.height * 1.12))
                : baseSlot.width;
              const h = wantsLandscape
                ? Math.min(baseSlot.height, Math.round(baseSlot.width * 0.86))
                : baseSlot.height;
              const pad = Math.max(3, Math.round(Math.min(w, h) * 0.055));
              const bottomChin = photo.caption ? Math.round(h * 0.14) : pad;
              return (
                <clipPath key={`clip-${photo.id}`} id={`${uid}-photo-clip-${idx}`}>
                  <rect
                    x={pad}
                    y={pad}
                    width={Math.max(10, w - pad * 2)}
                    height={Math.max(10, h - pad - bottomChin)}
                    rx="1.5"
                  />
                </clipPath>
              );
            })}
          </defs>

          {/* Ground shadow */}
          <ellipse cx="280" cy="672" rx="88" ry="14" fill="#0F172A" opacity="0.1" />

          {/* === LAYER 1: TALL FANNED WRAPPING SHEETS WITH MATERIAL TEXTURE === */}
          <g filter={`url(#${uid}-soft-shadow)`} opacity={sheetOpacity}>
            {[
              'M272 418 L92 342 C82 338 80 322 90 314 L118 294 L276 410 Z',
              'M288 418 L468 342 C478 338 480 322 470 314 L442 294 L284 410 Z',
              'M274 416 L60 250 C52 242 54 226 68 218 L112 192 L278 408 Z',
              'M286 416 L500 250 C508 242 506 226 492 218 L448 192 L282 408 Z',
              'M276 414 L46 154 C40 144 48 130 62 122 L92 106 L280 404 Z',
              'M278 412 L134 90 C130 78 140 66 154 64 L188 60 L282 402 Z',
              'M280 410 L212 72 L348 72 Z',
              'M282 412 L426 90 C430 78 420 66 406 64 L372 60 L278 402 Z',
              'M284 414 L512 154 C518 144 510 130 496 122 L466 106 L280 404 Z',
            ].map((d, i) => (
              <g key={`sheet-${i}`}>
                <path
                  d={d}
                  fill={paperFill}
                  stroke={trimStroke}
                  strokeWidth={trimWidth}
                  strokeDasharray={activeWrap ? undefined : '5 4'}
                  strokeLinejoin="round"
                />
                {activeWrap && (
                  <path d={d} fill={`url(#${textureOverlayId})`} pointerEvents="none" />
                )}
              </g>
            ))}
            <path
              d="M280 412 L104 218 Q182 114 280 108 Q378 114 456 218 Z"
              fill={paperInner}
              opacity={activeWrap?.category === 'Dark Colours' ? 0.45 : 0.72}
            />
          </g>

          {/* === LAYER 1.5: GYPSOPHILA BACK ACCENTS (CASE B ONLY) === */}
          {hasGypsophila && (
            <GypsophilaArrangement
              colors={design.gypsophilaColors}
              coverage={design.gypsophilaCoverage}
              hasStickers={hasAnyStickers}
              layer="back-accents"
            />
          )}

          {/* === LAYER 2: NATURAL BAMBOO PHOTO STICKS & PHOTOGRAPHS (AUTO-LAMINATED) === */}
          {slots.length > 0 && (
            <g>
              {slots.map((slot, idx) => (
                <line
                  key={`stem-${idx}`}
                  x1={slot.x + slot.width / 2}
                  y1={slot.y + slot.height - 4}
                  x2={slot.stemEndX}
                  y2={slot.stemEndY}
                  stroke="#C9A875"
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity={design.photos[idx] ? 1 : 0.55}
                />
              ))}

              {/* Empty photo slots */}
              {slots.map((slot, idx) => {
                if (design.photos[idx]) return null;
                const cx = slot.x + slot.width / 2;
                const cy = slot.y + slot.height / 2;
                const pad = Math.max(4, Math.round(Math.min(slot.width, slot.height) * 0.08));
                return (
                  <g
                    key={`empty-slot-${idx}`}
                    transform={`translate(${cx}, ${cy}) rotate(${slot.rotate}) translate(${-slot.width / 2}, ${-slot.height / 2})`}
                    onClick={interactive && onEmptySlotClick ? onEmptySlotClick : undefined}
                    style={{
                      cursor: interactive && onEmptySlotClick ? 'pointer' : 'default',
                    }}
                  >
                    <rect
                      x="0"
                      y="0"
                      width={slot.width}
                      height={slot.height}
                      rx="4"
                      fill="#FFFDFB"
                      fillOpacity="0.95"
                      stroke="#4C1D95"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />
                    <rect
                      x={pad}
                      y={pad}
                      width={Math.max(8, slot.width - pad * 2)}
                      height={Math.max(8, slot.height - pad * 2 - 8)}
                      rx="2"
                      fill="#EDE9FE"
                    />
                    <text
                      x={slot.width / 2}
                      y={slot.height / 2 - 2}
                      textAnchor="middle"
                      fill="#4C1D95"
                      fontSize={slot.width >= 76 ? '11.5' : '9.5'}
                      fontWeight="700"
                      fontFamily="'Plus Jakarta Sans', sans-serif"
                    >
                      + #{idx + 1}
                    </text>
                    {slot.width >= 72 && (
                      <text
                        x={slot.width / 2}
                        y={slot.height / 2 + 12}
                        textAnchor="middle"
                        fill="#475569"
                        fontSize="8.5"
                        fontWeight="600"
                        fontFamily="'Plus Jakarta Sans', sans-serif"
                      >
                        Add photo
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Rendered Uploaded / Sample Photos (ALL auto-laminated with subtle sheen) */}
              {design.photos.map((photo, idx) => {
                const baseSlot = slots[idx];
                if (!baseSlot) return null;

                const wantsLandscape =
                  photo.orientation === 'landscape'
                    ? true
                    : photo.orientation === 'portrait'
                    ? false
                    : baseSlot.isLandscape;
                const w = wantsLandscape
                  ? Math.max(baseSlot.width, Math.round(baseSlot.height * 1.12))
                  : baseSlot.width;
                const h = wantsLandscape
                  ? Math.min(baseSlot.height, Math.round(baseSlot.width * 0.86))
                  : baseSlot.height;

                const cx = baseSlot.x + baseSlot.width / 2;
                const cy = baseSlot.y + baseSlot.height / 2;
                const totalRotate = baseSlot.rotate + (photo.rotateOffset ?? 0);
                const pad = Math.max(3, Math.round(Math.min(w, h) * 0.055));
                const bottomChin = photo.caption ? Math.round(h * 0.14) : pad;
                const imgW = Math.max(10, w - pad * 2);
                const imgH = Math.max(10, h - pad - bottomChin);
                const isSelected = selectedPhotoId === photo.id;

                const scaledW = imgW * photo.zoom;
                const scaledH = imgH * photo.zoom;
                const baseOffsetX = pad - (scaledW - imgW) / 2;
                const baseOffsetY = pad - (scaledH - imgH) / 2;
                const shiftX = (photo.cropX / 100) * imgW;
                const shiftY = (photo.cropY / 100) * imgH;

                return (
                  <g
                    key={photo.id}
                    transform={`translate(${cx}, ${cy}) rotate(${totalRotate}) translate(${-w / 2}, ${-h / 2})`}
                    filter={`url(#${uid}-photo-shadow)`}
                    onClick={
                      interactive && onSelectPhoto
                        ? (e) => {
                            e.stopPropagation();
                            onSelectPhoto(photo);
                          }
                        : undefined
                    }
                    style={{
                      cursor: interactive && onSelectPhoto ? 'pointer' : 'default',
                    }}
                  >
                    <rect
                      x="0"
                      y="0"
                      width={w}
                      height={h}
                      rx="2.5"
                      fill="#FFFDFB"
                      stroke={isSelected ? '#2563EB' : '#E2E8F0'}
                      strokeWidth={isSelected ? '3' : '0.9'}
                    />
                    <rect x={pad} y={pad} width={imgW} height={imgH} rx="1" fill="#F1F5F9" />
                    <g clipPath={`url(#${uid}-photo-clip-${idx})`}>
                      <image
                        href={photo.src}
                        x={baseOffsetX + shiftX}
                        y={baseOffsetY + shiftY}
                        width={scaledW}
                        height={scaledH}
                        preserveAspectRatio="xMidYMid slice"
                      />
                      {/* Automatic glossy lamination sheen on EVERY photograph */}
                      <rect
                        x={pad}
                        y={pad}
                        width={imgW}
                        height={imgH}
                        fill={`url(#${uid}-laminate-sheen)`}
                      />
                    </g>

                    {photo.caption && (
                      <text
                        x={w / 2}
                        y={h - Math.max(3, Math.round(bottomChin * 0.28))}
                        textAnchor="middle"
                        fill="#334155"
                        fontSize={Math.max(7.2, Math.round(Math.min(w, h) * 0.11))}
                        fontFamily="'Fraunces', Georgia, serif"
                        fontWeight="600"
                      >
                        {photo.caption.slice(0, 16)}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* === LAYER 3: FULLER MULTI-COLOUR GYPSOPHILA === */}
          {hasGypsophila && (
            <GypsophilaArrangement
              colors={design.gypsophilaColors}
              coverage={design.gypsophilaCoverage}
              hasStickers={hasAnyStickers}
              layer="front"
            />
          )}

          {/* === LAYER 4: OPTIONAL TUCKED SIDE NOTE CARDS === */}
          <TuckedMessageCards
            message={design.personalMessage}
            from={design.messageFrom}
          />

          {/* === LAYER 5: FRONT PLEATED COLLAR, FLARED SKIRT & SLEEK HANDLE === */}
          <g opacity={sheetOpacity}>
            <path
              d="M236 446 L232 652 C232 660 254 666 280 666 C306 666 328 660 328 652 L324 446 Z"
              fill={`url(#${uid}-skirt-grad)`}
              stroke={trimStroke}
              strokeWidth={trimWidth}
              strokeDasharray={activeWrap ? undefined : '5 4'}
              strokeLinejoin="round"
            />
            {activeWrap && (
              <path
                d="M236 446 L232 652 C232 660 254 666 280 666 C306 666 328 660 328 652 L324 446 Z"
                fill={`url(#${textureOverlayId})`}
                pointerEvents="none"
              />
            )}
            <path
              d="M254 468 L252 662"
              stroke={isGoldTrim ? '#C8A96B' : paperEdge}
              strokeWidth={isGoldTrim ? '2.2' : '1.1'}
              opacity="0.72"
            />

            <path
              d="M242 426 L196 550 L244 542 L268 554 L296 546 L338 552 L364 536 L318 426 Z"
              fill={paperFill}
              stroke={trimStroke}
              strokeWidth={trimWidth}
              strokeDasharray={activeWrap ? undefined : '5 4'}
              strokeLinejoin="round"
            />
            {activeWrap && (
              <path
                d="M242 426 L196 550 L244 542 L268 554 L296 546 L338 552 L364 536 L318 426 Z"
                fill={`url(#${textureOverlayId})`}
                pointerEvents="none"
              />
            )}
            <path d="M262 436 L246 542" stroke={paperEdge} strokeWidth="1.1" opacity="0.45" />
            <path d="M280 438 L272 550" stroke="#FFFFFF" strokeWidth="1.6" opacity="0.52" />
            <path d="M298 436 L316 546" stroke={paperEdge} strokeWidth="1.1" opacity="0.45" />

            <path
              d="M214 394 L254 374 L274 398 L298 374 L346 396 L322 428 L238 428 Z"
              fill="#FFFDFC"
              stroke="#E2D9C8"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />

            <path
              d="M126 346 C172 372 222 396 266 424 L232 426 C188 402 146 382 114 362 Z"
              fill={paperFill}
              stroke={trimStroke}
              strokeWidth={isGoldTrim ? 3.2 : 1.3}
              strokeDasharray={activeWrap ? undefined : '5 4'}
              strokeLinejoin="round"
            />
            <path
              d="M434 346 C388 372 338 396 294 424 L328 426 C372 402 414 382 446 362 Z"
              fill={paperFill}
              stroke={trimStroke}
              strokeWidth={isGoldTrim ? 3.2 : 1.3}
              strokeDasharray={activeWrap ? undefined : '5 4'}
              strokeLinejoin="round"
            />

            {(!activeTopRibbon || design.bowCount === 0) && (
              <path
                d="M236 426 Q280 438 324 426"
                fill="none"
                stroke="#C9B7A8"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            )}
          </g>

          {/* === LAYER 6A: DECORATIVE TOP BOW (at bouquet collar/front) === */}
          {activeTopRibbon && design.bowCount > 0 && (
            <DecorativeTopBow
              ribbon={activeTopRibbon}
              style={design.bowStyle}
              bowCount={design.bowCount}
            />
          )}

          {/* === LAYER 6B: HANDLE SATIN BOW (tied around lower bouquet handle!) === */}
          {activeHandleRibbon && (
            <HandleSatinBow
              ribbon={activeHandleRibbon}
              size={design.handleBowSize}
            />
          )}

          {/* === LAYER 7: WOODEN STICKER STICKS (ONLY for placement === 'on-stick') === */}
          {userPlacedStickers.some((s) => s.placement === 'on-stick') && (
            <g className="sticker-wood-sticks">
              {userPlacedStickers
                .filter((s) => s.placement === 'on-stick')
                .map((st) => (
                  <line
                    key={`stick-${st.id}`}
                    x1={st.x}
                    y1={st.y + 18 * st.scale}
                    x2={280 + (st.x - 280) * 0.22}
                    y2={420}
                    stroke="#C59B62"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                ))}
            </g>
          )}

          {/* === LAYER 8: REAL DIE-CUT STICKERS (Z-ORDERED ON TOP) === */}
          {(sheetVisualStickers.length > 0 || userPlacedStickers.length > 0) && (
            <g className="bouquet-stickers">
              {sheetVisualStickers.map((st) => {
                const sz = BASE_STICKER_SIZE * st.scale;
                return (
                  <g
                    key={st.id}
                    transform={`translate(${st.x}, ${st.y}) rotate(${st.rotate})`}
                    filter={`url(#${uid}-sticker-shadow)`}
                    pointerEvents="none"
                  >
                    <image
                      href={st.src}
                      x={-sz / 2}
                      y={-sz / 2}
                      width={sz}
                      height={sz}
                      preserveAspectRatio="xMidYMid meet"
                    />
                  </g>
                );
              })}

              {userPlacedStickers.map((st) => {
                const sz = BASE_STICKER_SIZE * st.scale;
                const isSelected = interactive && selectedStickerId === st.id;
                return (
                  <g
                    key={st.id}
                    transform={`translate(${st.x}, ${st.y}) rotate(${st.rotate})`}
                    filter={`url(#${uid}-sticker-shadow)`}
                    onPointerDown={(e) => handleStickerPointerDown(e, st)}
                    onClick={(e) => {
                      if (interactive) {
                        e.stopPropagation();
                        onSelectSticker?.(st.id);
                      }
                    }}
                    style={{
                      cursor: interactive
                        ? draggingStickerId === st.id
                          ? 'grabbing'
                          : 'grab'
                        : 'default',
                    }}
                  >
                    {isSelected && (
                      <rect
                        x={-sz / 2 - 5}
                        y={-sz / 2 - 5}
                        width={sz + 10}
                        height={sz + 10}
                        rx="10"
                        fill="rgba(37, 99, 235, 0.1)"
                        stroke="#2563EB"
                        strokeWidth="2.4"
                        strokeDasharray="5 3"
                      />
                    )}
                    <image
                      href={st.src}
                      x={-sz / 2}
                      y={-sz / 2}
                      width={sz}
                      height={sz}
                      preserveAspectRatio="xMidYMid meet"
                    />
                  </g>
                );
              })}
            </g>
          )}

          {!activeWrap && (
            <text
              x="280"
              y="626"
              textAnchor="middle"
              fill="#475569"
              fontSize="11"
              fontWeight="600"
              fontFamily="'Plus Jakarta Sans', sans-serif"
            >
              Pick wrapping in Step 03!
            </text>
          )}
        </svg>
      </div>
    </div>
  );
}
