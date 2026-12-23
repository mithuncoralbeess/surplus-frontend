"use client";

import React, { useState, useCallback, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import {
  User,
  LogOut,
  Menu,
  X,
  Search,
  Headphones,
  Check,
} from 'lucide-react';
import HeaderCartDropdown from '../../components/HeaderCartDropdown';
import HeaderNotificationsDropdown from '../../components/HeaderNotificationsDropdown';
import BuyMegamenu from './BuyMegamenu';
import { useSession } from 'next-auth/react';
import { performLogout } from '../../lib/authCleanup';
import { useLanguage } from '../../context/LanguageContext';
import { useCurrency } from '../../context/CurrencyContext';
import { saveRecentSearchQuery } from '../../lib/browseHistory';

const MobileNavDrawer = dynamic(() => import('./MobileNavDrawer'), { ssr: false });
const AuthModal = dynamic(() => import('../../components/AuthModal'), { ssr: false });

const Header = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const { t } = useLanguage();
  const { currency, currencyOptions, setCurrency } = useCurrency();

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCurrencyOpen, setIsCurrencyOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');

  const currencyDropdownRef = useRef<HTMLDivElement>(null);

  const handleCloseMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, []);

  const openAuth = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    setIsAuthModalOpen(true);
  };

  // Close dropdowns on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (currencyDropdownRef.current && !currencyDropdownRef.current.contains(event.target as Node)) {
        setIsCurrencyOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsCurrencyOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Close dropdown on route change
  useEffect(() => {
    setIsCurrencyOpen(false);
  }, [pathname]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerSearch.trim();
    if (q) {
      saveRecentSearchQuery(q);
      router.push(`/browse?q=${encodeURIComponent(q)}`);
    } else {
      router.push('/browse');
    }
  };

  const isActive = (path: string) => pathname === path || pathname.startsWith(`${path}/`);

  return (
    <header className="sticky top-0 w-full z-50 transition-all [transform:translateZ(0)]">
      {/* Tier 1: Dark Forest Green Top Utility Navigation Bar */}
      <div className="w-full bg-[#0d261a] text-white/90 border-b border-white/10">
        <div className="container">
          <div className="flex items-center justify-end h-8 sm:h-9 gap-4 sm:gap-5 text-[11.5px] sm:text-[12px] font-medium">
            <Link
              href="/partnership"
              className={`hidden sm:inline-flex items-center transition-colors whitespace-nowrap ${
                isActive('/partnership') ? 'text-emerald-300 font-semibold' : 'text-white/85 hover:text-white'
              }`}
            >
              {t('nav.partnerWithUs', 'Partner with us')}
            </Link>

            <Link
              href="/sustainability"
              className={`hidden sm:inline-flex items-center transition-colors whitespace-nowrap ${
                isActive('/sustainability') ? 'text-emerald-300 font-semibold' : 'text-white/85 hover:text-white'
              }`}
            >
              {t('nav.impact', 'Impact')}
            </Link>

            <Link
              href="/contact"
              className={`inline-flex items-center justify-center transition-colors p-1 rounded ${
                isActive('/contact') || isActive('/assistance') ? 'text-emerald-300' : 'text-white/85 hover:text-white'
              }`}
              title="Support & Assistance"
              aria-label="Support and Assistance"
            >
              <Headphones className="w-3.5 h-3.5" />
            </Link>

            {/* Currency Dropdown */}
            <div className="relative" ref={currencyDropdownRef}>
              <button
                type="button"
                onClick={() => setIsCurrencyOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 text-white/85 hover:text-white transition-colors cursor-pointer whitespace-nowrap py-1"
                aria-expanded={isCurrencyOpen}
                aria-haspopup="listbox"
              >
                <span className="text-white/75">Currency:</span>
                <span className="font-bold text-white">{currency}</span>
                <span
                  aria-hidden="true"
                  className={`text-[9px] leading-none text-white/85 transition-transform duration-150 ${
                    isCurrencyOpen ? 'rotate-180' : ''
                  }`}
                >
                  ▾
                </span>
              </button>

              {isCurrencyOpen && (
                <div
                  role="listbox"
                  className="absolute right-0 rtl:right-auto rtl:left-0 top-full mt-1.5 w-48 bg-white rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.18)] border border-gray-200/90 py-1.5 z-[60] overflow-hidden"
                >
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100">
                    Select Currency
                  </div>
                  {currencyOptions.map((opt) => {
                    const isSelected = opt.code === currency;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setCurrency(opt.code);
                          setIsCurrencyOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#e6f5ee] text-[#0f6b47] font-bold'
                            : 'text-gray-700 hover:bg-gray-50 font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="font-bold w-8 text-left">{opt.code}</span>
                          <span className="text-gray-500 font-normal truncate">{opt.name}</span>
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#0f6b47] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tier 2: Main White Header Navigation Bar */}
      <div className="w-full border-b border-gray-200/80 bg-white/98 backdrop-blur-md shadow-xs">
        <div className="container">
          <div className="flex items-center justify-between h-16 lg:h-[68px] gap-3">
            {/* Left Group: Logo + Primary Navigation */}
            <div className="flex items-center h-full gap-3 xl:gap-5 min-w-0">
              {/* Brand Logo */}
              <Link href="/" className="flex items-center shrink-0" aria-label="Surplus Market Home">
                <Image
                  src="/surplus_main_logo.png"
                  alt="Surplus Market Logo"
                  width={180}
                  height={43}
                  className="object-contain w-[128px] sm:w-[144px] lg:w-[146px] xl:w-[162px]"
                  style={{ height: 'auto' }}
                  priority
                />
              </Link>

              {/* Desktop Navigation (>= 1024px) */}
              <nav className="hidden lg:flex items-center h-full gap-1.5 xl:gap-3 2xl:gap-4">
                {/* ≡ All categories ▾ (Full-width Categories Megamenu) */}
                <BuyMegamenu />

                {/* Buy surplus (Direct Link) */}
                <Link
                  href="/buy"
                  className={`flex items-center text-[13.5px] xl:text-[14px] font-medium transition-colors py-1.5 px-2 whitespace-nowrap ${
                    isActive('/buy') || isActive('/browse')
                      ? 'text-[#0f6b47] font-semibold'
                      : 'text-gray-800 hover:text-[#0f6b47]'
                  }`}
                >
                  {t('nav.buySurplus', 'Buy surplus')}
                </Link>

                {/* Sell your surplus (Outlined Pill CTA) */}
                <Link
                  href="/sell"
                  className={`inline-flex items-center justify-center rounded-full border px-3.5 xl:px-4 py-1.5 text-[13px] xl:text-[14px] font-semibold transition-all whitespace-nowrap ${
                    isActive('/sell')
                      ? 'border-[#0f6b47] text-[#0a5c48]'
                      : 'border-[#0f6b47]/65 text-[#0f6b47] hover:bg-[#e6f5ee]/60 hover:border-[#0f6b47]'
                  }`}
                >
                  {t('nav.sellYourSurplus', 'Sell your surplus')}
                </Link>
              </nav>
            </div>

            {/* Mobile & Tablet Right Actions (< 1024px) */}
            <div className="flex lg:hidden items-center gap-1.5 sm:gap-2">
              <Link
                href="/browse"
                className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full text-gray-600 hover:text-[#0f6b47] hover:bg-gray-100 transition-colors"
                aria-label="Search stock or SKU"
                title="Search stock or SKU"
              >
                <Search className="w-4 h-4" />
              </Link>

              <Link
                href="/sell"
                className="hidden md:inline-flex text-xs font-semibold text-[#0f6b47] border border-[#0f6b47]/60 hover:bg-[#e6f5ee] px-3 py-1.5 rounded-full transition-colors whitespace-nowrap"
              >
                {t('nav.sellYourSurplus', 'Sell your surplus')}
              </Link>

              <HeaderCartDropdown variant="icon" />

              {session ? <HeaderNotificationsDropdown /> : null}

              {session ? (
                <Link
                  href="/profile"
                  className="flex items-center justify-center w-8 h-8 rounded-full bg-[#0f6b47] text-white font-bold text-xs shadow-2xs shrink-0"
                  title={session.user?.name || 'Profile'}
                  aria-label="User Profile"
                >
                  {session.user?.name?.[0]?.toUpperCase() || session.user?.email?.[0]?.toUpperCase() || 'U'}
                </Link>
              ) : null}

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                className={`flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl transition-all cursor-pointer active:scale-95 shadow-2xs shrink-0 ${
                  isMobileMenuOpen
                    ? 'bg-[#e6f5ee] text-[#0f6b47] border border-[#0f6b47]/40'
                    : 'bg-gray-50 hover:bg-[#e6f5ee] text-gray-700 hover:text-[#0f6b47] border border-gray-200/80'
                }`}
                aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={isMobileMenuOpen}
              >
                {isMobileMenuOpen ? (
                  <X className="w-4 h-4 sm:w-5 sm:h-5" />
                ) : (
                  <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
                )}
              </button>
            </div>

            {/* Desktop Right Actions (>= 1024px) */}
            <div className="hidden lg:flex items-center gap-2 xl:gap-3 shrink-0">
              {/* Pill Search Input: Search stock or SKU */}
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center h-9 w-[155px] xl:w-[205px] 2xl:w-[235px] rounded-full border border-gray-200 bg-white hover:border-gray-300 focus-within:border-[#0f6b47] focus-within:ring-2 focus-within:ring-[#0f6b47]/15 px-3 transition-all"
              >
                <button
                  type="submit"
                  className="text-gray-400 hover:text-[#0f6b47] transition-colors shrink-0 mr-2 cursor-pointer"
                  aria-label="Search stock or SKU"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
                <input
                  type="text"
                  value={headerSearch}
                  onChange={(e) => setHeaderSearch(e.target.value)}
                  placeholder="Search stock or SKU"
                  className="w-full bg-transparent text-[13px] text-gray-800 placeholder-gray-400 focus:outline-none min-w-0"
                />
                {headerSearch && (
                  <button
                    type="button"
                    onClick={() => setHeaderSearch('')}
                    className="text-gray-400 hover:text-gray-600 ml-1 cursor-pointer shrink-0"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </form>

              {/* Quote list [0] */}
              <HeaderCartDropdown variant="quote-pill" />

              {session ? <HeaderNotificationsDropdown /> : null}

              {/* Auth Controls */}
              {status === 'loading' ? (
                <div className="w-8 h-8 rounded-full bg-gray-200 animate-pulse" />
              ) : session ? (
                <div className="relative group">
                  <Link
                    href="/profile"
                    className="flex items-center justify-center w-8 h-8 xl:w-9 xl:h-9 rounded-full bg-[#0f6b47] text-white font-bold text-xs hover:opacity-90 transition-opacity focus:outline-none shadow-sm cursor-pointer"
                    title={session.user?.name || session.user?.email || 'User Profile'}
                    aria-label="User Profile Menu"
                  >
                    {session.user?.name?.[0]?.toUpperCase() || session.user?.email?.[0]?.toUpperCase() || 'U'}
                  </Link>

                  <div className="absolute right-0 rtl:right-auto rtl:left-0 mt-2 w-56 bg-white border border-gray-100 rounded-2xl shadow-[0_4px_25px_rgba(0,0,0,0.12)] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 py-2 z-50 overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-gray-100 bg-gray-50/50">
                      <p className="font-semibold text-gray-900 text-sm truncate">
                        {session.user?.name || 'User'}
                      </p>
                      {session.user?.email && (
                        <p className="text-xs text-gray-500 truncate mt-0.5">
                          {session.user.email}
                        </p>
                      )}
                    </div>

                    <div className="py-1">
                      <Link
                        href="/profile"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-[#e6f5ee] hover:text-[#0f6b47] transition-colors"
                      >
                        <User className="w-4 h-4 text-gray-400" />
                        <span>{t('nav.profile', 'Profile')}</span>
                      </Link>
                    </div>

                    <div className="h-px bg-gray-100 my-1" />

                    <button
                      type="button"
                      onClick={() => performLogout({ redirect: true, callbackUrl: '/' })}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors text-left rtl:text-right cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-red-500" />
                      <span>{t('nav.signOut', 'Sign out')}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openAuth('login')}
                    className="text-gray-800 hover:text-[#0f6b47] font-medium text-[13.5px] xl:text-[14px] px-2 py-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t('nav.signIn', 'Sign in')}
                  </button>

                  <button
                    type="button"
                    onClick={() => openAuth('register')}
                    className="bg-[#0f6b47] hover:bg-[#0b5638] text-white px-4 xl:px-5 py-2 rounded-full font-semibold text-[13px] xl:text-[14px] transition-colors shadow-xs cursor-pointer whitespace-nowrap"
                  >
                    {t('nav.registerFree', 'Register free')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer */}
      {isMobileMenuOpen && (
        <MobileNavDrawer
          isOpen={isMobileMenuOpen}
          onClose={handleCloseMobileMenu}
          session={session}
          openAuth={openAuth}
        />
      )}

      {isAuthModalOpen && (
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onSuccess={() => setIsAuthModalOpen(false)}
          initialMode={authMode}
        />
      )}
    </header>
  );
};

export default Header;
