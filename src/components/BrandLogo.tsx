interface BrandLogoProps {
  dark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ dark = false, size = 'md' }: BrandLogoProps) {
  const imgSize = size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-14 w-14' : 'h-11 w-11';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`${imgSize} shrink-0 overflow-hidden rounded-xl border ${
          dark ? 'border-[#D4A62A]/40 bg-black' : 'border-[#4F1919]/15 bg-black'
        } shadow-sm`}
      >
        <img
          src="/logo.jpg"
          alt="Vibe Create Media Logo"
          className="h-full w-full object-cover"
        />
      </div>
      <div className="flex flex-col leading-tight">
        <span
          className={`font-display font-bold tracking-tight ${textSize} ${
            dark ? 'text-[#FAF8F3]' : 'text-[#4F1919]'
          }`}
        >
          Vibe Create <span className={dark ? 'text-[#D4A62A]' : 'text-[#4F1919]'}>Media</span>
        </span>
        <span
          className={`text-[10px] font-semibold tracking-widest uppercase ${
            dark ? 'text-[#E9D9BD]/80' : 'text-[#211C1C]/60'
          }`}
        >
          Digital Agency
        </span>
      </div>
    </div>
  );
}
