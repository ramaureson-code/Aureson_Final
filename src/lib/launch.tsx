import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { parseLaunch, type LaunchInfo } from '../../shared/launch';
import { makeKeyRecord, type KeyRecord } from '../../shared/ownerKey';

const LIVE: LaunchInfo = parseLaunch(null);
const POLL_MS = import.meta.env.DEV && new URLSearchParams(window.location.search).get('flip') ? 1_000 : 30_000;

const T0 = Date.now();
/** Development only (`npm run dev`; removed from the production build): ?launch=coming_soon[&at=ISO][&flip=SECONDS][&ownerkey=KEY] previews the Coming Soon
 *  page without touching the database; flip=6 opens the site 6 seconds after the page loaded, to try the reveal. */
let devKey: Promise<KeyRecord> | null = null;
async function devOverride(): Promise<LaunchInfo | null> {
  if (!import.meta.env.DEV) return null;
  const q = new URLSearchParams(window.location.search); const m = q.get('launch'); if (!m) return null;
  const flip = Number(q.get('flip') || 0); const k = q.get('ownerkey');
  if (k) devKey ??= makeKeyRecord(k, 2000);   // a quick hash, for the preview only
  return parseLaunch({ mode: flip && Date.now() - T0 > flip * 1000 ? 'live' : m, launch_at: q.get('at'), preview: k ? await devKey : null });
}

/** Reads the setting. Throws on any error, so a failed read is never mistaken for "no setting" (which means live). */
async function read(): Promise<LaunchInfo> {
  const dev = await devOverride(); if (dev) return dev;
  const { data, error } = await supabase.from('site_settings').select('value').eq('key', 'launch').maybeSingle();
  if (error) throw error;
  return parseLaunch(data?.value ?? null);
}

/**
 * The launch setting. `ready` is false until it has been read once (the page shows a plain splash until then, so the shop never
 * flashes before "Coming soon"). While the site is hidden it is re-read every 30 seconds and when the tab comes back to the front,
 * so a reveal reaches people who are already on the page; a failed re-read changes nothing (it can never reveal the site by accident).
 * If the very first read fails three times, the site is treated as live (it could not show anything useful anyway).
 */
export function useLaunch() {
  const [state, setState] = useState<{ ready: boolean; info: LaunchInfo }>({ ready: false, info: LIVE });
  const refresh = useCallback(async () => { try { setState({ ready: true, info: await read() }); } catch { /* keep what we have */ } }, []);
  useEffect(() => {
    let stop = false;
    (async () => {
      for (let i = 0; i < 3 && !stop; i++) {
        try { const info = await read(); if (!stop) setState({ ready: true, info }); return; } catch { await new Promise((r) => setTimeout(r, 800)); }
      }
      if (!stop) setState({ ready: true, info: LIVE });
    })();
    return () => { stop = true; };
  }, []);
  const hidden = state.ready && state.info.comingSoon;
  useEffect(() => {
    if (!hidden) return;
    const t = window.setInterval(() => { if (!document.hidden) void refresh(); }, POLL_MS);
    const vis = () => { if (!document.hidden) void refresh(); };
    document.addEventListener('visibilitychange', vis);
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [hidden, refresh]);
  return { ...state, refresh };
}
