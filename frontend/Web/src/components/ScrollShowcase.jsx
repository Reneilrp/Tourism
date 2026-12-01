import React, { useRef } from 'react';
import { ArrowRight, ArrowDown, MapPin, CheckCircle2 } from 'lucide-react';

const HEADER_OFFSET = '4.25rem';

const THEMES = [
  {
    panel: 'bg-[#FAF7F2] dark:bg-[#0B2527] text-[#182026] dark:text-[#FAF7F2]',
    accent: 'text-[#B84322] dark:text-[#E09F3E]',
    body: 'text-[#52606D] dark:text-slate-300',
    rule: 'border-[#E6DFD3] dark:border-white/15',
    label: 'text-[#52606D] dark:text-slate-400',
    cta: 'bg-[#0D3B3E] hover:bg-[#082729] text-white dark:bg-[#B84322] dark:hover:bg-[#9C361A]',
    barOn: 'bg-[#B84322] dark:bg-[#E09F3E]',
    barOff: 'bg-[#182026]/20 dark:bg-white/20',
  },
  {
    panel: 'bg-[#0D3B3E] text-[#FAF7F2]',
    accent: 'text-[#E09F3E]',
    body: 'text-[#D5E3E2]',
    rule: 'border-white/20',
    label: 'text-[#B9CECC]',
    cta: 'bg-[#B84322] hover:bg-[#9C361A] text-white',
    barOn: 'bg-[#E09F3E]',
    barOff: 'bg-white/25',
  },
];

export default function ScrollShowcase({ landmarks = [], onViewRegistry }) {
  const stackRef = useRef(null);

  const goTo = (i) => {
    const el = stackRef.current;
    if (!el) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const hdr = rem * 4.25;
    const panelH = window.innerHeight - hdr;
    const top = el.getBoundingClientRect().top + window.scrollY + i * panelH - hdr;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
  };

  if (!landmarks.length) return null;

  return (
    <section id="showcase" aria-label="Featured landmarks">
      <div className="bg-[#F2ECE1] dark:bg-[#082729] border-t border-[#E6DFD3] dark:border-[#1B4A4D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#B84322] dark:text-[#E09F3E]">
            Editorial Landmark Spotlight
          </p>
          <h2 className="mt-1 font-serif text-3xl sm:text-5xl font-bold tracking-tight text-[#0D3B3E] dark:text-white max-w-3xl">
            Five places to start your journey
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#52606D] dark:text-slate-300 max-w-xl leading-relaxed">
            Historic masjids, a coral-stone fort, a Tausug kitchen, and a pink-sand island. Scroll through each chapter.
          </p>
        </div>
      </div>

      <div ref={stackRef} className="relative isolate">
        {landmarks.map((place, idx) => {
          const t = THEMES[idx % 2];
          const flipped = idx % 2 === 1;
          const total = landmarks.length;
          const next = landmarks[idx + 1];
          const shortName = (place.name || '').split('(')[0].trim();
          const stats = Array.isArray(place.stats) ? place.stats : [];
          const coords = stats.find((s) => s.label === 'Coordinates');
          const facts = stats.filter((s) => s.label !== 'Coordinates').slice(0, 3);
          const ctaLabel =
            place.category === 'worship'
              ? 'See all mosques'
              : place.category === 'dining'
              ? 'See all Halal food'
              : 'See all places';

          return (
            <article
              key={place.id}
              className={`sticky overflow-y-auto lg:overflow-hidden min-h-[calc(100svh-4.25rem)] lg:h-[calc(100svh-4.25rem)] ${t.panel}`}
              style={{ top: HEADER_OFFSET }}
              aria-label={`${idx + 1} of ${total}: ${shortName}`}
            >
              <div className="mx-auto h-full max-w-7xl px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 grid grid-rows-[minmax(180px,38%)_minmax(0,1fr)] lg:grid-rows-1 lg:grid-cols-12 gap-4 lg:gap-14">
                <div
                  className={`relative min-h-0 overflow-hidden rounded-3xl bg-[#082729] lg:col-span-7 order-1 border border-black/10 ${
                    flipped ? 'lg:order-1' : 'lg:order-2'
                  }`}
                >
                  <img
                    src={place.image}
                    alt={place.name}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

                  <span className="absolute top-3 left-3 sm:top-4 sm:left-4 inline-flex items-center gap-1.5 rounded-full bg-[#FAF7F2]/95 text-[#0D3B3E] px-3 py-1 text-xs font-bold shadow">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1B7F5C]" />
                    {(place.badge || '').replace('★ ', '')}
                  </span>

                  {coords && (
                    <span className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 inline-flex items-center gap-1.5 rounded-full bg-[#082729]/75 backdrop-blur px-3 py-1 text-[11px] font-medium text-white">
                      <MapPin className="w-3.5 h-3.5 text-[#E09F3E]" />
                      {coords.value}
                    </span>
                  )}
                </div>

                <div
                  className={`min-h-0 overflow-hidden flex flex-col justify-center lg:col-span-5 order-2 ${
                    flipped ? 'lg:order-2' : 'lg:order-1'
                  }`}
                >
                  <div className="flex items-center gap-3 mb-3 sm:mb-5">
                    <div className="flex items-center gap-1.5" role="group" aria-label="Jump to place">
                      {landmarks.map((p, i) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => goTo(i)}
                          aria-label={`Go to ${p.name.split('(')[0].trim()}`}
                          aria-current={i === idx ? 'true' : undefined}
                          className="py-2 cursor-pointer"
                        >
                          <span
                            className={`block h-1 rounded-full transition-all ${
                              i === idx ? `w-10 ${t.barOn}` : `w-5 ${i < idx ? t.barOn + ' opacity-50' : t.barOff}`
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <span className={`text-xs font-medium ${t.label}`}>
                      {idx + 1} of {total}
                    </span>
                  </div>

                  <p className={`text-xs sm:text-sm font-semibold ${t.accent}`}>{place.tag}</p>

                  <h3 className="mt-1.5 font-serif font-bold leading-[1.1] tracking-tight text-3xl sm:text-4xl lg:text-5xl">
                    {shortName}
                  </h3>
                  <p className={`mt-2 text-sm sm:text-base font-medium ${t.accent}`}>{place.subtitle}</p>

                  <p className={`mt-3 sm:mt-4 text-sm lg:text-base leading-relaxed max-w-[52ch] line-clamp-4 lg:line-clamp-6 ${t.body}`}>
                    {place.description}
                  </p>

                  <dl className={`mt-4 sm:mt-6 hidden sm:grid grid-cols-3 gap-4 border-t pt-4 ${t.rule}`}>
                    {facts.map((f) => (
                      <div key={f.label} className="min-w-0">
                        <dt className={`text-[11px] font-medium ${t.label}`}>{f.label}</dt>
                        <dd className="mt-0.5 text-sm font-semibold leading-snug">{f.value}</dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-4 sm:mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                    <button
                      type="button"
                      onClick={() => onViewRegistry && onViewRegistry(place.category)}
                      className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition-colors cursor-pointer min-h-[44px] ${t.cta}`}
                    >
                      {ctaLabel}
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {next && (
                      <button
                        type="button"
                        onClick={() => goTo(idx + 1)}
                        className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium cursor-pointer hover:underline min-h-[44px] ${t.label}`}
                      >
                        Next: {next.name.split('(')[0].trim()}
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
