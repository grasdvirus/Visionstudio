import { motion } from 'framer-motion';

export const EDITORIAL_EASE = [0.16, 1, 0.3, 1] as const;

export const VIEWPORT_ONCE = {
  once: true,
  amount: 'some' as const,
};

interface HairlineRuleProps {
  className?: string;
  delay?: number;
}

export function HairlineRule({ className = '', delay = 0 }: HairlineRuleProps) {
  return (
    <motion.div
      aria-hidden="true"
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={VIEWPORT_ONCE}
      transition={{ duration: 0.75, delay, ease: EDITORIAL_EASE }}
      className={`h-px w-full origin-left ${className}`}
    />
  );
}
