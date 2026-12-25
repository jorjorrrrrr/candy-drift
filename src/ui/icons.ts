// Drawn by hand as small vector pictures; index = item number.
const O = 'stroke="#2b1547" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
const svg = (s: string, v = '0 0 100 100') => `<svg viewBox="${v}" aria-hidden="true">${s}</svg>`;
export const ITEM = ['',
  svg(`<circle cx="50" cy="52" r="36" fill="#ff7fb8" ${O}/><path d="M28 44c4-12 14-18 24-17" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><circle cx="66" cy="68" r="5" fill="#ffc7e2"/>`),
  svg(`<path d="M24 74a18 18 0 0 1-2-35 22 22 0 0 1 40-10 18 18 0 0 1 20 24 14 14 0 0 1-6 21z" fill="#ffe6f3" ${O}/><path d="M34 60c6 6 14 6 20 0M58 46c4 4 10 4 14 0" fill="none" stroke="#ff9ac6" stroke-width="5" stroke-linecap="round"/>`),
  svg(`<path d="M26 22l8 7 8-7 8 7 8-7 8 7 8-7v58l-8 6-8-6-8 6-8-6-8 6-8-6z" fill="#ff4d6d" ${O}/><path d="M56 34L38 57h11l-5 17 19-24H52z" fill="#ffe14d" ${O} stroke-width="4"/><g fill="#3fe0c0" ${O} stroke-width="3"><circle cx="85" cy="34" r="5"/><circle cx="15" cy="50" r="5"/><circle cx="86" cy="62" r="4"/></g>`),
  svg(`<path d="M30 50L8 34v32zM70 50l22-16v32z" fill="#3fe0c0" ${O}/><circle cx="50" cy="50" r="25" fill="#9a6bff" ${O}/><path d="M39 44h20l-6-7M61 57H41l6 7" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`)];
export const SHIELD = svg(`<path d="M50 10l34 12v24c0 22-14 36-34 44C30 82 16 68 16 46V22z" fill="#7ff5e0" ${O}/><path d="M32 32l16-6" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`);
export const SPROUT = svg(`<path d="M50 90V50M50 54C50 30 34 22 14 24c0 22 14 32 36 30zM50 50c0-20 14-30 36-30 0 22-14 32-36 30z" fill="#8fe05a" ${O}/>`);
export const CUP = svg(`<path d="M28 14h44v24c0 16-9 26-22 26S28 54 28 38z" fill="#ffc233" ${O}/><path d="M28 22H12c0 18 6 26 18 27M72 22h16c0 18-6 26-18 27M50 64v14M32 86h36" fill="none" ${O} stroke-width="7"/>`);
export const PAUSE = svg('<rect x="26" y="22" width="17" height="56" rx="8" fill="currentColor"/><rect x="57" y="22" width="17" height="56" rx="8" fill="currentColor"/>');
export const GEAR = svg('<path d="M50 34a16 16 0 1 0 0 32 16 16 0 0 0 0-32zM43 8h14l3 12 9 4 11-6 10 10-6 11 4 9 12 3v14l-12 3-4 9 6 11-10 10-11-6-9 4-3 12H43l-3-12-9-4-11 6-10-10 6-11-4-9-12-3V49l12-3 4-9-6-11 10-10 11 6 9-4z" fill="currentColor" fill-rule="evenodd"/>', '-2 6 104 104');
export const UP = svg('<path d="M50 14L84 52H63v34H37V52H16z" fill="#3fe0c0" stroke="#2b1547" stroke-width="6" stroke-linejoin="round"/>');
export const PHONE = svg(`<g><rect x="30" y="10" width="40" height="80" rx="9" fill="#3fe0c0" ${O}/><rect x="37" y="20" width="26" height="54" rx="3" fill="#fff6ea"/><circle cx="50" cy="82" r="3" fill="#2b1547"/></g>`);
