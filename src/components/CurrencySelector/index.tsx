"use client";

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, ChevronUp, Check } from 'lucide-react';
import { useCurrency, CURRENCY_OPTIONS } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';

const CurrencySelector = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { currency, setCurrency, activeOption, currencyOptions, isLiveRates } = useCurrency();
  const { t } = useLanguage();
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Toggle Button */}
      <div
        className="flex items-center gap-1.5 cursor-pointer text-gray-600 hover:text-gray-900 font-medium text-[12px] lg:text-[13.5px] bg-gray-50 hover:bg-gray-100 px-2 lg:px-2.5 py-1 lg:py-1.5 rounded-full border border-gray-200/80 transition-colors header-selector-btn"
        onClick={() => setIsOpen(!isOpen)}
        title={t('selectors.changeCurrency', 'Change currency')}
      >
        <span className="font-medium text-gray-800 text-[12px] lg:text-[13.5px]">
          {activeOption.code === activeOption.symbol ? activeOption.code : `${activeOption.code} (${activeOption.symbol})`}
        </span>
        {isOpen ? (
          <ChevronUp className="selector-chevron w-3 h-3 lg:w-3.5 lg:h-3.5 text-gray-500 shrink-0" />
        ) : (
          <ChevronDown className="selector-chevron w-3 h-3 lg:w-3.5 lg:h-3.5 text-gray-500 shrink-0" />
        )}
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          data-lenis-prevent
          className="absolute top-full right-0 rtl:right-auto rtl:left-0 mt-3 w-64 bg-white rounded-2xl shadow-[0_4px_25px_rgba(0,0,0,0.12)] border border-gray-100 z-50 overflow-hidden"
          onWheel={(e) => e.stopPropagation()}
        >
          <div className="p-3 bg-gray-50/50 flex items-center justify-between">
            <div>
              <div className="font-semibold !text-black text-black text-[14px]">{t('selectors.selectCurrency', 'Select Currency')}</div>
              <p className="text-gray-500 text-[11px] mt-0.5">{t('selectors.currencySubtitle', 'All prices update dynamically.')}</p>
            </div>
            {isLiveRates && (
              <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span> {t('selectors.liveRates', 'Live Rates')}
              </span>
            )}
          </div>

          <div className="h-px bg-gray-100"></div>

          <div data-lenis-prevent className="py-1.5 max-h-64 overflow-y-auto" onWheel={(e) => e.stopPropagation()}>
            {currencyOptions.map((opt) => {
              const isSelected = opt.code === currency;
              return (
                <button
                  key={opt.code}
                  className={`w-full text-left rtl:text-right px-4 py-2.5 flex items-center justify-between text-[14px] transition-colors ${isSelected
                      ? 'bg-[#e6f7ef] text-[#0f7a61] font-medium'
                      : 'text-gray-700 hover:bg-[#e6f7ef] hover:text-[#0f7a61]'
                    }`}
                  onClick={() => {
                    setCurrency(opt.code);
                    setIsOpen(false);
                  }}
                >
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-gray-900 w-10">{opt.code}</span>
                    <span className="text-xs text-gray-500">{opt.name} ({opt.symbol})</span>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-[#0f7a61]" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default CurrencySelector;
