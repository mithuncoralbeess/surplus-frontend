"use client";

import { ReactNode, useEffect, useRef, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { scrollToTop, scrollToHashOrTop } from "../../lib/scroll";
import { isSlowNetwork } from "../../lib/network";

/**
 * Checks whether an element (or any ancestor up to body) is a genuinely scrollable
 * nested container or explicitly opted out of Lenis.
 */
function shouldPreventLenis(node: unknown): boolean {
  if (typeof document === "undefined") return false;

  if (
    document.body.classList.contains("modal-open") ||
    document.documentElement.classList.contains("modal-open") ||
    document.body.style.overflow === "hidden" ||
    document.documentElement.style.overflow === "hidden"
  ) {
    return true;
  }

  if (!(node instanceof HTMLElement)) return false;

  if (
    node.hasAttribute("data-lenis-prevent") ||
    node.closest("[data-lenis-prevent]") ||
    node.closest('[role="listbox"]') ||
    node.closest('[role="dialog"]') ||
    node.closest('[class*="MenuList"]') ||
    node.closest('[class*="menu-list"]') ||
    node.closest(".iti__dropdown-content")
  ) {
    return true;
  }

  // Allow native scrolling inside genuinely scrollable nested containers (tables, drawers, dropdowns)
  let current: HTMLElement | null = node;
  while (current && current !== document.body && current !== document.documentElement) {
    const style = window.getComputedStyle(current);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") &&
      current.scrollHeight > current.clientHeight + 2
    ) {
      return true;
    }
    current = current.parentElement;
  }

  return false;
}

/**
 * Route Scroll Watcher:
 * Resets scroll position, clears any leaked modal scroll locks, and refreshes
 * Lenis dimensions after every Next.js route transition.
 */
function RouteScrollWatcher() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchString = searchParams?.toString();
  const isFirstRender = useRef(true);

  useEffect(() => {
    const lenis = (window as any).__lenis;

    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (window.location.hash) {
        scrollToHashOrTop({ immediate: true });
      }
      if (lenis && typeof lenis.resize === "function") {
        lenis.resize();
      }
      return;
    }

    // Clear any leaked scroll lock if navigation happened while a modal/drawer was open
    document.body.classList.remove("modal-open");
    document.documentElement.classList.remove("modal-open");
    if (document.body.style.overflow === "hidden") {
      document.body.style.overflow = "";
    }
    if (document.documentElement.style.overflow === "hidden") {
      document.documentElement.style.overflow = "";
    }

    if (lenis) {
      try {
        lenis.start?.();
        lenis.resize?.();
      } catch {
        // Ignore
      }
    }

    scrollToHashOrTop({ immediate: true });

    // Re-sync height after new route content mounts/hydrates
    const rafId = requestAnimationFrame(() => {
      const activeLenis = (window as any).__lenis;
      activeLenis?.resize?.();
    });
    const settleTimer = setTimeout(() => {
      const activeLenis = (window as any).__lenis;
      activeLenis?.resize?.();
    }, 350);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(settleTimer);
    };
  }, [pathname, searchString]);

  return null;
}

export default function LenisProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    const handleGlobalFormSubmit = (e: Event) => {
      const target = e.target as HTMLElement | null;

      if (
        document.body.classList.contains("modal-open") ||
        (target &&
          (target.closest("footer") ||
            target.hasAttribute("data-lenis-prevent") ||
            target.closest("[data-lenis-prevent]") ||
            target.hasAttribute("data-no-scroll-top") ||
            target.closest("[data-no-scroll-top]")))
      ) {
        return;
      }

      requestAnimationFrame(() => {
        scrollToTop({ immediate: false, behavior: "smooth" });
      });
    };

    window.addEventListener("submit", handleGlobalFormSubmit, true);

    // Keep native scrolling for reduced-motion users, coarse touch-only devices, or slow networks
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isCoarseTouchOnly =
      window.matchMedia("(pointer: coarse)").matches &&
      !window.matchMedia("(any-pointer: fine)").matches;

    if (prefersReducedMotion || isCoarseTouchOnly || isSlowNetwork()) {
      return () => {
        window.removeEventListener("submit", handleGlobalFormSubmit, true);
      };
    }

    let lenisInstance: any = null;
    let rafId = 0;
    let resizeRafId = 0;
    let initRafId = 0;
    let resizeObserver: ResizeObserver | null = null;
    let lockObserver: MutationObserver | null = null;
    let isDisposed = false;

    const syncLenisLockState = () => {
      if (!lenisInstance) return;
      const isLocked =
        document.body.classList.contains("modal-open") ||
        document.documentElement.classList.contains("modal-open") ||
        document.body.style.overflow === "hidden" ||
        document.documentElement.style.overflow === "hidden";

      try {
        if (isLocked) {
          lenisInstance.stop();
        } else {
          lenisInstance.start();
          lenisInstance.resize();
        }
      } catch {
        // Ignore
      }
    };

    const scheduleResize = () => {
      if (isDisposed || !lenisInstance || resizeRafId) return;
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        if (!isDisposed && lenisInstance) {
          try {
            lenisInstance.resize();
          } catch {
            // Ignore
          }
        }
      });
    };

    const initLenis = async () => {
      if (isDisposed) return;

      try {
        const { default: Lenis } = await import("lenis");
        if (isDisposed) return;

        lenisInstance = new Lenis({
          lerp: 0.1,
          orientation: "vertical",
          gestureOrientation: "vertical",
          smoothWheel: true,
          syncTouch: false,
          wheelMultiplier: 1.0,
          autoResize: true,
          prevent: shouldPreventLenis,
        });

        (window as any).__lenis = lenisInstance;
        syncLenisLockState();

        const raf = (time: number) => {
          if (isDisposed || !lenisInstance) return;
          lenisInstance.raf(time);
          rafId = requestAnimationFrame(raf);
        };
        rafId = requestAnimationFrame(raf);

        // Keep Lenis scroll limits fresh as dynamic sections, accordions, or images change document height
        if (typeof ResizeObserver !== "undefined" && document.body) {
          resizeObserver = new ResizeObserver(scheduleResize);
          resizeObserver.observe(document.body);
        }

        // Automatically stop/start Lenis when any modal/drawer locks or unlocks body/html scroll
        if (typeof MutationObserver !== "undefined") {
          lockObserver = new MutationObserver(syncLenisLockState);
          lockObserver.observe(document.body, {
            attributes: true,
            attributeFilter: ["style", "class"],
          });
          lockObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ["style", "class"],
          });
        }

        window.addEventListener("load", scheduleResize, { once: true });
      } catch {
        // Fallback cleanly to native browser scrolling
      }
    };

    // Initialize immediately after first paint (never mid-wheel-gesture)
    initRafId = requestAnimationFrame(() => {
      void initLenis();
    });

    return () => {
      isDisposed = true;
      if (initRafId) cancelAnimationFrame(initRafId);
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      window.removeEventListener("submit", handleGlobalFormSubmit, true);
      window.removeEventListener("load", scheduleResize);
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      if (lockObserver) {
        lockObserver.disconnect();
        lockObserver = null;
      }
      if (lenisInstance) {
        try {
          lenisInstance.destroy();
        } catch {
          // Ignore
        }
        lenisInstance = null;
      }
      (window as any).__lenis = null;
    };
  }, []);

  return (
    <>
      <Suspense fallback={null}>
        <RouteScrollWatcher />
      </Suspense>
      {children}
    </>
  );
}

// Backwards compatibility export for SmoothScroll
export { LenisProvider as SmoothScroll };
