"use client";

import React, { useMemo } from 'react';
import { useCurrency } from '../../context/CurrencyContext';

interface PriceRangeSliderProps {
  maxBound: number;
  minValue: string;
  maxValue: string;
  onChange: (nextMin: string, nextMax: string) => void;
  onReset?: () => void;
  compact?: boolean;
}

function computeNiceStep(max: number): number {
  if (max <= 200) return 5;
  if (max <= 1000) return 10;
  if (max <= 5000) return 50;
  if (max <= 25000) return 100;
  if (max <= 100000) return 500;
  return 1000;
}

export default function PriceRangeSlider({
  maxBound,
  minValue,
  maxValue,
  onChange,
  onReset,
  compact = false,
}: PriceRangeSliderProps) {
  const { currency, formatPrice } = useCurrency();

  const formatBound = (val: number) => formatPrice(val, 'USD', 0);
  const safeMax = useMemo(() => {
    const raw = Number.isFinite(maxBound) && maxBound > 0 ? maxBound : 1000;
    const step = computeNiceStep(raw);
    return Math.max(step, Math.ceil(raw / step) * step);
  }, [maxBound]);

  const step = useMemo(() => computeNiceStep(safeMax), [safeMax]);

  const parsedMin = minValue.trim() !== '' ? Number(minValue) : 0;
  const parsedMax = maxValue.trim() !== '' ? Number(maxValue) : safeMax;

  const currentMin = Math.max(0, Math.min(Number.isFinite(parsedMin) ? parsedMin : 0, safeMax));
  const currentMax = Math.max(currentMin, Math.min(Number.isFinite(parsedMax) ? parsedMax : safeMax, safeMax));

  const leftPct = (currentMin / safeMax) * 100;
  const rightPct = (currentMax / safeMax) * 100;

  const hasFilter = minValue.trim() !== '' || maxValue.trim() !== '';

  const handleMinSlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Math.min(Number(e.target.value), currentMax);
    onChange(next <= 0 ? '' : String(next), maxValue);
  };

  const handleMaxSlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Math.max(Number(e.target.value), currentMin);
    onChange(minValue, next >= safeMax ? '' : String(next));
  };

  return (
    <div className={compact ? 'w-full' : 'w-full max-w-md'}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <span suppressHydrationWarning className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
          Price Range ({currency})
        </span>
        <div className="flex items-center gap-2.5">
          <span suppressHydrationWarning className="text-xs font-bold text-gray-900 tabular-nums">
            {formatBound(currentMin)} – {formatBound(currentMax)}
          </span>
          {hasFilter && onReset && (
            <button
              type="button"
              onClick={onReset}
              className="text-[11px] font-semibold text-[#0f6b47] hover:underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Dual-Thumb Range Slider */}
      <div className="relative h-6 flex items-center select-none">
        {/* Base Track */}
        <div className="w-full h-1.5 rounded-full bg-gray-200 overflow-hidden relative">
          {/* Active Filled Range */}
          <div
            className="absolute top-0 bottom-0 bg-[#0f6b47] rounded-full"
            style={{
              left: `${leftPct}%`,
              width: `${Math.max(0, rightPct - leftPct)}%`,
            }}
          />
        </div>

        {/* Min Thumb */}
        <input
          type="range"
          min={0}
          max={safeMax}
          step={step}
          value={currentMin}
          onChange={handleMinSlider}
          aria-label="Minimum price"
          className={`price-range-input ${currentMin > safeMax * 0.85 ? 'z-30' : 'z-20'}`}
        />

        {/* Max Thumb */}
        <input
          type="range"
          min={0}
          max={safeMax}
          step={step}
          value={currentMax}
          onChange={handleMaxSlider}
          aria-label="Maximum price"
          className="price-range-input z-20"
        />
      </div>

      <div className="flex items-center justify-between text-[10.5px] text-gray-400 tabular-nums mt-0.5">
        <span suppressHydrationWarning>{formatBound(0)}</span>
        <span suppressHydrationWarning>{formatBound(safeMax)}</span>
      </div>
    </div>
  );
}
