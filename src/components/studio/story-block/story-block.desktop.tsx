'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { useGSAP } from '@gsap/react';
import { gsap } from '@/lib/gsap-config';
import type { StoryBlock as StoryBlockType } from '@/data/studio';

interface StoryBlockProps {
  block: StoryBlockType;
  index: number;
}

export function StoryBlockDesktop({ block, index }: StoryBlockProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const accentRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!sectionRef.current || !textRef.current || !accentRef.current) return;

      /* Desktop: Pin section and scrub text in/out */
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: '+=150%',
          pin: true,
          scrub: 1,
        },
      });

      tl.fromTo(textRef.current, { y: 80, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4 });
      tl.fromTo(
        accentRef.current,
        { y: 40, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.3 },
        '-=0.2',
      );
      tl.to({}, { duration: 0.3 }); /* Hold */
      tl.to(textRef.current, { y: -40, opacity: 0, duration: 0.3 });
      tl.to(accentRef.current, { y: -20, opacity: 0, duration: 0.2 }, '-=0.2');
    },
    { scope: sectionRef },
  );

  const isReversed = index % 2 === 1;

  return (
    <section
      ref={sectionRef}
      className="relative min-h-screen flex items-center overflow-hidden"
      style={{
        background:
          index % 2 === 0
            ? 'linear-gradient(135deg, #0E0E0F, #1A1A1E)'
            : 'linear-gradient(135deg, #1A1A1E, #0E0E0F)',
      }}
    >
      <div
        className={`section-container grid grid-cols-1 md:grid-cols-2 gap-12 items-center ${isReversed ? 'md:direction-rtl' : ''}`}
      >
        {/* Visual side with authentic Studio Imagery */}
        <div
          className={`relative aspect-[4/3] md:aspect-square rounded-2xl overflow-hidden border border-white/10 group shadow-2xl bg-[#141418] ${isReversed ? 'md:order-2' : ''
            }`}
        >
          <Image
            src={block.image}
            alt={block.imageAlt || block.heading}
            fill
            priority
            unoptimized
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105 opacity-90 group-hover:opacity-100"
          />

          {/* Seamless blending gradients */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E0F] via-transparent to-transparent opacity-90 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0E0E0F]/40 via-transparent to-[#0E0E0F]/40 pointer-events-none" />

          {/* Top Badge */}
          <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#0E0E10]/85 border border-[#ED9518]/30 font-mono text-[9px] uppercase tracking-widest text-[#ED9518] font-bold backdrop-blur-md">
              {block.badge}
            </span>
          </div>

          {/* Bottom Caption Pill */}
          <div className="absolute bottom-4 inset-x-4 z-10 p-3 rounded-xl bg-[#0E0E10]/80 border border-white/10 backdrop-blur-md flex items-center justify-between">
            <span className="font-mono text-[10px] text-pearl tracking-wider uppercase font-medium truncate">
              {block.tag}
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#ED9518] animate-pulse flex-shrink-0" />
          </div>
        </div>

        {/* Text side */}
        <div className={isReversed ? 'md:order-1' : ''}>
          <div ref={textRef}>
            <span className="overline-label block mb-4">{String(index + 1).padStart(2, '0')}</span>
            <h2 className="font-display text-display-md md:text-display-lg font-bold text-bone mb-6">
              {block.heading}
            </h2>
            <p className="text-pearl text-body-lg leading-relaxed">{block.body}</p>
          </div>
          <div ref={accentRef} className="mt-8 pl-6 border-l-2 border-cobalt">
            <p className="font-display text-body-lg text-cobalt italic">{block.accent}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
