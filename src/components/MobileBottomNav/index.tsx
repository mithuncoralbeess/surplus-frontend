"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Home,
  LayoutGrid,
  Tag,
  ClipboardList,
  User,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';

const AuthModal = dynamic(() => import('../AuthModal'), { ssr: false });

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { totalCount, openCartDrawer, isCartDrawerOpen } = useCart();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const isHomeActive = pathname === '/';
  const isBuyActive =
    pathname === '/buy' ||
    pathname.startsWith('/buy/') ||
    pathname === '/browse' ||
    pathname.startsWith('/browse/') ||
    pathname === '/categories' ||
    pathname.startsWith('/categories/');
  const isSellActive = pathname === '/sell' || pathname.startsWith('/sell/');
  const isRfqActive = isCartDrawerOpen || pathname === '/cart' || pathname.startsWith('/cart/');
  const isAccountActive = pathname === '/profile' || pathname.startsWith('/profile/');

  const userInitial =
    session?.user?.name?.[0]?.toUpperCase() ||
    session?.user?.email?.[0]?.toUpperCase() ||
    '';

  const tabClass = (active: boolean) =>
    `relative flex flex-col items-center justify-center flex-1 h-full gap-0.5 pt-1.5 pb-1 transition-colors touch-manipulation select-none cursor-pointer ${
      active
        ? 'text-[#0f6b47]'
        : 'text-gray-500 active:text-[#0f6b47]'
    }`;

  return (
    <>
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200/90 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)] print:hidden"
      >
        <div className="flex items-stretch justify-around h-[62px] px-1">
          {/* Home */}
          <Link
            href="/"
            aria-current={isHomeActive ? 'page' : undefined}
            className={tabClass(isHomeActive)}
          >
            {isHomeActive && (
              <span
                aria-hidden="true"
                className="absolute top-0 inset-x-4 h-[2.5px] rounded-b-full bg-[#0f6b47]"
              />
            )}
            <Home
              className="w-[21px] h-[21px]"
              strokeWidth={isHomeActive ? 2.3 : 1.9}
            />
            <span className={`text-[10.5px] leading-tight ${isHomeActive ? 'font-bold' : 'font-medium'}`}>
              Home
            </span>
          </Link>

          {/* Buy */}
          <Link
            href="/buy"
            aria-current={isBuyActive ? 'page' : undefined}
            className={tabClass(isBuyActive)}
          >
            {isBuyActive && (
              <span
                aria-hidden="true"
                className="absolute top-0 inset-x-4 h-[2.5px] rounded-b-full bg-[#0f6b47]"
              />
            )}
            <LayoutGrid
              className="w-[21px] h-[21px]"
              strokeWidth={isBuyActive ? 2.3 : 1.9}
            />
            <span className={`text-[10.5px] leading-tight ${isBuyActive ? 'font-bold' : 'font-medium'}`}>
              Buy
            </span>
          </Link>

          {/* Sell */}
          <Link
            href="/sell"
            aria-current={isSellActive ? 'page' : undefined}
            className={tabClass(isSellActive)}
          >
            <span
              className={`flex items-center justify-center w-9 h-9 rounded-full transition-transform active:scale-95 shadow-xs ${
                isSellActive
                  ? 'bg-[#0a4d33] text-white ring-2 ring-[#0f6b47]/25'
                  : 'bg-[#0f6b47] text-white'
              }`}
            >
              <Tag className="w-[17px] h-[17px]" strokeWidth={2.2} />
            </span>
            <span className={`text-[10.5px] leading-tight -mt-0.5 ${isSellActive ? 'font-bold text-[#0f6b47]' : 'font-semibold text-gray-800'}`}>
              Sell
            </span>
          </Link>

          {/* RFQ */}
          <button
            type="button"
            onClick={openCartDrawer}
            aria-label={`Open RFQ basket with ${totalCount} items`}
            className={tabClass(isRfqActive)}
          >
            {isRfqActive && (
              <span
                aria-hidden="true"
                className="absolute top-0 inset-x-4 h-[2.5px] rounded-b-full bg-[#0f6b47]"
              />
            )}
            <span className="relative flex items-center justify-center">
              <ClipboardList
                className="w-[21px] h-[21px]"
                strokeWidth={isRfqActive ? 2.3 : 1.9}
              />
              {totalCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#0f6b47] text-white text-[9.5px] font-bold flex items-center justify-center leading-none border border-white shadow-xs">
                  {totalCount > 99 ? '99+' : totalCount}
                </span>
              )}
            </span>
            <span className={`text-[10.5px] leading-tight ${isRfqActive ? 'font-bold' : 'font-medium'}`}>
              RFQ
            </span>
          </button>

          {/* Account */}
          {session ? (
            <Link
              href="/profile"
              aria-current={isAccountActive ? 'page' : undefined}
              className={tabClass(isAccountActive)}
            >
              {isAccountActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-4 h-[2.5px] rounded-b-full bg-[#0f6b47]"
                />
              )}
              {userInitial ? (
                <span
                  className={`w-[22px] h-[22px] rounded-full text-[11px] font-bold flex items-center justify-center ${
                    isAccountActive
                      ? 'bg-[#0f6b47] text-white ring-2 ring-[#0f6b47]/25'
                      : 'bg-[#e6f5ee] text-[#0f6b47]'
                  }`}
                >
                  {userInitial}
                </span>
              ) : (
                <User
                  className="w-[21px] h-[21px]"
                  strokeWidth={isAccountActive ? 2.3 : 1.9}
                />
              )}
              <span className={`text-[10.5px] leading-tight ${isAccountActive ? 'font-bold' : 'font-medium'}`}>
                Profile
              </span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              aria-label="Sign in"
              className={tabClass(false)}
            >
              <User className="w-[21px] h-[21px]" strokeWidth={1.9} />
              <span className="text-[10.5px] font-medium leading-tight">
                Sign in
              </span>
            </button>
          )}
        </div>
      </nav>

      {isAuthModalOpen && (
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onSuccess={() => setIsAuthModalOpen(false)}
          initialMode="login"
        />
      )}
    </>
  );
}
