import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Scissors,
  Sparkles,
  User,
  Wand2,
} from 'lucide-react';
import { BrandMark } from '../../components/ui/BrandMark';
import { HAIRSTYLE_SLIDES, SALON_INFO } from '../../data/salonData';
import { useAuth } from '../../store/AuthContext';

const QUICK_ACTIONS = [
  {
    to: '/customer/try-on',
    title: 'Try Hairstyles',
    subtitle: 'Discover your look',
    icon: Wand2,
    gradient: 'from-[#94428c] to-[#c7599c]',
  },
  {
    to: '/customer/salon',
    title: 'My Salon',
    subtitle: 'Explore services',
    icon: Scissors,
    gradient: 'from-[#c24d7a] to-[#eb7094]',
  },
  {
    to: '/customer/bookings',
    title: 'Bookings',
    subtitle: 'View appointments',
    icon: Calendar,
    gradient: 'from-[#7357ad] to-[#a36ec2]',
  },
  {
    to: '/customer/profile',
    title: 'My Profile',
    subtitle: 'Your account details',
    icon: User,
    gradient: 'from-[#a6408f] to-[#db61a3]',
  },
];

export function HomePage() {
  const { user } = useAuth();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HAIRSTYLE_SLIDES.length);
    }, 3800);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const activeSlide = HAIRSTYLE_SLIDES[currentSlide];

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + HAIRSTYLE_SLIDES.length) % HAIRSTYLE_SLIDES.length);
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % HAIRSTYLE_SLIDES.length);
  };

  return (
    <div className="space-y-7 animate-fade-in">
      {/* Greeting header card */}
      <section className="flex flex-col gap-4 rounded-3xl border border-white/80 bg-white/85 p-5 shadow-[0_12px_32px_-16px_rgba(110,41,97,0.22)] backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-4 min-w-0">
          <BrandMark size="md" className="!h-14 !w-14 !rounded-2xl" />
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-[0.16em] text-[#6e2961]/75 uppercase">
              Hello,
            </p>
            <h1 className="truncate text-2xl font-extrabold text-[#6e2961] sm:text-3xl">
              {user?.username || 'Guest'}
            </h1>
            <p className="text-xs sm:text-sm text-[#6e2961]/80">
              Find a style that feels like you.
            </p>
          </div>
        </div>

        <Link
          to="/customer/salon"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#12101a] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2a2438] transition-colors"
        >
          <Scissors className="h-4 w-4" aria-hidden="true" />
          Book at {SALON_INFO.name}
        </Link>
      </section>

      {/* Hairstyle inspiration carousel */}
      <section
        aria-label="Hairstyle inspiration"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#6e2961] sm:text-lg">
            Hairstyle inspiration
          </h2>
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
              {HAIRSTYLE_SLIDES.map((slide, idx) => (
                <button
                  key={slide.title}
                  type="button"
                  onClick={() => setCurrentSlide(idx)}
                  tabIndex={-1}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === currentSlide ? 'w-5 bg-[#ad3375]' : 'w-1.5 bg-[#ad3375]/30 hover:bg-[#ad3375]/55'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Previous hairstyle slide"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#ecc4d8] bg-white text-[#6e2961] hover:bg-[#fff0f7] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Next hairstyle slide"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#ecc4d8] bg-white text-[#6e2961] hover:bg-[#fff0f7] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid overflow-hidden rounded-3xl border border-white/80 shadow-[0_18px_40px_-18px_rgba(110,41,97,0.35)] md:grid-cols-12">
          <div className="relative h-64 bg-[#3d1737] md:col-span-5 md:h-80 lg:col-span-5">
            <img
              key={activeSlide.image}
              src={activeSlide.image}
              alt={activeSlide.title}
              className="h-full w-full object-cover object-top animate-fade-in"
              loading="eager"
            />
            <span className="absolute bottom-3 left-3 rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
              {currentSlide + 1} / {HAIRSTYLE_SLIDES.length}
            </span>
          </div>

          <div className="salon-plum-gradient flex flex-col justify-between p-6 text-white md:col-span-7 md:p-8">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-[0.14em] uppercase">
                <Sparkles className="h-3.5 w-3.5 text-[#ffe685]" aria-hidden="true" />
                Style Inspo
              </span>
              <h3 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {activeSlide.title}
              </h3>
              <p className="mt-2 text-sm text-white/90 sm:text-base">{activeSlide.subtitle}</p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/customer/try-on"
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#6e2961] hover:bg-[#fff0f7] transition-colors"
              >
                <Wand2 className="h-4 w-4" aria-hidden="true" />
                Analyze Face Shape
              </Link>
              <Link
                to="/customer/salon"
                className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
              >
                Explore Services
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Quick actions grid */}
      <section>
        <div className="mb-3 flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-[#6e2961]/80 uppercase">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Your Salon Space</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {QUICK_ACTIONS.map(({ to, title, subtitle, icon: Icon, gradient }) => (
            <Link
              key={to}
              to={to}
              className={`group flex flex-col justify-between rounded-3xl border border-white/40 bg-gradient-to-br ${gradient} p-5 text-white shadow-[0_14px_28px_-14px_rgba(110,41,97,0.45)] transition-transform duration-150 hover:-translate-y-0.5`}
            >
              <div className="flex items-start justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <ArrowUpRight
                  className="h-4 w-4 opacity-80 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </div>
              <div className="mt-6">
                <p className="text-base font-bold">{title}</p>
                <p className="mt-0.5 text-xs text-white/85">{subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
