"use client";

import Image from "next/image";

const logos = [
  { name: "Stripe", src: "/logos/stripe.svg" },
  { name: "HubSpot", src: "/logos/hubspot.svg" },
  { name: "Canva", src: "/logos/canva.svg" },
  { name: "Notion", src: "/logos/notion.svg" },
  { name: "Airtable", src: "/logos/airtable.svg" },
  { name: "Google", src: "/logos/google.svg" },
  { name: "Airbus", src: "/logos/airbus.svg" },
  { name: "SpaceX", src: "/logos/spacex.svg" },
  { name: "Meta", src: "/logos/meta.svg" },
  { name: "Fiverr", src: "/logos/fiverr.svg" },
  { name: "Linkedin", src: "/logos/linkedin.svg" },
];

export default function BrandMarquee() {
  return (
    <section className="relative overflow-hidden py-10 bg-white/80 border-y border-slate-200/70">
      {/* Title */}
      <p className="text-center text-sm font-medium text-slate-500 mb-8">
        Works with tools your team already uses
      </p>

      {/* Gradient edges (premium effect) */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-white to-transparent z-10" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-white to-transparent z-10" />

      {/* Marquee wrapper */}
      <div className="overflow-hidden w-full">
        <div className="flex w-max animate-marquee gap-8 sm:gap-12">
          {/* FIRST SET */}
          {logos.map((logo) => (
            <LogoItem key={logo.name} {...logo} />
          ))}

          {/* DUPLICATE FOR LOOP */}
          {logos.map((logo) => (
            <LogoItem key={logo.name + "-dup"} {...logo} />
          ))}
        </div>
      </div>
    </section>
  );
}

function LogoItem({ name, src }: { name: string; src: string }) {
  return (
    <div className="flex items-center justify-center opacity-60 hover:opacity-100 transition">
      <Image
        src={src}
        alt={name}
        width={120}
        height={40}
        className="h-8 w-auto min-w-[80px] object-contain"
      />
    </div>
  );
}
