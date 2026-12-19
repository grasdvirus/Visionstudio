import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

interface PvlTriggerButtonProps {
  isAuthenticatedAdmin?: boolean;
  onUnlock: () => void;
  className?: string;
  label?: string;
  onBeforeUnlock?: () => void;
}

const REQUIRED_TAPS = 8;
const TAP_RESET_MS = 3200;
const ARMED_WINDOW_MS = 6000;
const HOLD_DURATION_MS = 2000;

export function PvlTriggerButton({
  isAuthenticatedAdmin = false,
  onUnlock,
  className = '',
  label = 'PVL',
  onBeforeUnlock,
}: PvlTriggerButtonProps) {
  const tapCountRef = useRef(0);
  const armedRef = useRef(false);
  const holdingRef = useRef(false);
  const unlockedDuringHoldRef = useRef(false);
  const tapResetTimerRef = useRef<number | null>(null);
  const armedTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  const [holdProgress, setHoldProgress] = useState(0);
  const [isHoldingArmed, setIsHoldingArmed] = useState(false);

  const clearTimers = () => {
    if (tapResetTimerRef.current !== null) {
      window.clearTimeout(tapResetTimerRef.current);
      tapResetTimerRef.current = null;
    }
    if (armedTimerRef.current !== null) {
      window.clearTimeout(armedTimerRef.current);
      armedTimerRef.current = null;
    }
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const resetSequence = () => {
    clearTimers();
    tapCountRef.current = 0;
    armedRef.current = false;
    holdingRef.current = false;
    unlockedDuringHoldRef.current = false;
    setIsHoldingArmed(false);
    setHoldProgress(0);
  };

  const cancelHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    holdingRef.current = false;
    setIsHoldingArmed(false);
    setHoldProgress(0);
  };

  useEffect(() => {
    const onGlobalRelease = () => {
      if (holdingRef.current) {
        cancelHold();
      }
    };
    window.addEventListener('pointerup', onGlobalRelease);
    window.addEventListener('pointercancel', onGlobalRelease);
    return () => {
      window.removeEventListener('pointerup', onGlobalRelease);
      window.removeEventListener('pointercancel', onGlobalRelease);
      clearTimers();
    };
  }, []);

  const triggerUnlock = () => {
    resetSequence();
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(45);
      } catch {
        // Ignore vibration permission errors
      }
    }
    onBeforeUnlock?.();
    onUnlock();
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (isAuthenticatedAdmin) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    unlockedDuringHoldRef.current = false;

    if (!armedRef.current) return;

    // Armed after 8 taps: start the 2-second hold validation
    holdingRef.current = true;
    holdStartRef.current = performance.now();
    setIsHoldingArmed(true);
    setHoldProgress(0);

    if (armedTimerRef.current !== null) {
      window.clearTimeout(armedTimerRef.current);
      armedTimerRef.current = null;
    }

    const tick = () => {
      if (!holdingRef.current) return;
      const elapsed = performance.now() - holdStartRef.current;
      const ratio = Math.min(1, elapsed / HOLD_DURATION_MS);
      setHoldProgress(ratio);
      if (ratio < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };
    rafRef.current = window.requestAnimationFrame(tick);

    holdTimerRef.current = window.setTimeout(() => {
      unlockedDuringHoldRef.current = true;
      triggerUnlock();
    }, HOLD_DURATION_MS);
  };

  const handlePointerUp = () => {
    if (isAuthenticatedAdmin) {
      onBeforeUnlock?.();
      onUnlock();
      return;
    }

    if (unlockedDuringHoldRef.current) {
      unlockedDuringHoldRef.current = false;
      return;
    }

    if (holdingRef.current) {
      // Released too early during hold: cancel hold and keep armed window briefly
      cancelHold();
      armedTimerRef.current = window.setTimeout(() => {
        resetSequence();
      }, ARMED_WINDOW_MS);
      return;
    }

    // Standard tap counting toward 8 consecutive taps
    if (tapResetTimerRef.current !== null) {
      window.clearTimeout(tapResetTimerRef.current);
    }

    const nextCount = tapCountRef.current + 1;
    tapCountRef.current = nextCount;

    if (nextCount >= REQUIRED_TAPS) {
      armedRef.current = true;
      tapResetTimerRef.current = null;
      if (armedTimerRef.current !== null) {
        window.clearTimeout(armedTimerRef.current);
      }
      armedTimerRef.current = window.setTimeout(() => {
        resetSequence();
      }, ARMED_WINDOW_MS);
    } else {
      tapResetTimerRef.current = window.setTimeout(() => {
        tapCountRef.current = 0;
        tapResetTimerRef.current = null;
      }, TAP_RESET_MS);
    }
  };

  return (
    <button
      type="button"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={label}
      className={`relative overflow-hidden select-none touch-manipulation active:scale-95 transition-transform ${className}`}
    >
      {isHoldingArmed && (
        <span
          aria-hidden="true"
          style={{ transform: `scaleX(${holdProgress})` }}
          className="absolute inset-0 bg-[#111315]/20 origin-left pointer-events-none"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-1.5 font-bold tracking-wider">
        {isAuthenticatedAdmin && (
          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
        )}
        <span>{label}</span>
      </span>
    </button>
  );
}
