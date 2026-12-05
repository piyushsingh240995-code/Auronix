import type { Transition } from 'motion/react';

export const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

export const APPLE_SPRING: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
  mass: 0.85,
};

export const SNAPPY_SPRING: Transition = {
  type: 'spring',
  stiffness: 540,
  damping: 32,
  mass: 0.7,
};

export const GENTLE_SPRING: Transition = {
  type: 'spring',
  stiffness: 290,
  damping: 28,
  mass: 0.95,
};
