import type { Category } from './types';

/** Filters of the featured gallery, in order. */
export const categories: { id: Category; label: string; line: string }[] = [
  { id: 'wildlife', label: 'Wildlife', line: 'Animals on their own terms, in the places they chose.' },
  { id: 'birds', label: 'Birds', line: 'Mostly waiting. Then a two-thousandth of a second.' },
  { id: 'mammals', label: 'Mammals', line: 'Fur, breath and eye contact.' },
  { id: 'reptiles', label: 'Reptiles', line: 'Cold blood, warm rock, very still. Frogs are let in as neighbours.' },
  { id: 'landscapes', label: 'Landscapes', line: 'The places themselves, before anyone walks through them.' },
  { id: 'macro', label: 'Macro', line: 'Whole territories, a few centimetres wide.' },
];
