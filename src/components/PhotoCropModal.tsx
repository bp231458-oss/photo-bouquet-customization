import React, { useRef, useState } from 'react';
import { Check, RotateCcw, Sparkles, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { BouquetPhoto } from '../types/bouquet';

interface PhotoCropModalProps {
  photo: BouquetPhoto;
  slotNumber: number;
  onUpdate: (updated: Partial<BouquetPhoto>) => void;
  onClose: () => void;
}

export function PhotoCropModal({
  photo,
  slotNumber,
  onUpdate,
  onClose,
}: PhotoCropModalProps) {
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    startCropX: number;
    startCropY: number;
  } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startCropX: photo.cropX,
      startCropY: photo.cropY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.clientX;
    const dy = e.clientY - dragStartRef.current.clientY;
    const nextX = Math.max(
      -35,
      Math.min(35, Math.round(dragStartRef.current.startCropX + dx * 0.25))
    );
    const nextY = Math.max(
      -35,
      Math.min(35, Math.round(dragStartRef.current.startCropY + dy * 0.25))
    );
    onUpdate({ cropX: nextX, cropY: nextY });
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragStartRef.current = null;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Adjust crop and preview for Photograph ${slotNumber}`}
    >
      <div className="bg-[#FBF9F4] border-2 border-[#14532D]/20 rounded-3xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 bg-[#14532D] text-white flex items-center justify-between gap-4">
          <div>
            <h3 className="font-editorial text-2xl font-bold">
              Frame Photo #{slotNumber}
            </h3>
            <p className="text-xs text-[#DCFCE7]">
              Drag the image or use sliders to position your memory
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[42px] min-h-[42px] rounded-full flex items-center justify-center text-white hover:bg-white/15 transition-colors cursor-pointer"
            aria-label="Close preview modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Polaroid Preview (Glossy Lamination Included Automatically) */}
          <div className="flex justify-center">
            <div className="bg-[#FFFFFF] p-3.5 pb-8 rounded-xl border-2 border-[#D6D3C4] shadow-lg w-[236px] sm:w-[258px]">
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`relative w-full aspect-[4/4.3] overflow-hidden rounded-sm bg-[#F1F5F9] touch-none ${
                  dragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                <img
                  src={photo.src}
                  alt={photo.name}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover select-none pointer-events-none"
                  style={{
                    transform: `translate(${photo.cropX}%, ${photo.cropY}%) scale(${photo.zoom}) rotate(${photo.rotateOffset ?? 0}deg)`,
                    transformOrigin: 'center center',
                  }}
                />
                <div
                  className="absolute inset-0 lamination-sheen pointer-events-none"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-2.5 text-center font-editorial text-sm font-semibold text-[#0F172A] min-h-[20px]">
                {photo.caption || `Memory #${slotNumber}`}
              </p>
            </div>
          </div>

          {/* Framing Controls */}
          <div className="space-y-3.5 bg-[#FFFFFF] p-4 rounded-2xl border-2 border-[#D6D3C4]">
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-[#0F172A] mb-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <ZoomIn className="w-3.5 h-3.5 text-[#1E3A8A]" />
                  Zoom
                </span>
                <span className="tabular-nums text-[#475569]">
                  {photo.zoom.toFixed(2)}×
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <ZoomOut className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                <input
                  type="range"
                  min={1}
                  max={2.4}
                  step={0.05}
                  value={photo.zoom}
                  onChange={(e) =>
                    onUpdate({ zoom: parseFloat(e.target.value) })
                  }
                  className="w-full accent-[#1E3A8A] cursor-pointer"
                  aria-label="Photo zoom"
                />
                <ZoomIn className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-[#0F172A] mb-1">
                  <span>Left / Right</span>
                  <span className="tabular-nums text-[#475569]">
                    {photo.cropX}%
                  </span>
                </div>
                <input
                  type="range"
                  min={-35}
                  max={35}
                  step={1}
                  value={photo.cropX}
                  onChange={(e) =>
                    onUpdate({ cropX: parseInt(e.target.value, 10) })
                  }
                  className="w-full accent-[#1E3A8A] cursor-pointer"
                  aria-label="Horizontal crop position"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-bold text-[#0F172A] mb-1">
                  <span>Up / Down</span>
                  <span className="tabular-nums text-[#475569]">
                    {photo.cropY}%
                  </span>
                </div>
                <input
                  type="range"
                  min={-35}
                  max={35}
                  step={1}
                  value={photo.cropY}
                  onChange={(e) =>
                    onUpdate({ cropY: parseInt(e.target.value, 10) })
                  }
                  className="w-full accent-[#1E3A8A] cursor-pointer"
                  aria-label="Vertical crop position"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-bold text-[#0F172A] mb-1">
                <span>Tilt / Rotate Photo</span>
                <span className="tabular-nums text-[#475569]">
                  {photo.rotateOffset ?? 0}°
                </span>
              </div>
              <input
                type="range"
                min={-30}
                max={30}
                step={1}
                value={photo.rotateOffset ?? 0}
                onChange={(e) =>
                  onUpdate({ rotateOffset: parseInt(e.target.value, 10) })
                }
                className="w-full accent-[#14532D] cursor-pointer"
                aria-label="Rotate photo angle"
              />
            </div>

            {/* Frame Orientation Toggle */}
            <div className="pt-1">
              <p className="text-xs font-bold text-[#0F172A] mb-1.5">
                Photo Frame Shape
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'auto', label: 'Auto Fit' },
                    { id: 'portrait', label: 'Portrait' },
                    { id: 'landscape', label: 'Landscape' },
                  ] as const
                ).map((opt) => {
                  const active = (photo.orientation ?? 'auto') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdate({ orientation: opt.id })}
                      className={`min-h-[40px] px-2.5 py-1.5 rounded-xl border-2 text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1E3A8A] border-[#1E3A8A] text-white'
                          : 'bg-[#FBF9F4] border-[#D6D3C4] text-[#334155] hover:border-[#1E3A8A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Polaroid Caption */}
            <div className="pt-1">
              <label
                htmlFor="photo-caption-input"
                className="block text-xs font-bold text-[#0F172A] mb-1"
              >
                Optional short polaroid caption
              </label>
              <input
                id="photo-caption-input"
                type="text"
                maxLength={16}
                value={photo.caption}
                onChange={(e) => onUpdate({ caption: e.target.value })}
                placeholder="e.g. our first trip"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF9F4] border-2 border-[#D6D3C4] text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#14532D]"
              />
            </div>

            {/* Automatic inclusion notice (no checkbox/selector!) */}
            <div className="pt-2 border-t border-[#F1EAE0] flex items-center gap-2 text-xs font-semibold text-[#166534]">
              <Sparkles className="w-4 h-4 shrink-0 text-[#14532D]" />
              <span>
                Glossy printing, lamination &amp; wooden photo stick are
                automatically included with every photo.
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() =>
                onUpdate({ cropX: 0, cropY: 0, zoom: 1, rotateOffset: 0 })
              }
              className="min-h-[44px] px-4 py-2 rounded-full border-2 border-[#D6D3C4] bg-[#FFFFFF] text-xs font-bold text-[#334155] hover:border-[#0F172A] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Framing
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-6 py-2 rounded-full bg-[#D97706] text-white text-sm font-bold hover:bg-[#B45309] inline-flex items-center gap-1.5 cursor-pointer game-btn-shadow"
            >
              <Check className="w-4 h-4" />
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
