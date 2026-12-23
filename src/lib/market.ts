import { useEffect, useRef, useState } from 'react';
import type { Asset, LiveQuote } from './supabase';

/**
 * Simulated live market engine: random-walks prices off each asset's
 * base_price and pushes tick updates every second. Purely client-side.
 */
export function useMarket(assets: Asset[]) {
  const [quotes, setQuotes] = useState<LiveQuote[]>([]);
  const seedRef = useRef<Map<string, number[]>>(new Map());

  useEffect(() => {
    const seeds = new Map<string, number[]>();
    assets.forEach((a) => {
      const seed: number[] = [];
      let p = a.base_price * (1 + (Math.random() - 0.5) * 0.02);
      for (let i = 0; i < 30; i++) {
        p *= 1 + (Math.random() - 0.5) * 0.004;
        seed.push(p);
      }
      seeds.set(a.id, seed);
    });
    seedRef.current = seeds;

    const build = (): LiveQuote[] =>
      assets.map((a) => {
        const series = seedRef.current.get(a.id) ?? [];
        const price = series[series.length - 1] ?? a.base_price;
        const open = series[0] ?? a.base_price;
        return {
          ...a,
          price,
          open,
          changePct: open ? ((price - open) / open) * 100 : 0,
          sparkline: [...series],
        };
      });

    setQuotes(build());
    const iv = setInterval(() => {
      seedRef.current.forEach((series, id) => {
        const asset = assets.find((a) => a.id === id);
        if (!asset) return;
        const vol =
          asset.asset_class === 'crypto' ? 0.0035 : asset.asset_class === 'forex' ? 0.0006 : 0.0018;
        const last = series[series.length - 1];
        series.push(last * (1 + (Math.random() - 0.5) * 2 * vol));
        if (series.length > 30) series.shift();
      });
      setQuotes(build());
    }, 1200);

    return () => clearInterval(iv);
  }, [assets]);

  return quotes;
}

export function priceOf(quotes: LiveQuote[], assetId: string): number | null {
  return quotes.find((q) => q.id === assetId)?.price ?? null;
}

export function fmtMoney(n: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(n);
}

export function fmtPrice(n: number): string {
  return n >= 1000
    ? n.toLocaleString('en-US', { maximumFractionDigits: 2 })
    : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
}
