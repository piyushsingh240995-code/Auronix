import { Music } from 'lucide-react';
import { memo, useEffect, useState } from 'react';

interface CoverArtProps {
  src?: string;
  alt: string;
  className?: string;
  roundedClass?: string;
}

export const CoverArt = memo(function CoverArt({
  src,
  alt,
  className = 'w-full h-full',
  roundedClass = 'rounded-[10px]',
}: CoverArtProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`${className} ${roundedClass} flex items-center justify-center bg-gradient-to-br from-slate-200 to-slate-300 dark:from-[#2C2C32] dark:to-[#1C1C20] text-slate-400 dark:text-neutral-500 ring-1 ring-inset ring-black/5 dark:ring-white/[0.08] shrink-0`}
        aria-label={alt}
      >
        <Music className="w-1/3 h-1/3 opacity-60" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} ${roundedClass} object-cover bg-slate-200 dark:bg-[#242428] shrink-0`}
    />
  );
});
