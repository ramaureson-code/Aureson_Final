import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Instagram, Mail, MessageCircle, Phone } from 'lucide-react';
import { Stripes } from '../components/Hero';
import { useSite } from '../lib/content';
import { useSeo } from '../lib/seo';
import { countdown, type LaunchInfo } from '../../shared/launch';

const EASE = [0.22, 1, 0.36, 1] as const;
const two = (n: number) => String(n).padStart(2, '0');

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (!active) return; const t = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(t); }, [active]);
  return now;
}

/** "Get notified": the same sign-up the footer uses (double opt-in by email). */
function NotifyForm() {
  const [email, setEmail] = useState(''); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const hp = String(new FormData(e.currentTarget).get('website') || ''); setBusy(true); setMsg(null);
    try {
      const res = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, website: hp, source: 'coming-soon' }) });
      const j = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!res.ok) setMsg({ ok: false, t: j.error || 'Could not sign you up. Please try again.' }); else { setMsg({ ok: true, t: j.message || 'Thank you! Please check your inbox to confirm.' }); setEmail(''); }
    } catch { setMsg({ ok: false, t: 'Network error. Please try again.' }); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="w-full max-w-md" aria-label="Get notified when we open">
      <p className="text-sm font-semibold italic text-ink-600">Be the first to know when we open.</p>
      <div className="mt-3 flex gap-2">
        <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <input type="email" required maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" aria-label="Email address"
          className="min-w-0 flex-1 rounded-full border border-ink/15 bg-white/80 px-5 py-3 text-sm text-ink placeholder:text-ink-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15" />
        <button disabled={busy} className="btn btn-primary !px-6">{busy ? '…' : 'Notify me'}</button>
      </div>
      <p role="status" className={`mt-2 min-h-[1.25rem] text-xs font-medium ${msg?.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg?.t}</p>
    </form>
  );
}

/** The owner's way in: a small box that asks for the owner key (opened by clicking the logo five times, so nothing on the page shows it). */
function OwnerDialog({ onUnlock, onClose }: { onUnlock: (key: string) => Promise<boolean>; onClose: () => void }) {
  const [key, setKey] = useState(''); const [busy, setBusy] = useState(false); const [bad, setBad] = useState(false);
  useEffect(() => { const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc); }, [onClose]);
  const go = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setBad(false); const ok = await onUnlock(key); setBusy(false); if (!ok) { setBad(true); setKey(''); } };
  return (
    <div role="dialog" aria-modal="true" aria-label="Owner access" className="fixed inset-0 z-[90] grid place-items-center bg-ink/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <form onSubmit={go} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-lift">
        <label htmlFor="owner-key" className="font-display text-sm font-bold uppercase tracking-widest text-ink">Owner access</label>
        <input id="owner-key" type="password" autoFocus autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Owner key" className="mt-3 w-full rounded-xl border border-ink/15 px-4 py-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15" />
        <p role="status" className="mt-2 min-h-[1.25rem] text-xs font-medium text-red-600">{bad ? 'That key is not right.' : ''}</p>
        <div className="mt-2 flex justify-end gap-2"><button type="button" onClick={onClose} className="btn btn-ghost btn-sm">Cancel</button><button disabled={busy || !key} className="btn btn-dark btn-sm">{busy ? 'Checking…' : 'Open'}</button></div>
      </form>
    </div>
  );
}

/**
 * The page everyone sees while the site is hidden (Admin → Settings → Launch). It wears the same look as the home page, shows a
 * countdown when a launch date is set, collects emails, and keeps the legal pages and contact details one click away.
 */
export default function ComingSoon({ info, onUnlock }: { info: LaunchInfo; onUnlock?: (key: string) => Promise<boolean> }) {
  const site = useSite();
  const [asking, setAsking] = useState(false); const clicks = useRef<number[]>([]);
  const logoClick = () => { if (!onUnlock) return; const now = Date.now(); clicks.current = [...clicks.current.filter((t) => now - t < 4000), now]; if (clicks.current.length >= 5) { clicks.current = []; setAsking(true); } };
  useSeo({ title: 'Coming soon', description: info.message, noindex: true });
  const now = useNow(info.launchAt !== null);
  const left = info.launchAt !== null ? info.launchAt - now : null;
  const parts = left !== null && left > 0 ? countdown(left) : null;
  const overdue = left !== null && left <= 0;           // the date has passed but the site has not been opened yet
  const words = info.headline.split(' ');
  let hot = words.findIndex((w) => /[.!?]$/.test(w)); if (hot < 0) hot = words.length - 1;
  const tiles: [string, number][] = parts ? [['Days', parts.days], ['Hours', parts.hours], ['Minutes', parts.minutes], ['Seconds', parts.seconds]] : [];

  return (
    <div className="cs">
      <div aria-hidden className="hero5-bg"><span className="hero5-A" /><span className="hero5-floor" /></div>
      <Stripes />
      {asking && onUnlock && <OwnerDialog onUnlock={onUnlock} onClose={() => setAsking(false)} />}
      <span aria-hidden className="hero5-slash hero5-slash-a" />
      <span aria-hidden className="hero5-slash hero5-slash-b" />

      <header className="container-x relative z-10 flex items-center justify-between py-6">
        <div className="flex items-center gap-2.5 sm:ml-16 lg:ml-20" onClick={logoClick}>
          <img src={site.logo} alt="" width={36} height={33} className="h-9 w-auto" />
          <span className="leading-none"><span className="block font-display text-xl font-extrabold tracking-wide text-ink">Aureson</span><span className="block text-xs font-medium text-brand-600">{site.tagline}</span></span>
        </div>
        <div className="flex items-center gap-2">
          {site.instagram && <a href={`https://www.instagram.com/${site.instagram}`} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="btn btn-ghost btn-sm !px-3"><Instagram size={16} /></a>}
          {site.whatsapp && <a href={site.wa('Hi Aureson Apparels, I would like to know when you open.')} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="btn btn-ghost btn-sm !px-3"><MessageCircle size={16} /></a>}
        </div>
      </header>

      <main className="container-x relative z-10 flex flex-1 items-center py-8">
        <div className="max-w-2xl">
          <motion.span initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }} aria-hidden className="hero5-mark"><i /><i /></motion.span>
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.05, ease: EASE }} className="mt-5 text-sm font-bold uppercase tracking-[.24em] text-brand-600">Something new is on its way</motion.p>
          <h1 className="cs-title mt-3">
            {words.map((w, i) => (
              <motion.span key={i} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1 + i * 0.09, ease: EASE }} className={`inline-block pr-[.26em] ${i === hot ? 'text-brand-500' : ''}`}>{w}</motion.span>
            ))}
          </h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3, ease: EASE }} className="hero5-sub mt-6 max-w-lg">{info.message}</motion.p>

          {info.launchAt !== null && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.4, ease: EASE }} className="mt-8">
              {parts ? (
                <div role="timer" aria-label="Time until we open" className="flex flex-wrap gap-3">
                  {tiles.map(([label, n]) => (
                    <div key={label} className="cs-tile"><span className="cs-num" aria-hidden>{two(n)}</span><span className="cs-label">{label}</span><span className="sr-only">{n} {label}</span></div>
                  ))}
                </div>
              ) : overdue ? <p className="cs-soon">We are opening any moment now…</p> : null}
            </motion.div>
          )}

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.5, ease: EASE }} className="mt-9"><NotifyForm /></motion.div>
        </div>
      </main>

      <footer className="container-x relative z-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-6 text-xs text-ink-600">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {site.email && <a href={`mailto:${site.email}`} className="inline-flex items-center gap-1.5 font-medium hover:text-ink"><Mail size={13} /> {site.email}</a>}
          {site.phone && <a href={`tel:${site.phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1.5 font-medium hover:text-ink"><Phone size={13} /> {site.phone}</a>}
          <span>Tiruppur, Tamil Nadu, India</span>
        </div>
        <nav aria-label="Legal" className="flex flex-wrap gap-x-4 gap-y-1 font-medium">
          <Link to="/privacy-policy" className="hover:text-ink">Privacy</Link><Link to="/terms" className="hover:text-ink">Terms</Link>
          <Link to="/shipping-policy" className="hover:text-ink">Shipping</Link><Link to="/returns-policy" className="hover:text-ink">Returns</Link>
        </nav>
      </footer>
    </div>
  );
}

/** The moment the site opens for someone who was watching this page: a full-screen "The wait is over." that slides away. */
export function RevealOverlay() {
  const site = useSite();
  return (
    <motion.div aria-hidden className="pointer-events-none fixed inset-0 z-[120] grid place-items-center bg-ink text-white" initial={{ y: 0 }} animate={{ y: 0 }} exit={{ y: '-100%', transition: { duration: 1, ease: [0.76, 0, 0.24, 1], delay: 0.15 } }}>
      <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, ease: EASE }} className="px-6 text-center">
        <img src={site.logo} alt="" className="mx-auto h-16 w-auto drop-shadow-[0_18px_30px_rgba(229,35,45,.45)]" />
        <p className="mt-6 font-display text-4xl font-black italic leading-none tracking-tight sm:text-6xl">The wait is <span className="text-brand-500">over.</span></p>
        <p className="mt-4 text-sm font-semibold uppercase tracking-[.3em] text-white/70">Welcome to Aureson Apparels</p>
      </motion.div>
    </motion.div>
  );
}
