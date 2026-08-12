"use client";

import { useEffect, useMemo, useState } from "react";

const formatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const SOCIALS = [
  { label: "Instagram", href: "https://instagram.com/yourhandle" },
  { label: "YouTube", href: "https://youtube.com/@yourchannel" },
] as const;

function Clock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const parts = useMemo(() => {
    const formatted = formatter.format(now);
    const match = formatted.match(/^(\d{1,2}):(\d{2})\s?(am|pm)$/i);
    if (!match) return { hour: "--", minute: "--", suffix: "" };
    return { hour: match[1], minute: match[2], suffix: match[3].toUpperCase() };
  }, [now]);

  return (
    <div className="fixed left-[max(1rem,env(safe-area-inset-left))] top-[max(1rem,env(safe-area-inset-top))] z-30 text-white drop-shadow-lg">
      <div className="flex items-baseline font-medium tracking-[-0.03em]">
        <span className="text-[15px]">{parts.hour}</span>
        <span className="clock-colon px-px text-[15px]">:</span>
        <span className="text-[15px]">{parts.minute}</span>
        <span className="ml-1.5 text-[9px] uppercase tracking-[0.12em] text-white/65">{parts.suffix}</span>
      </div>
      <div className="mt-0.5 text-[9px] uppercase tracking-[0.18em] text-white/45">Pune / IST</div>
    </div>
  );
}

function ListenerBadge() {
  return (
    <div className="fixed left-1/2 top-[max(1rem,env(safe-area-inset-top))] z-30 -translate-x-1/2">
      <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/15 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-white/70 backdrop-blur-xl">
        <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_12px_var(--color-accent)]" />
        <span>Listeners —</span>
      </div>
    </div>
  );
}

function SocialLinks() {
  return (
    <nav
      aria-label="Social links"
      className="fixed right-[max(1rem,env(safe-area-inset-right))] top-[max(1rem,env(safe-area-inset-top))] z-30 flex items-center gap-3"
    >
      {SOCIALS.map((social) => (
        <a
          key={social.label}
          href={social.href}
          target="_blank"
          rel="noreferrer"
          className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/55 transition hover:text-white"
        >
          {social.label}
        </a>
      ))}
    </nav>
  );
}

export function TopChrome() {
  return (
    <>
      <Clock />
      <ListenerBadge />
      <SocialLinks />
    </>
  );
}
