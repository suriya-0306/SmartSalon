import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, MapPin, Star } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { SALON_INFO, SALON_SERVICES } from '../../data/salonData';
import { formatCurrency } from '../../utils/formatting';

const CATEGORIES = ['All', 'Hair', 'Grooming', 'Skin & Care', 'Special'] as const;

export function MySalonPage() {
  const navigate = useNavigate();
  const [imageIndex, setImageIndex] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [selectedService, setSelectedService] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setImageIndex((prev) => (prev + 1) % SALON_INFO.images.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, []);

  const visibleServices =
    selectedCategory === 'All'
      ? SALON_SERVICES
      : SALON_SERVICES.filter((item) => item.category === selectedCategory);

  const selectedItem = SALON_SERVICES.find((item) => item.name === selectedService) ?? null;

  const handleBook = () => {
    if (!selectedItem) return;
    navigate('/customer/book', {
      state: {
        service: selectedItem.name,
        price: selectedItem.price,
      },
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <header>
        <p className="text-xs font-bold tracking-[0.16em] text-[#6e2961]/75 uppercase">
          My Salon
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#12101a] sm:text-3xl">
          {SALON_INFO.name}
        </h1>
      </header>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Salon hero card */}
        <Card padded={false} className="overflow-hidden lg:col-span-5 flex flex-col">
          <div className="relative h-64 sm:h-72 lg:h-80 bg-[#f6dce8]">
            <img
              src={SALON_INFO.images[imageIndex]}
              alt={`${SALON_INFO.name} interior view ${imageIndex + 1}`}
              className="h-full w-full object-cover"
            />
            <span className="absolute left-4 top-4 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow">
              {SALON_INFO.status}
            </span>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/35 px-3 py-1.5 backdrop-blur-sm">
              {SALON_INFO.images.map((src, idx) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setImageIndex(idx)}
                  aria-label={`View salon photo ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === imageIndex ? 'w-5 bg-white' : 'w-2 bg-white/55'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-xl font-extrabold text-[#12101a]">{SALON_INFO.name}</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-sm font-bold text-amber-700 border border-amber-200">
                <Star className="h-4 w-4 fill-amber-500 text-amber-500" aria-hidden="true" />
                {SALON_INFO.rating}
              </span>
            </div>

            <div className="flex items-start gap-2.5 text-sm text-[#5a4f61]">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#6e2961]" aria-hidden="true" />
              <span>{SALON_INFO.address}</span>
            </div>
          </div>
        </Card>

        {/* Services & selection panel */}
        <Card className="lg:col-span-7 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#12101a]">Available Services</h2>
              <p className="text-xs text-[#5a4f61]">Choose one service to start booking.</p>
            </div>
            {selectedItem && (
              <span className="rounded-full bg-[#fff0f7] px-3 py-1 text-xs font-bold text-[#6e2961] border border-[#f0bdd6]">
                Selected: {selectedItem.name} ({formatCurrency(selectedItem.price)})
              </span>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Service categories">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={selectedCategory === category}
                onClick={() => setSelectedCategory(category)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  selectedCategory === category
                    ? 'bg-[#6e2961] text-white'
                    : 'bg-[#fff0f7] text-[#6e2961] hover:bg-[#ffe1ef]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {visibleServices.map((service) => {
              const isSelected = selectedService === service.name;
              return (
                <button
                  key={service.name}
                  type="button"
                  onClick={() => setSelectedService(service.name)}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'salon-plum-gradient border-transparent text-white shadow-md shadow-[#6e2961]/25'
                      : 'border-[#efd4e2] bg-white text-[#12101a] hover:border-[#ad3375]/50 hover:bg-[#fff8fb]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{service.name}</p>
                    <p className={`text-xs ${isSelected ? 'text-white/85' : 'text-[#5a4f61]'}`}>
                      {service.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-extrabold">{formatCurrency(service.price)}</span>
                    {isSelected && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#6e2961]">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-6 pt-5 border-t border-[#f3dce8] flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-[#5a4f61]">
              {selectedItem ? (
                <>
                  Ready to book <strong className="text-[#12101a]">{selectedItem.name}</strong> ·{' '}
                  <strong className="text-[#6e2961]">{formatCurrency(selectedItem.price)}</strong>
                </>
              ) : (
                'Select a service above to continue.'
              )}
            </div>
            <Button
              variant="plum"
              size="lg"
              disabled={!selectedItem}
              onClick={handleBook}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Book Appointment
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
