import { lazy, Suspense, useEffect, useRef } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Header from './components/Header';
import Footer from './components/Footer';
import WhatsAppButton from './components/WhatsAppButton';
import { ConfigNotice, RequireAdmin, RequireAuth, Spinner } from './components/ui';
import { fetchSetting } from './lib/api';
import Intro from './components/Intro';
import Analytics from './lib/analytics';
import { useSeo, type SeoProps } from './lib/seo';
import { RouteCurtain, ScrollProgress } from './components/PageChrome';
import { startSmooth, stopSmooth, toTop } from './lib/smooth';
import { useState } from 'react';
import { useAuth } from './lib/auth';
import { useLaunch } from './lib/launch';
import { isOpenPath } from '../shared/launch';
import { useOwnerUnlock } from './lib/ownerUnlock';
import ComingSoon, { RevealOverlay } from './pages/ComingSoon';

import Home from './pages/Home';
const Shop = lazy(() => import('./pages/Shop'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const CustomTshirts = lazy(() => import('./pages/CustomTshirts'));
const Services = lazy(() => import('./pages/Services'));
const BulkEnquiry = lazy(() => import('./pages/BulkEnquiry'));
const Reviews = lazy(() => import('./pages/Reviews'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Faq = lazy(() => import('./pages/Faq'));
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const OrderSuccess = lazy(() => import('./pages/OrderSuccess'));
const Account = lazy(() => import('./pages/Account'));
const Orders = lazy(() => import('./pages/Orders'));
const AuthPages = lazy(() => import('./pages/AuthPages'));
const Policies = lazy(() => import('./pages/Policies'));
const WishlistPage = lazy(() => import('./pages/WishlistPage'));
const Invoice = lazy(() => import('./pages/Invoice'));
const NewsletterStatus = lazy(() => import('./pages/NewsletterStatus'));
const NotFound = lazy(() => import('./pages/NotFound'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));

// Pages without their own SEO block get a title here (so the tab never shows the previous page's title).
const ROUTE_SEO: Record<string, SeoProps> = {
  '/about': { title: 'About us', description: 'Aureson Apparels is a Tiruppur knitwear maker: quality tees, gym wear and custom team apparel.' },
  '/contact': { title: 'Contact us', description: 'Talk to Aureson Apparels in Tiruppur: call, WhatsApp or send an enquiry for custom and bulk orders.' },
  '/faq': { title: 'FAQs', description: 'Answers about ordering, custom printing, bulk orders, shipping, returns and payments at Aureson Apparels.' },
  '/reviews': { title: 'Customer reviews', description: 'What customers say about Aureson Apparels T-shirts, gym wear and custom orders.' },
  '/custom-tshirts': { title: 'Custom T-shirts', description: 'Custom printed and embroidered T-shirts for teams, schools and brands. Upload your design and get a quotation on WhatsApp.' },
  '/services': { title: 'Services', description: 'Custom printing and embroidery, bulk orders, ready-stock gym wear and delivery across India from Tiruppur.' },
  '/shipping-policy': { title: 'Shipping policy', description: 'How and when Aureson Apparels delivers across India.' }, '/returns-policy': { title: 'Returns & refunds', description: 'Returns, exchanges and refunds at Aureson Apparels.' },
  '/privacy-policy': { title: 'Privacy policy', description: 'How Aureson Apparels collects, uses and protects your information.' }, '/terms': { title: 'Terms & conditions', description: 'The terms for using the Aureson Apparels website and buying from us.' }, '/cookies': { title: 'Cookies policy', description: 'How the Aureson Apparels website uses cookies.' },
  '/cart': { title: 'Your cart', noindex: true }, '/account': { title: 'My account', noindex: true }, '/orders': { title: 'Orders & tracking', noindex: true },
  '/login': { title: 'Sign in', noindex: true }, '/register': { title: 'Create account', noindex: true }, '/forgot-password': { title: 'Reset password', noindex: true }, '/reset-password': { title: 'Reset password', noindex: true }, '/staff-login': { title: 'Staff login', noindex: true },
};
function SeoFor(p: SeoProps) { useSeo(p); return null; }
function RouteSeo() {
  const { pathname } = useLocation(); const p = ROUTE_SEO[pathname];
  return p ? <SeoFor key={pathname} {...p} path={pathname} /> : null;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { toTop(); }, [pathname]);
  return null;
}

function Announcement() {
  const [text, setText] = useState<string | null>('Bulk orders from just 30 pcs · Delivery across India · Custom printing & embroidery');
  useEffect(() => {
    fetchSetting<{ text: string; enabled: boolean }>('announcement').then((v) => { if (v) setText(v.enabled ? v.text : null); }).catch(() => undefined);
  }, []);
  if (!text) return null;
  return (
    <div className="announce relative overflow-hidden bg-ink py-2.5 text-center text-[11px] font-semibold uppercase tracking-[.26em] text-white/90 sm:text-xs">
      <span className="sheen-loop relative flex items-center justify-center gap-4 px-4"><i aria-hidden className="announce-dash" />{text}<i aria-hidden className="announce-dash" /></span>
    </div>
  );
}

/** The whole shop. `minimal` (site hidden, a page that stays open) drops the menu, header and footer; `preview` (site hidden, an admin is looking) adds a reminder. */
function Site({ minimal = false, preview = false, onLock }: { minimal?: boolean; preview?: boolean; onLock?: () => void }) {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');
  const chrome = !isAdmin && !minimal;
  useEffect(() => { if (isAdmin) stopSmooth(); else startSmooth(); return () => stopSmooth(); }, [isAdmin]);
  return (
    <div className="flex min-h-app flex-col">
      {chrome && <Intro />}
      <Analytics />
      <ScrollProgress />
      {chrome && <RouteCurtain routeKey={location.pathname} />}
      <ScrollToTop />
      <RouteSeo />
      {minimal && !isAdmin && <MinimalBar />}
      {preview && !isAdmin && <PreviewBanner onLock={onLock} />}
      {chrome && <Announcement />}
      {chrome && <Header />}
      {chrome && <ConfigNotice />}
      <main className="flex-1">
        {/* Route change: silver curtain wipe (RouteCurtain) + content rise. Opacity/transform only, so no layout shift. */}
          <motion.div key={isAdmin ? 'admin' : location.pathname}
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}>
            <Suspense fallback={<Spinner />}>
              <Routes location={location}>
                <Route path="/" element={<Home />} />
                <Route path="/shop" element={<Shop />} />
                <Route path="/shop/:category" element={<Shop />} />
                <Route path="/product/:slug" element={<ProductDetail />} />
                <Route path="/custom-tshirts" element={<CustomTshirts />} />
                <Route path="/services" element={<Services />} />
                <Route path="/bulk-enquiry" element={<BulkEnquiry />} />
                <Route path="/reviews" element={<Reviews />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/faq" element={<Faq />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
                <Route path="/order-success/:id" element={<RequireAuth><OrderSuccess /></RequireAuth>} />
                <Route path="/account" element={<RequireAuth><Account /></RequireAuth>} />
                <Route path="/orders" element={<RequireAuth><Orders /></RequireAuth>} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/invoice/:id" element={<RequireAuth><Invoice /></RequireAuth>} />
                <Route path="/newsletter" element={<NewsletterStatus />} />
                <Route path="/login" element={<AuthPages mode="login" />} />
                <Route path="/register" element={<AuthPages mode="register" />} />
                <Route path="/forgot-password" element={<AuthPages mode="forgot" />} />
                <Route path="/reset-password" element={<AuthPages mode="reset" />} />
                <Route path="/staff-login" element={<AuthPages mode="staff" />} />
                <Route path="/shipping-policy" element={<Policies kind="shipping" />} />
                <Route path="/returns-policy" element={<Policies kind="returns" />} />
                <Route path="/privacy-policy" element={<Policies kind="privacy" />} />
                <Route path="/terms" element={<Policies kind="terms" />} />
                <Route path="/cookies" element={<Policies kind="cookies" />} />
                <Route path="/admin/*" element={<RequireAdmin><AdminLayout /></RequireAdmin>} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </motion.div>
      </main>
      {chrome && <Footer />}
      {chrome && <WhatsAppButton />}
    </div>
  );
}

/** Slim top bar for the pages that stay open while the site is hidden (legal pages, staff sign-in). */
function MinimalBar() {
  return (
    <div className="container-x flex items-center justify-between py-4">
      <Link to="/" className="flex items-center gap-2"><img src="/logo-mark.png" alt="" className="h-8 w-auto" /><span className="font-display text-lg font-extrabold text-ink">Aureson</span></Link>
      <Link to="/" className="text-sm font-semibold text-brand-600 hover:underline">Back</Link>
    </div>
  );
}

/** Shown to a signed-in admin while the site is hidden from everyone else. */
function PreviewBanner({ onLock }: { onLock?: () => void }) {
  return (
    <div role="status" className="fixed bottom-4 left-4 z-[60] flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-white shadow-lift">
      <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-amber-400" aria-hidden />
      <span>Coming soon is ON. Visitors cannot see this site.</span>
      <Link to="/admin/settings" className="shrink-0 rounded-full bg-white/15 px-3 py-1 hover:bg-white/25">Change</Link>
      {onLock && <button type="button" onClick={onLock} className="shrink-0 rounded-full bg-white/15 px-3 py-1 hover:bg-white/25">Lock this browser</button>}
    </div>
  );
}

/** Plain splash while the launch setting is being read, so the shop never flashes before the Coming Soon page. */
function Splash() {
  return <div className="grid min-h-app place-items-center bg-pearl"><img src="/logo-mark.png" alt="" className="h-14 w-auto animate-pulse" /></div>;
}

/**
 * Coming-soon gate (see shared/launch.ts and shared/ownerKey.ts). While the launch setting says coming_soon, visitors see only ComingSoon
 * (the legal pages stay open). Who sees the site anyway: with an owner key set, only a browser that typed the key (an admin login alone
 * is NOT enough); with no key set, any signed-in admin. When the site opens, a visitor who was on the Coming Soon page gets a short reveal.
 */
export default function App() {
  const { pathname } = useLocation();
  const launch = useLaunch();
  const { isAdmin: staff, loading: authLoading } = useAuth();
  const keyRec = launch.info.preview;
  const owner = useOwnerUnlock(keyRec);
  const hidden = launch.ready && launch.info.comingSoon;
  const canSee = !hidden || (keyRec ? owner.state === 'yes' : staff);
  const locked = hidden && !canSee;
  const sawLocked = useRef(false);
  const [reveal, setReveal] = useState(false);
  useEffect(() => {
    if (!launch.ready) return;
    if (locked) { sawLocked.current = true; return; }
    if (sawLocked.current && !launch.info.comingSoon) {
      sawLocked.current = false;
      try { sessionStorage.setItem('aur.intro', '1'); } catch { /* storage blocked */ }   // the reveal replaces the brand intro
      setReveal(true); const t = window.setTimeout(() => setReveal(false), 2200); return () => window.clearTimeout(t);
    }
  }, [launch.ready, locked, launch.info.comingSoon]);

  if (!launch.ready || (hidden && (keyRec ? owner.state === 'checking' : authLoading))) return <Splash />;
  if (locked && !isOpenPath(pathname, !!keyRec)) return <ComingSoon info={launch.info} onUnlock={keyRec ? owner.unlock : undefined} />;
  return (
    <>
      <Site minimal={locked} preview={hidden && canSee} onLock={hidden && keyRec ? owner.lock : undefined} />
      <AnimatePresence>{reveal && <RevealOverlay key="reveal" />}</AnimatePresence>
    </>
  );
}
