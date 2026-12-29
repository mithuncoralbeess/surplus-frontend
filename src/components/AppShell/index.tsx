"use client";

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useSession } from 'next-auth/react';
import Header from '../../widgets/Header';
import Footer from '../Footer';
import MobileBottomNav from '../MobileBottomNav';
import NavigationProgress from '../NavigationProgress';
import { apiClient } from '../../services/apiClient';
import { isSlowNetwork } from '../../lib/network';
import { useCart } from '../../context/CartContext';
import { useNotifications } from '../../context/NotificationContext';
import { isProfileComplete } from '../../lib/profileUtils';

const MaintenanceWidget = dynamic(() => import('../../widgets/Maintenance'));
const WhatsAppFloatingButton = dynamic(() => import('../WhatsAppFloatingButton'), { ssr: false });
const CartDrawer = dynamic(() => import('../CartDrawer'), { ssr: false });
const AuthModal = dynamic(() => import('../AuthModal'), { ssr: false });

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const { isCartDrawerOpen } = useCart();
  const { showToast } = useNotifications();
  const [isMaintenanceMode, setIsMaintenanceMode] = useState<boolean>(() => {
    return process.env.NEXT_PUBLIC_IS_MAINTENANCE === 'true';
  });
  const [showDeferredOverlays, setShowDeferredOverlays] = useState(false);
  const [dismissedOnboardingEmail, setDismissedOnboardingEmail] = useState<string | null>(null);

  const isCheckingRef = useRef(false);
  const lastMaintenanceCheckRef = useRef<number>(0);

  useEffect(() => {
    let activated = false;
    const activateOverlays = () => {
      if (activated) return;
      activated = true;
      setShowDeferredOverlays(true);
    };
    const events = ['pointerdown', 'keydown', 'touchstart', 'wheel', 'mousemove'];
    events.forEach((ev) => window.addEventListener(ev, activateOverlays, { once: true, passive: true }));
    const overlayDelay = isSlowNetwork() ? 9000 : 3500;
    const overlayTimer = setTimeout(activateOverlays, overlayDelay);
    return () => {
      clearTimeout(overlayTimer);
      events.forEach((ev) => window.removeEventListener(ev, activateOverlays));
    };
  }, []);

  const checkMaintenanceStatus = useCallback(async () => {
    // If environment flag explicitly forces maintenance, honor it immediately
    if (process.env.NEXT_PUBLIC_IS_MAINTENANCE === 'true') {
      setIsMaintenanceMode(true);
      return;
    }

    if (isCheckingRef.current) return;
    isCheckingRef.current = true;

    try {
      const res = await apiClient('/api/maintenance-status/', {
        silent: true,
        timeout: 6000,
        cacheTtl: false,
        revalidate: true,
      });

      // 503 Service Unavailable directly indicates backend maintenance mode
      if (res.status === 503) {
        setIsMaintenanceMode(true);
        return;
      }

      if (res.success && res.data) {
        const data = res.data;

        // Check for maintenance state from backend SystemSettings
        const isMaintenance = Boolean(
          data.is_maintenance_mode === true ||
          data.is_maintenance === true ||
          data.maintenance_mode === true ||
          data.website_status?.toLowerCase() === 'maintenance' ||
          data.status?.toLowerCase() === 'maintenance' ||
          data.status?.toLowerCase() === 'under_maintenance' ||
          data.status_text?.toLowerCase() === 'maintenance' ||
          data.status_text?.toLowerCase() === 'under_maintenance'
        );

        if (isMaintenance) {
          setIsMaintenanceMode(true);
          return;
        }

        // Check for live state
        const isLive =
          data.is_maintenance_mode === false ||
          data.is_maintenance === false ||
          data.maintenance_mode === false ||
          data.is_live === true ||
          data.website_status?.toLowerCase() === 'live' ||
          data.status?.toLowerCase() === 'live' ||
          data.status_text?.toLowerCase() === 'live';

        if (isLive) {
          setIsMaintenanceMode(false);
          return;
        }

        setIsMaintenanceMode(false);
      }
    } catch {
      // If network fails, do not force maintenance unless env flag is active
      if (process.env.NEXT_PUBLIC_IS_MAINTENANCE === 'true') {
        setIsMaintenanceMode(true);
      }
    } finally {
      isCheckingRef.current = false;
    }
  }, []);

  const safeCheckMaintenanceStatus = useCallback((force = false) => {
    const now = Date.now();
    // Throttle maintenance checks to at most once every 5 minutes (300,000 ms) unless forced
    if (!force && now - lastMaintenanceCheckRef.current < 300000) {
      return;
    }
    lastMaintenanceCheckRef.current = now;
    checkMaintenanceStatus();
  }, [checkMaintenanceStatus]);

  useEffect(() => {
    // Clean up any stale legacy cached maintenance response
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem('surplus_api_cache_v4:GET:/api/maintenance-status/');
        localStorage.removeItem('surplus_api_cache_v4:GET:/api/maintenance-status/');
      } catch { }
    }

    // Defer initial maintenance check until after page load / Lighthouse quiet window
    // Skip eager background check on slow/Save-Data connections to protect user bandwidth
    const initialTimer = isSlowNetwork()
      ? null
      : setTimeout(() => safeCheckMaintenanceStatus(true), 6500);

    // Check on window focus only if at least 5 minutes have elapsed, and avoid checking if tab is hidden
    const handleFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        safeCheckMaintenanceStatus(false);
      }
    };
    window.addEventListener('focus', handleFocus);
    window.addEventListener('visibilitychange', handleFocus);

    // Periodic heartbeat check relaxed from 30s to 10 minutes (600,000 ms)
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        safeCheckMaintenanceStatus(true);
      }
    }, 600000);

    return () => {
      if (initialTimer) clearTimeout(initialTimer);
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('visibilitychange', handleFocus);
    };
  }, [safeCheckMaintenanceStatus]);

  const sessionUserObj = session?.user as { email?: string; id?: string; is_new_user?: boolean } | undefined;
  const userEmailKey =
    status === 'authenticated' && sessionUserObj
      ? String(sessionUserObj.email || sessionUserObj.id || 'user').toLowerCase()
      : null;

  // Only prompt mandatory Complete Profile onboarding for newly registered users (not existing accounts logging in)
  const showGoogleOnboardingModal = Boolean(
    status === 'authenticated' &&
      session?.user &&
      sessionUserObj?.is_new_user === true &&
      !isProfileComplete(session.user) &&
      pathname !== '/profile' &&
      dismissedOnboardingEmail !== userEmailKey
  );

  // Surface NextAuth OAuth callback errors cleanly instead of leaving ?error= in the URL
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const authErr = params.get('error');
    if (authErr && ['AccessDenied', 'OAuthSignin', 'OAuthCallback', 'OAuthCreateAccount', 'Callback'].includes(authErr)) {
      showToast({
        type: 'error',
        title: 'Google Sign-In Failed',
        message: 'Could not complete Google authentication. Please try again or use Email OTP.',
      });
      params.delete('error');
      const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, [showToast]);

  // If directly visiting /maintenance route, show the full-screen maintenance design
  if (pathname === '/maintenance') {
    return (
      <main className="w-full min-h-screen bg-[#051611]">
        <MaintenanceWidget />
      </main>
    );
  }

  // If maintenance mode is active from the backend API, render maintenance page
  if (isMaintenanceMode) {
    return (
      <main className="w-full min-h-screen bg-[#051611]">
        <MaintenanceWidget />
      </main>
    );
  }

  // Normal live website
  return (
    <>
      <NavigationProgress />
      <Header />
      <div className="flex-1 w-full">{children}</div>
      <div className="bg-[#071710] pb-[calc(62px+env(safe-area-inset-bottom))] md:pb-0">
        <Footer />
      </div>
      <MobileBottomNav />
      {showDeferredOverlays && <WhatsAppFloatingButton />}
      {isCartDrawerOpen && <CartDrawer />}
      {showGoogleOnboardingModal && (
        <AuthModal
          isOpen={showGoogleOnboardingModal}
          onClose={() => setDismissedOnboardingEmail(userEmailKey)}
          onSuccess={() => setDismissedOnboardingEmail(userEmailKey)}
          initialStep={3}
          isMandatory={true}
        />
      )}
    </>
  );
}
