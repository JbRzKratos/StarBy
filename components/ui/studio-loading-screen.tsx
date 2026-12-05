'use client';

import React, { useEffect, useState } from 'react';

interface StudioLoadingScreenProps {
  title?: string;
  subtitle?: string;
  gridCount?: number;
}

const STATUS_MESSAGES = [
  'INITIALIZING STUDIO ENGINE...',
  'FETCHING BESPOKE ARCHIVE & COLORWAYS...',
  'CALIBRATING 300 DPI ASSETS...',
  'SYNCHRONIZING EDITORIAL CURATION...',
  'PREPARING HIGH-RESOLUTION PROOFS...',
  'FINALIZING STUDIO REVEAL...',
];

export function StudioLoadingScreen({
  title = 'STUDIO CATALOGUE',
  subtitle = 'Loading high-resolution bespoke apparel, split posters & archival prints',
  gridCount = 8,
}: StudioLoadingScreenProps) {
  const [progress, setProgress] = useState(14);
  const [statusIndex, setStatusIndex] = useState(0);

  useEffect(() => {
    // Natural organic progress bar advancement
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 97) return prev;
        const remaining = 99 - prev;
        const step = Math.max(1, Math.min(14, remaining * (Math.random() * 0.28 + 0.1)));
        return Math.min(97, Math.round(prev + step));
      });
    }, 160);

    // Cycle informative status messages
    const statusInterval = setInterval(() => {
      setStatusIndex((prev) => (prev + 1) % STATUS_MESSAGES.length);
    }, 1000);

    return () => {
      clearInterval(interval);
      clearInterval(statusInterval);
    };
  }, []);

  // Calculate SVG circular stroke offset
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white pt-28 pb-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden select-none">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @keyframes studioShimmer {
              0% { transform: translateX(-100%); }
              100% { transform: translateX(200%); }
            }
            .animate-studio-shimmer {
              animation: studioShimmer 2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
            }
            @keyframes pulseGlow {
              0%, 100% { opacity: 0.4; filter: blur(32px); }
              50% { opacity: 0.85; filter: blur(48px); }
            }
            .animate-pulse-glow {
              animation: pulseGlow 3s ease-in-out infinite;
            }
          `,
        }}
      />

      {/* Topmost Fixed Glowing Progress Line across browser edge */}
      <div className="fixed top-0 left-0 right-0 z-[120] h-[3.5px] bg-white/5">
        <div
          className="h-full bg-gradient-to-r from-[#2563EB] via-[#38BDF8] to-[#E5C287] shadow-[0_0_16px_rgba(56,189,248,1)] transition-all duration-200 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* ── Hero Loading Card with Radial Meter, Percentage & Status Bar ── */}
        <div className="mb-12 border border-white/10 bg-gradient-to-b from-[#14141A]/90 to-[#0C0C10]/95 rounded-2xl p-6 sm:p-8 backdrop-blur-2xl shadow-2xl relative overflow-hidden">
          {/* Ambient studio lights */}
          <div className="absolute -top-20 -left-20 w-80 h-80 bg-[#3B5EFF]/20 rounded-full animate-pulse-glow pointer-events-none" />
          <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-[#E5C287]/15 rounded-full animate-pulse-glow pointer-events-none" />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] sm:text-xs font-mono font-bold tracking-[0.25em] text-[#38BDF8] uppercase">
                <span className="w-2 h-2 rounded-full bg-[#38BDF8] animate-ping" />
                <span className="w-2 h-2 rounded-full bg-[#38BDF8] -ml-4" />
                <span>STUDIO RESOLUTION · 100% QUALITY</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white font-display">
                {title}
              </h1>
              <p className="text-xs sm:text-sm text-neutral-400 font-mono tracking-wide max-w-xl">
                {subtitle}
              </p>
            </div>

            {/* Circular Gauge & Big Bold Percentage readout */}
            <div className="flex items-center gap-5 shrink-0 bg-white/[0.03] border border-white/10 rounded-2xl p-4 sm:px-6 sm:py-3.5 backdrop-blur-md">
              {/* Circular SVG Meter */}
              <div className="relative w-16 h-16 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64">
                  {/* Track */}
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    stroke="rgba(255, 255, 255, 0.1)"
                    strokeWidth="4"
                    fill="transparent"
                  />
                  {/* Glowing dynamic fill */}
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    stroke="url(#progressGradient)"
                    strokeWidth="4.5"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-200 ease-out"
                  />
                  <defs>
                    <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#2563EB" />
                      <stop offset="60%" stopColor="#38BDF8" />
                      <stop offset="100%" stopColor="#E5C287" />
                    </linearGradient>
                  </defs>
                </svg>
                {/* Center Pulse Dot */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#38BDF8] shadow-[0_0_10px_#38BDF8] animate-pulse" />
                </div>
              </div>

              {/* Text readout */}
              <div>
                <div className="flex items-baseline gap-1">
                  <span className="font-mono font-black text-3xl sm:text-4xl text-white tracking-tighter tabular-nums drop-shadow-[0_0_20px_rgba(59,94,255,0.6)]">
                    {progress}
                  </span>
                  <span className="font-mono text-lg font-bold text-[#E5C287]">%</span>
                </div>
                <div className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.18em] text-neutral-400 mt-0.5 flex items-center gap-1.5">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="max-w-[200px] truncate">{STATUS_MESSAGES[statusIndex]}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Precision Linear Neon Loading Bar */}
          <div className="space-y-2">
            <div className="w-full bg-white/10 rounded-full h-3 p-0.5 overflow-hidden relative shadow-inner">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2563EB] via-[#38BDF8] to-[#E5C287] shadow-[0_0_18px_rgba(56,189,248,0.9)] transition-all duration-200 ease-out relative"
                style={{ width: `${progress}%` }}
              >
                {/* Shimmer light sweep */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent -translate-x-full animate-studio-shimmer" />
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] font-mono tracking-widest text-neutral-400 uppercase pt-0.5">
              <span>INITIALIZING</span>
              <span>CALIBRATING</span>
              <span className="text-[#E5C287] font-bold">READY TO REVEAL</span>
            </div>
          </div>
        </div>

        {/* ── Active Shimmer Skeleton Cards Grid (Matches user screen layout) ── */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {Array.from({ length: gridCount }).map((_, i) => (
            <div
              key={i}
              className="flex flex-col gap-3 group border border-white/10 bg-gradient-to-b from-[#141418] to-[#0E0E12] rounded-2xl p-3 sm:p-4 relative overflow-hidden transition-all shadow-lg shadow-black/40"
            >
              {/* Radiant sweeping light beam across each card */}
              <div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.05] to-transparent -translate-x-full animate-studio-shimmer pointer-events-none"
                style={{ animationDelay: `${i * 150}ms` }}
              />

              {/* 3:4 Aspect Ratio Canvas Box */}
              <div className="aspect-[3/4] w-full bg-[#181820] rounded-xl border border-white/5 relative overflow-hidden flex flex-col justify-between p-3.5">
                {/* Simulated Tag / Badge */}
                <div className="flex justify-between items-start">
                  <div className="h-4 w-16 bg-white/10 rounded-full animate-pulse" />
                  <div className="w-6 h-6 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-white/20" />
                  </div>
                </div>

                {/* Simulated Studio Watermark Emblem */}
                <div className="self-center my-auto flex flex-col items-center opacity-30">
                  <div className="w-9 h-9 rounded-xl border border-white/30 flex items-center justify-center bg-white/[0.02]">
                    <span className="font-mono text-[10px] font-bold text-white tracking-widest">
                      FG
                    </span>
                  </div>
                  <span className="text-[8px] font-mono tracking-widest text-white/50 mt-1 uppercase">
                    STUDIO PROOF
                  </span>
                </div>

                {/* Bottom Card Pill Indicator */}
                <div className="h-3 w-20 bg-white/10 rounded-full animate-pulse" />
              </div>

              {/* Title & Price Placeholders */}
              <div className="space-y-2 pt-1">
                <div
                  className="h-4 bg-white/15 rounded-md animate-pulse"
                  style={{ width: `${60 + ((i * 19) % 35)}%` }}
                />
                <div className="flex justify-between items-center pt-0.5">
                  <div className="h-4 w-16 bg-white/10 rounded-md animate-pulse" />
                  <div className="h-3.5 w-12 bg-[#E5C287]/20 rounded-md animate-pulse" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
