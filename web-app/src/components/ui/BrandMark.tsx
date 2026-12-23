import { Scissors, Sparkles } from 'lucide-react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'h-11 w-11 rounded-2xl', letter: 'text-[28px]', icon: 'h-3 w-3', ring: 'border-[2px]' },
  md: { box: 'h-16 w-16 rounded-full', letter: 'text-[40px]', icon: 'h-4 w-4', ring: 'border-[2.5px]' },
  lg: { box: 'h-32 w-32 rounded-full', letter: 'text-[82px]', icon: 'h-6 w-6', ring: 'border-[3.5px]' },
};

export function BrandMark({ size = 'md', className = '' }: BrandMarkProps) {
  const s = SIZE_MAP[size];

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-[#262e59] to-[#121733] ${s.box} ${s.ring} border-[#ffe685] shadow-lg shadow-[#121733]/25 ${className}`}
      aria-label="Smart Salon logo"
      role="img"
    >
      <span className={`gold-monogram select-none leading-none pr-1 ${s.letter}`}>S</span>
      {size === 'lg' && (
        <>
          <Scissors
            className="absolute bottom-5 right-5 h-6 w-6 -rotate-35 text-[#ffe685] drop-shadow"
            aria-hidden="true"
          />
          <Sparkles
            className="absolute right-6 top-5 h-5 w-5 text-[#ffe685]"
            aria-hidden="true"
          />
        </>
      )}
      {size === 'md' && (
        <Sparkles
          className={`absolute -right-0.5 -top-0.5 ${s.icon} text-[#ffe685] drop-shadow`}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
