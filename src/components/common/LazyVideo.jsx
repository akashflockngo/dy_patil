import { useEffect, useRef } from 'react';

/**
 * Muted, looping background video that costs nothing until needed:
 * - downloads nothing until it is within ~1.5 screens (then preload="auto" warms the decoder up,
 *   so the decoder's start-up does not land on the same frames as a 3D chapter being set up),
 * - plays only while on screen and pauses as soon as it leaves.
 */
export default function LazyVideo({ src, poster, className = '', ...rest }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return undefined;

    const warm = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && el.preload !== 'auto') el.preload = 'auto';
      },
      { rootMargin: '150% 0px' }
    );
    const play = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) Promise.resolve(el.play?.()).catch(() => {});
        else if (!el.paused) el.pause?.();
      },
      { rootMargin: '10% 0px' }
    );

    warm.observe(el);
    play.observe(el);
    return () => {
      warm.disconnect();
      play.disconnect();
    };
  }, []);

  return (
    <video
      ref={videoRef}
      className={className}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      {...rest}
    />
  );
}
