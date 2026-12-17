"use client";

import { useState, useEffect } from 'react';
import {
  NetworkTier,
  getNavigatorConnection,
  getNetworkTier,
} from '../lib/network';

export interface NetworkQualityState {
  tier: NetworkTier;
  isSlow: boolean;
  isConstrained: boolean;
  saveData: boolean;
}

const DEFAULT_STATE: NetworkQualityState = {
  tier: 'fast',
  isSlow: false,
  isConstrained: false,
  saveData: false,
};

function readNetworkState(): NetworkQualityState {
  const conn = getNavigatorConnection();
  const tier = getNetworkTier();
  return {
    tier,
    isSlow: tier === 'slow',
    isConstrained: tier === 'slow' || tier === 'medium',
    saveData: Boolean(conn?.saveData),
  };
}

/**
 * Subscribes to live browser network speed changes (4G -> 3G -> 2G / Save-Data).
 * Safe for SSR (hydrates deterministically from default 'fast', then updates immediately on mount).
 */
export function useNetworkQuality(): NetworkQualityState {
  const [state, setState] = useState<NetworkQualityState>(DEFAULT_STATE);

  useEffect(() => {
    const update = () => {
      const next = readNetworkState();
      setState((prev) =>
        prev.tier === next.tier && prev.saveData === next.saveData ? prev : next
      );
    };

    update();

    const conn = getNavigatorConnection();
    if (conn?.addEventListener) {
      conn.addEventListener('change', update);
      return () => {
        conn.removeEventListener?.('change', update);
      };
    }
  }, []);

  return state;
}
