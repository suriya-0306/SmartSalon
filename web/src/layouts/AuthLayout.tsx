import type { ReactNode } from 'react';
import { Scissors, Sparkles, ShieldCheck } from 'lucide-react';
import { BrandMark } from '../components/ui/BrandMark';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen salon-gradient flex flex-col lg:grid lg:grid-cols-12">
      {/* Desktop brand showcase panel */}
      <aside className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between overflow-hidden p-12 text-[#12101a]">
        <div
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-white/20"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-28 right-8 h-96 w-96 rounded-full bg-white/15"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center gap-3">
          <BrandMark size="sm" />
          <div>
            <p className="text-sm font-black tracking-[0.18em] text-[#121733]">SMART SALON</p>
            <p className="text-xs font-semibold text-[#6e2961]">Suriya Salon Web Portal</p>
          </div>
        </div>

        <div className="relative z-10 my-auto max-w-xl py-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/45 px-4 py-1.5 text-xs font-bold tracking-[0.14em] text-[#6e2961] backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            BEST STYLIST FOR YOU
          </div>

          <div className="mt-8 flex items-center gap-6">
            <BrandMark size="lg" />
            <div>
              <h1 className="text-5xl font-black tracking-tight text-[#121733] xl:text-6xl leading-[1.02]">
                SMART
                <span className="block text-white drop-shadow-[0_3px_10px_rgba(18,23,51,0.22)]">
                  SALON
                </span>
              </h1>
              <p className="mt-3 text-base font-medium text-[#121733]/80">
                Book appointments at Suriya Salon, explore face-shape hairstyles, and manage visits from any device.
              </p>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-3 gap-4">
            <div className="rounded-2xl border border-white/50 bg-white/35 p-4 backdrop-blur-sm">
              <Scissors className="h-5 w-5 text-[#6e2961]" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-bold text-[#121733]">12 Services</p>
              <p className="mt-0.5 text-xs text-[#121733]/75">Hair, grooming &amp; bridal</p>
            </div>
            <div className="rounded-2xl border border-white/50 bg-white/35 p-4 backdrop-blur-sm">
              <Sparkles className="h-5 w-5 text-[#6e2961]" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-bold text-[#121733]">Face Analysis</p>
              <p className="mt-0.5 text-xs text-[#121733]/75">On-device MediaPipe</p>
            </div>
            <div className="rounded-2xl border border-white/50 bg-white/35 p-4 backdrop-blur-sm">
              <ShieldCheck className="h-5 w-5 text-[#6e2961]" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-bold text-[#121733]">Shared DB</p>
              <p className="mt-0.5 text-xs text-[#121733]/75">Same PHP API as iOS</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs font-medium text-[#121733]/70">
          No:209, Chennai–Bangalore Highway, Thandalam
        </p>
      </aside>

      {/* Form column (responsive mobile, tablet, desktop) */}
      <main className="flex flex-1 flex-col items-center justify-center px-5 py-10 sm:px-8 lg:col-span-6 xl:col-span-5 lg:bg-white/25 lg:backdrop-blur-md">
        <div className="w-full max-w-md animate-fade-in">
          {/* Mobile / tablet compact brand header */}
          <div className="mb-7 flex items-center gap-3.5 lg:hidden">
            <BrandMark size="md" />
            <div>
              <p className="text-2xl font-black tracking-tight text-[#121733] leading-none">
                SMART SALON
              </p>
              <p className="mt-1 text-xs font-semibold tracking-[0.12em] text-[#6e2961] uppercase">
                Best Stylist For You
              </p>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/80 bg-white/85 p-6 shadow-[0_20px_50px_-20px_rgba(110,41,97,0.3)] backdrop-blur-xl sm:p-8">
            <header className="mb-6">
              <h2 className="text-2xl font-extrabold tracking-tight text-[#12101a] sm:text-[26px]">
                {title}
              </h2>
              <p className="mt-1.5 text-sm text-[#5a4f61]">{subtitle}</p>
            </header>
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
