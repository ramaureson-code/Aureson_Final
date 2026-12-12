import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { DEFAULT_SHIPPING, type ShippingConfig } from '../../../shared/shipping';
import { DEFAULT_HEADLINE, DEFAULT_MESSAGE, type LaunchSetting } from '../../../shared/launch';
import { makeKeyRecord, MIN_KEY_LENGTH, parseKeyRecord, type KeyRecord } from '../../../shared/ownerKey';
import { forgetOwnerKey, rememberOwnerKey } from '../../lib/ownerUnlock';


const pad = (n: number) => String(n).padStart(2, '0');
/** An ISO date-time as the value of a <input type="datetime-local"> (this computer's own time zone). */
const toLocal = (iso?: string | null) => { if (!iso) return ''; const d = new Date(iso); return Number.isNaN(+d) ? '' : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fromLocal = (s: string) => { if (!s) return null; const d = new Date(s); return Number.isNaN(+d) ? null : d.toISOString(); };

/** Coming soon / Live switch, the countdown date and the wording of the Coming Soon page (see shared/launch.ts). */
function LaunchSection({ onMsg }: { onMsg: (m: string) => void }) {
  const [mode, setMode] = useState<'live' | 'coming_soon'>('live'); const [at, setAt] = useState(''); const [headline, setHeadline] = useState(''); const [message, setMessage] = useState('');
  const [loaded, setLoaded] = useState(false); const [busy, setBusy] = useState(false); const [loadErr, setLoadErr] = useState(false);
  const [preview, setPreview] = useState<KeyRecord | null>(null); const [newKey, setNewKey] = useState('');
  useEffect(() => {
    supabase.from('site_settings').select('value').eq('key', 'launch').maybeSingle().then(({ data, error }) => {
      if (error) { setLoadErr(true); return; }
      const v = (data?.value ?? {}) as LaunchSetting;
      setMode(v.mode === 'coming_soon' ? 'coming_soon' : 'live'); setAt(toLocal(v.launch_at)); setHeadline(v.headline ?? ''); setMessage(v.message ?? ''); setPreview(parseKeyRecord(v.preview)); setLoaded(true);
    });
  }, []);
  /** Writes the whole setting (the owner key's record is always carried along, so saving the wording never loses it). */
  const write = async (next: 'live' | 'coming_soon', key: KeyRecord | null): Promise<boolean> => {
    setBusy(true);
    const value: LaunchSetting = { mode: next, launch_at: fromLocal(at), headline: headline.trim(), message: message.trim(), preview: key };
    const { error } = await supabase.from('site_settings').upsert({ key: 'launch', value });
    setBusy(false);
    if (error) { onMsg('Save failed (admin permission required).'); return false; }
    setMode(next); setPreview(key); return true;
  };
  const persist = async (next: 'live' | 'coming_soon') => { if (await write(next, preview)) onMsg(next === 'live' ? 'The site is LIVE ✓' : 'Coming soon is ON ✓'); };
  const saveKey = async () => {
    const k = newKey.trim();
    if (k.length < MIN_KEY_LENGTH) { onMsg(`The key needs at least ${MIN_KEY_LENGTH} characters.`); return; }
    const rec = await makeKeyRecord(k);
    if (await write(mode, rec)) { rememberOwnerKey(k); setNewKey(''); onMsg('Owner key saved ✓ This browser stays unlocked. Keep the key somewhere safe: it cannot be shown again.'); }
  };
  const removeKey = async () => { if (confirm('Remove the owner key? Then any signed-in admin can see the site while Coming soon is on.') && await write(mode, null)) { forgetOwnerKey(); onMsg('Owner key removed.'); } };
  const hidden = mode === 'coming_soon';
  return (
    <section className={`space-y-4 rounded-2xl border-2 p-5 ${hidden ? 'border-amber-400 bg-amber-50' : 'border-emerald-300 bg-emerald-50'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">Launch: Coming soon or Live</h2>
        <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${hidden ? 'bg-amber-400 text-ink' : 'bg-emerald-600 text-white'}`}>{loadErr ? 'Unknown' : hidden ? 'Coming soon is ON' : 'Site is LIVE'}</span>
      </div>
      <p className="text-sm text-ink-600">{hidden
        ? 'Visitors see only the Coming Soon page. Orders are blocked. You stay able to see the whole site because you are signed in as admin (staff sign-in: /staff-login).'
        : 'The whole shop is open to everyone. Switch Coming soon on to hide it behind the Coming Soon page.'}</p>
      {loadErr && <p role="alert" className="text-sm text-red-700">Could not read the current setting. Reload the page before changing anything.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="launch-at">Launch date and time (optional countdown)</label>
          <div className="flex gap-2"><input id="launch-at" type="datetime-local" className="field" value={at} onChange={(e) => setAt(e.target.value)} />
            {at && <button type="button" className="text-xs font-semibold text-brand-600" onClick={() => setAt('')}>Clear</button>}</div>
          <p className="mt-1 text-xs text-ink-500">Shown as a countdown. It does NOT open the site by itself: you press the Reveal button.</p></div>
        <div><label className="label" htmlFor="launch-headline">Headline (optional)</label><input id="launch-headline" className="field" maxLength={60} placeholder={DEFAULT_HEADLINE} value={headline} onChange={(e) => setHeadline(e.target.value)} /></div>
        <div className="rounded-xl border border-ink/10 bg-white/70 p-3 sm:col-span-2">
          <p className="text-sm font-semibold">Owner key {preview ? <span className="ml-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">Set</span> : <span className="ml-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold uppercase">Not set</span>}</p>
          <p className="mt-1 text-xs text-ink-600">{preview
            ? 'While Coming soon is ON, only someone who types this key sees the site. A person who has your admin login but not the key sees only the Coming Soon page (they cannot even reach the sign-in page). To type it: on the Coming Soon page click the logo 5 times quickly.'
            : 'Not set: while Coming soon is ON, anyone who can sign in as admin can still see the whole site. Set a secret key so that only you can.'}</p>
          <div className="mt-2 flex flex-wrap gap-2"><input type="password" autoComplete="new-password" aria-label="New owner key" className="field !w-64 !py-2" placeholder={`New key (${MIN_KEY_LENGTH}+ characters)`} value={newKey} onChange={(e) => setNewKey(e.target.value)} />
            <button type="button" className="btn btn-dark btn-sm" disabled={!loaded || busy || !newKey} onClick={saveKey}>{preview ? 'Change key' : 'Set key'}</button>
            {preview && <button type="button" className="text-xs font-semibold text-brand-600" disabled={busy} onClick={removeKey}>Remove key</button>}</div>
        </div>
        <div className="sm:col-span-2"><label className="label" htmlFor="launch-message">Message (optional)</label><textarea id="launch-message" rows={2} className="field" maxLength={240} placeholder={DEFAULT_MESSAGE} value={message} onChange={(e) => setMessage(e.target.value)} /></div>
      </div>
      <div className="flex flex-wrap gap-3">
        <button className="btn btn-ghost btn-sm" disabled={!loaded || busy} onClick={() => persist(mode)}>Save wording and date</button>
        {hidden
          ? <button className="btn btn-primary btn-sm" disabled={!loaded || busy} onClick={() => { if (confirm('Reveal the site to everyone now?')) persist('live'); }}>Reveal the site now</button>
          : <button className="btn btn-dark btn-sm" disabled={!loaded || busy} onClick={() => { if (confirm(preview ? 'Hide the whole site behind the Coming Soon page? From now on only the owner key opens it.' : 'No owner key is set, so anyone with an admin login can still see the site. Hide it anyway?')) persist('coming_soon'); }}>Turn Coming soon on</button>}
      </div>
    </section>
  );
}

export default function AdminSettings() {
  const [ship, setShip] = useState<ShippingConfig>(DEFAULT_SHIPPING);
  const [ann, setAnn] = useState({ text: '', enabled: true }); const [msg, setMsg] = useState('');
  useEffect(() => { supabase.from('site_settings').select('key,value').then(({ data }) => { data?.forEach((r) => { if (r.key === 'shipping') setShip({ ...DEFAULT_SHIPPING, ...r.value }); if (r.key === 'announcement') setAnn(r.value); }); }); }, []);
  const save = async (key: string, value: unknown) => {
    const { error } = await supabase.from('site_settings').upsert({ key, value });
    setMsg(error ? 'Save failed (admin permission required).' : 'Saved ✓');
  };
  const num = (k: keyof ShippingConfig) => (e: React.ChangeEvent<HTMLInputElement>) => setShip({ ...ship, [k]: Math.max(0, Number(e.target.value)) });
  return (
    <div className="max-w-2xl space-y-8"><h1 className="h-display text-3xl">Settings</h1><p role="status" className="text-sm text-brand-600">{msg}</p>
      <LaunchSection onMsg={setMsg} />
      <section className="glass space-y-3 rounded-2xl p-5"><h2 className="font-display font-semibold">Shipping rates (₹)</h2>
        <div className="grid gap-3 sm:grid-cols-3"><div><label className="label" htmlFor="adminsettings-f1">Tamil Nadu per kg</label><input id="adminsettings-f1" type="number" className="field" value={ship.tn_per_kg} onChange={num('tn_per_kg')} /></div>
          <div><label className="label" htmlFor="adminsettings-f2">India per slab</label><input id="adminsettings-f2" type="number" className="field" value={ship.india_per_slab} onChange={num('india_per_slab')} /></div>
          <div><label className="label" htmlFor="adminsettings-f3">Tees per slab</label><input id="adminsettings-f3" type="number" min={1} className="field" value={ship.india_slab_qty} onChange={num('india_slab_qty')} /></div></div>
        <button className="btn btn-primary btn-sm" onClick={() => save('shipping', ship)}>Save shipping</button></section>
      <section className="glass space-y-3 rounded-2xl p-5"><h2 className="font-display font-semibold">Announcement bar</h2>
        <input id="announcement-text" aria-label="Announcement text" className="field" value={ann.text} maxLength={160} onChange={(e) => setAnn({ ...ann, text: e.target.value })} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ann.enabled} onChange={(e) => setAnn({ ...ann, enabled: e.target.checked })} /> Show on site</label>
        <button className="btn btn-primary btn-sm" onClick={() => save('announcement', ann)}>Save announcement</button></section>
    </div>
  );
}
