const base = { width: 20, height: 20, viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, 'aria-hidden': true } as const;

export const ArrowRight = () => <svg {...base}><path d="M2 10h15M11.5 4.5 17 10l-5.500 5.500" /></svg>;
export const ArrowLeft = () => <svg {...base}><path d="M18 10H3M8.500 4.500 3 10l5.500 5.500" /></svg>;
export const ArrowDown = () => <svg {...base}><path d="M10 2v15M4.500 11.500 10 17l5.500-5.500" /></svg>;
export const ArrowUp = () => <svg {...base}><path d="M10 18V3M4.500 8.500 10 3l5.500 5.500" /></svg>;
export const Close = () => <svg {...base}><path d="m4 4 12 12M16 4 4 16" /></svg>;
export const Plus = () => <svg {...base}><path d="M10 4v12M4 10h12" /></svg>;
export const Minus = () => <svg {...base}><path d="M4 10h12" /></svg>;
export const Pause = () => <svg {...base}><path d="M7 5v10M13 5v10" /></svg>;
export const Play = () => <svg {...base}><path d="M6.500 4.500 15 10l-8.500 5.500z" /></svg>;
