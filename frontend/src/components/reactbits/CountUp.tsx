import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface CountUpProps {
  to: number;
  from?: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  separator?: string;
  className?: string;
}

export function CountUp({
  to,
  from = 0,
  duration = 450,
  decimals = 0,
  prefix = '',
  suffix = '',
  separator = ',',
  className
}: CountUpProps) {
  const safeTo = Number.isFinite(to) ? to : 0;
  const [display, setDisplay] = useState<number>(safeTo);
  const prevRef = useRef<number>(from);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = safeTo;
    prevRef.current = endVal;

    if (duration <= 0 || startVal === endVal) {
      setDisplay(endVal);
      return;
    }

    let raf = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      const val = startVal + (endVal - startVal) * eased;
      setDisplay(val);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(endVal);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [safeTo, duration]);

  const formatted = display.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });

  const withSeparator = separator === ',' ? formatted : formatted.replace(/,/g, separator);

  return (
    <span className={cn('num-tabular', className)}>
      {prefix}
      {withSeparator}
      {suffix}
    </span>
  );
}
