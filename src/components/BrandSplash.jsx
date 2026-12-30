export function ClubEmblem({ size = 'md' }) {
  const box =
    size === 'lg'
      ? 'h-24 w-24 rounded-3xl'
      : size === 'sm'
      ? 'h-8 w-8 rounded-xl'
      : 'h-10 w-10 rounded-2xl';

  return (
    <img
      src="/logo.jpeg"
      alt="CombatCV"
      className={`shrink-0 border border-[#d6c29a] bg-white object-cover shadow-[0_8px_20px_rgba(184,146,74,0.18)] ${box}`}
    />
  );
}

export function BrandWordmark({ size = 'md' }) {
  const textSize = size === 'lg' ? 'text-2xl sm:text-3xl' : 'text-sm';
  return (
    <span
      className={`inline-flex items-baseline font-black tracking-[0.14em] text-[#161513] ${textSize}`}
    >
      COMBAT
      <span className="text-[#b8924a]">CV</span>
    </span>
  );
}

export function SplashScreen({ onSkip }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-[#ffffff] via-[#faf6ee] to-[#f2eadc] px-6 text-[#161513]">
      <div className="pointer-events-none absolute h-72 w-72 rounded-full bg-[#c6a769]/20 blur-3xl" />

      <div className="relative flex flex-col items-center text-center">
        <div className="animate-pulse">
          <ClubEmblem size="lg" />
        </div>
        <div className="mt-4">
          <BrandWordmark size="lg" />
        </div>
        <p className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#8d7443]">
          🥊 Red Interclubes
        </p>

        <div className="mt-6 h-1 w-36 overflow-hidden rounded-full bg-[#e6dcc8]">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-[#c6a769] via-[#b8924a] to-[#161513]" />
        </div>

        {onSkip && (
          <button
            type="button"
            onClick={onSkip}
            className="mt-6 rounded-full border border-[#e2d4b7] bg-white/80 px-4 py-1.5 text-[11px] font-bold text-[#6f6758]"
          >
            Entrar ahora
          </button>
        )}
      </div>
    </div>
  );
}
