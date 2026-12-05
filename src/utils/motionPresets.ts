import type { Transition } from 'motion/react';

export const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

export const APPLE_SPRING: Transition = {
  type: 'spring',
  stiffness: 400,
  damping: 34,
  mass: 0.78,
};

export const SNAPPY_SPRING: Transition = {
  type: 'spring',
  stiffness: 560,
  damping: 34,
  mass: 0.68,
};

export const GENTLE_SPRING: Transition = {
  type: 'spring',
  stiffness: 300,
  damping: 30,
  mass: 0.9,
};

export const DOCK_SPRING: Transition = {
  type: 'spring',
  stiffness: 520,
  damping: 36,
  mass: 0.62,
};
