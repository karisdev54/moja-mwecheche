import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import "./landing.css";
import AutoRedirect from "@/components/AutoRedirect";
import Brand from "@/components/Brand";
<<<<<<< HEAD
import PlateBadge from "@/components/PlateBadge";
import JobTracker from "@/components/JobTracker";
import { Icon, Tile } from "@/components/AdminUI";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import WhatsAppButton from "@/components/WhatsAppButton";
import { BRAND, DESCRIPTION, SITE, WHATSAPP } from "@/lib/site";
import CookieSettingsButton from "@/components/CookieSettingsButton";

export const metadata: Metadata = { alternates: { canonical: "/" } };
=======
import CookieSettingsButton from "@/components/CookieSettingsButton";
import JsonLd from "@/components/JsonLd";
import WhatsAppButton from "@/components/WhatsAppButton";
import LandingIcon, { type LandingIconName } from "@/components/landing/Icon";
import { DriverBandScene, HeroScene } from "@/components/landing/Art";
import { PHOTOS } from "@/lib/landingImages";
import { BRAND, DESCRIPTION, SITE, WHATSAPP } from "@/lib/site";
>>>>>>> 3a45710 (making very good progress so far)

export const metadata: Metadata = { alternates: { canonical: "/" } };

const SERVICES = ["Airport transfers", "Weddings and events", "Business trips", "Everyday errands"];

const STEPS = [
  {
    title: "Tell us where you are going",
    text: "Choose your task, your pickup place and your destination, and whether you need a driver now or later. The price is shown before you book.",
  },
  {
    title: "A verified driver accepts",
    text: "Drivers near you see your request. You see their name, photo, rating and the plate of the car to look for.",
  },
  {
    title: "Pay, share your code, go",
    text: "Pay with M-Pesa in the app. When your driver arrives, tell them your start code, and the trip begins.",
  },
];

const SAFETY: { icon: LandingIconName; title: string; text: string }[] = [
  { icon: "id", title: "Drivers are checked first", text: "Every driver uploads an ID and a driving licence that our team reviews before they can go online." },
  { icon: "car", title: "Verified vehicles", text: "For drivers who bring a car, we check the logbook, insurance and inspection, and show a green tick beside the plate." },
  { icon: "lock", title: "Only the right driver can start", text: "You get a four-digit start code. The trip only begins when your driver enters it, so you know you are with the right person." },
  { icon: "shield", title: "Help when you need it", text: "A safety button in every trip shares your details and alerts our team. In an emergency, call 999 or 112 first." },
];

const PERKS = ["Keep most of every fare", "Weekly M-Pesa payouts", "Jobs near you, on your schedule", "Build your reputation with ratings"];

const FAQ = [
  {
    q: "How do I pay?",
    a: "In the app, with M-Pesa. After a driver accepts your request, you confirm with an M-Pesa prompt on your phone. Please never pay a driver in cash or outside the app.",
  },
  {
    q: "What does it cost?",
    a: "The price is based on the distance of your trip, and you see it before you request a driver.",
  },
  {
    q: "Can I book for later?",
    a: "Yes. Choose Later and pick a date and time at least one hour ahead. Drivers can accept ahead of time, and yours starts at the booked time.",
  },
  {
    q: "Do I need my own car?",
    a: "No. Choose a driver who brings a car. Or, if you own a verified car, you can have a driver drive yours.",
  },
  {
    q: "How are drivers checked?",
    a: "Every driver uploads an ID and a driving licence that our team reviews before they can go online. Drivers who bring a car also have their vehicle documents checked, and a green tick shows beside a verified plate.",
  },
  {
    q: "What if my driver is late?",
    a: "If your driver has not arrived within the time shown in the app after your booked time, you can cancel for a full refund.",
  },
];

export default function Home() {
  return (
    <main id="main" className="landing">
      <a href="#how" className="l-skip">
        Skip to content
      </a>
      <AutoRedirect />
<<<<<<< HEAD
            <JsonLd
=======
      <JsonLd
>>>>>>> 3a45710 (making very good progress so far)
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: BRAND,
          url: SITE,
          logo: `${SITE}/icon-192.png`,
          description: DESCRIPTION,
          areaServed: { "@type": "City", name: "Nairobi" },
          ...(WHATSAPP
            ? { contactPoint: { "@type": "ContactPoint", contactType: "customer support", telephone: `+${WHATSAPP}`, availableLanguage: ["en", "sw"] } }
            : {}),
        }}
      />
<<<<<<< HEAD
      <section className="relative overflow-hidden px-4 pt-5 pb-16">
        <div className="aurora pointer-events-none" />
        <div className="relative z-10 max-w-2xl mx-auto">
          <header className="flex items-center justify-between">
            <Brand />
            <Link href="/login" className="glass inline-flex items-center rounded-full px-4 py-2 text-sm font-bold active:scale-95">
              Log in
            </Link>
          </header>

          <div className="stagger text-center pt-12 space-y-5">
            <div>
              <span className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold">
                <span className="text-indigo-600">
                  <Icon name="bolt" className="w-3.5 h-3.5" />
                </span>
                Hire a driver in minutes
              </span>
=======

      <header className="l-header">
        <div className="l-wrap l-header-in">
          <Brand />
          <nav aria-label="Main" style={{ display: "flex", alignItems: "center", gap: "1.75rem" }}>
            <div className="l-nav">
              <a href="#how">How it works</a>
              <a href="#safety">Safety</a>
              <a href="#drivers">For drivers</a>
              <a href="#faq">Questions</a>
>>>>>>> 3a45710 (making very good progress so far)
            </div>
            <Link href="/login" className="l-login">
              Log in
              <LandingIcon name="arrow" size={16} />
            </Link>
          </nav>
        </div>
      </header>

      <section className="l-hero">
        <div className="l-wrap l-hero-grid">
          <div>
            <span className="l-kicker">
              <span className="l-kicker-dot">
                <LandingIcon name="bolt" size={14} />
              </span>
              Nairobi&apos;s on-demand driver network
            </span>
            <h1 className="l-h1">
              Hire a <span className="l-grad">trusted driver</span> in Nairobi
            </h1>
            <p className="l-lead">
              Book a verified driver for the airport, a wedding, a business trip or a busy day across town. Now or later, in a few taps.
            </p>
            <div className="l-cta-row">
              <Link href="/login?mode=signup&role=customer" className="l-btn l-btn-primary">
                <LandingIcon name="car" />
                Hire a driver
                <LandingIcon name="arrow" />
              </Link>
              <Link href="/login?mode=signup&role=driver" className="l-btn l-btn-ghost">
                Become a driver
              </Link>
            </div>
            <ul className="l-trust">
              <li>
                <LandingIcon name="check" size={18} />
                Price shown before you book
              </li>
              <li>
                <LandingIcon name="check" size={18} />
                Pay with M-Pesa in the app
              </li>
              <li>
                <LandingIcon name="check" size={18} />
                Book now or later
              </li>
            </ul>
          </div>

          <div className="l-visual">
            <div className="l-scene">
              {PHOTOS.hero ? (
                <div className="l-photo">
                  <Image
                    src={PHOTOS.hero}
                    alt="A KEY AND GO driver welcoming a passenger beside a car in Nairobi"
                    fill
                    priority
                    sizes="(max-width: 1024px) 92vw, 560px"
                    style={{ objectFit: "cover" }}
                  />
                </div>
              ) : (
                <HeroScene />
              )}

              <div className="l-card l-card-pay l-bob">
                <span className="l-ico" style={{ width: "2.25rem", height: "2.25rem", borderRadius: "0.8rem" }}>
                  <LandingIcon name="wallet" size={18} />
                </span>
                <span>
                  <small>Payment</small>
                  <strong>M-Pesa secured</strong>
                </span>
              </div>

              <div className="l-card l-card-driver">
                <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
                  <span className="l-avatar">JM</span>
                  <span style={{ minWidth: 0 }}>
                    <small>Your driver</small>
                    <strong>James M.</strong>
                  </span>
                  <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "0.25rem", fontWeight: 800 }}>
                    <LandingIcon name="star" size={15} className="l-star" />
                    4.9
                  </span>
                </div>
                <div className="l-card-sep">
                  <span>8 min away</span>
                  <span className="l-plate">KDA 123A</span>
                </div>
              </div>
            </div>
            <p className="l-caption">{PHOTOS.hero ? "An example of a booking" : "Illustration. The driver and plate are an example."}</p>
          </div>
        </div>
      </section>

      <section aria-label="What you can book" className="l-strip">
        <div className="l-wrap l-strip-in">
          <p className="l-strip-label">Made for your day</p>
          {SERVICES.map((s) => (
            <div key={s} className="l-strip-item">
              {s}
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="l-section">
        <div className="l-wrap l-how">
          <div>
            <p className="l-eyebrow">Simple by design</p>
            <h2 className="l-h2">From request to road in three steps.</h2>
            <p className="l-lead">No phone calls, no guessing the price, and no wondering who is coming. Everything stays in one place.</p>
            <ol className="l-steps">
              {STEPS.map((s, i) => (
                <li key={s.title} className="l-step">
                  <span className="l-step-n">{i + 1}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="l-preview" aria-hidden="true">
            <div className="l-preview-bar" />
            <div className="l-preview-body">
              <div className="l-row">
                <strong>Airport transfer</strong>
                <span className="l-chip">Accepted</span>
              </div>
              <ol className="l-track">
                <li className="on">Requested</li>
                <li className="on">Accepted</li>
                <li className="on">Paid</li>
                <li>On trip</li>
              </ol>
              <div className="l-box">
                <small>Your driver</small>
                <div className="l-row">
                  <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
                    <span className="l-avatar">JM</span>
                    <strong>James M.</strong>
                  </div>
                  <span className="l-plate">KDA 123A</span>
                </div>
              </div>
              <div className="l-box">
                <small>Your start code</small>
                <div className="l-code">
                  <span>4</span>
                  <span>8</span>
                  <span>2</span>
                  <span>7</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="safety" className="l-section" style={{ paddingTop: 0 }}>
        <div className="l-wrap">
          <div className="l-safety">
            <div className="l-safety-intro">
              <span className="l-badge">
                <LandingIcon name="shield" size={24} />
              </span>
              <p className="l-eyebrow" style={{ marginTop: "2.5rem" }}>
                Safety, not shortcuts
              </p>
              <h2 className="l-h2" style={{ color: "#fff" }}>
                Trust is built into every trip.
              </h2>
              <p>From the person behind the wheel to the way you pay, every detail is visible and checked.</p>
            </div>
            <div className="l-safety-list">
              {SAFETY.map((s) => (
                <div key={s.title} className="l-safety-item">
                  <span className="l-ico">
                    <LandingIcon name={s.icon} size={22} />
                  </span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="drivers" className="l-section" style={{ paddingTop: 0 }}>
        <div className="l-wrap">
          <div className="l-driver">
            <div>
              <p className="l-eyebrow">Drive on your terms</p>
              <h2 className="l-h2">Turn your time behind the wheel into income.</h2>
              <ul className="l-perks">
                {PERKS.map((p) => (
                  <li key={p}>
                    <LandingIcon name="check" size={18} />
                    {p}
                  </li>
                ))}
              </ul>
              <Link href="/login?mode=signup&role=driver" className="l-btn l-btn-light">
                Start driving
                <LandingIcon name="arrow" />
              </Link>
            </div>
            {PHOTOS.drivers ? (
              <div className="l-driver-photo">
                <Image src={PHOTOS.drivers} alt="A KEY AND GO driver at the wheel" fill sizes="(max-width: 900px) 90vw, 420px" style={{ objectFit: "cover" }} />
              </div>
            ) : (
              <div className="l-driver-art">
                <DriverBandScene />
              </div>
            )}
          </div>
        </div>
      </section>

      <section id="faq" className="l-section" style={{ paddingTop: 0 }}>
        <div className="l-wrap">
          <div className="l-center">
            <p className="l-eyebrow">Good to know</p>
            <h2 className="l-h2">Questions, answered.</h2>
          </div>
          <div className="l-faq">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="l-section" style={{ paddingTop: 0 }}>
        <div className="l-wrap">
          <div className="l-final">
            <h2 className="l-h2" style={{ marginTop: 0 }}>
              Ready when you are.
            </h2>
            <p className="l-lead" style={{ marginInline: "auto" }}>
              Create your free account and book your first driver in minutes.
            </p>
            <div className="l-cta-row">
              <Link href="/login?mode=signup&role=customer" className="l-btn l-btn-primary">
                <LandingIcon name="car" />
                Hire a driver
              </Link>
              <Link href="/login" className="l-btn l-btn-ghost">
                Log in
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="l-footer">
        <div className="l-wrap l-footer-in">
          <Brand size={34} />
          <p>Verified drivers. Secure payments. Easier days.</p>
          <div className="l-footer-links">
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/privacy#cookies">Cookies</Link>
            <Link href="/login">Log in</Link>
            <CookieSettingsButton className="l-footer-btn" />
          </div>
        </div>
<<<<<<< HEAD
        <p className="text-sm text-gray-700 space-x-4">
          <Link href="/terms" className="btn-shine inline-flex items-center justify-center gap-2 bg-white text-indigo-800 font-bold rounded-2xl px-6 py-3.5 active:scale-95">Terms</Link>
          <Link href="/privacy" className="btn-shine inline-flex items-center justify-center gap-2 bg-white text-indigo-800 font-bold rounded-2xl px-6 py-3.5 active:scale-95">Privacy</Link>
        </p>
        <WhatsAppButton />
        <CookieSettingsButton />
=======
>>>>>>> 3a45710 (making very good progress so far)
      </footer>

      <WhatsAppButton />
    </main>
  );
}