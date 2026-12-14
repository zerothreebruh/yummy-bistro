// Category labels live server-side so the menu API can publish them and the
// frontend needs no hardcoded copy. Order here is the order of the tabs.
export const CATEGORY_ORDER = [
  'mengjesi', 'dreka', 'wraps', 'burgera', 'supa', 'sallata', 'pasta', 'risotto',
  'pica', 'sanduice_pice', 'biftek', 'kafe', 'pije_ftohta', 'embelsira', 'koktejle', 'long_drinks',
];

export const CATEGORY_LABELS = {
  mengjesi: { sq: 'Mëngjesi', en: 'Breakfast' },
  dreka: { sq: 'Dreka', en: 'Lunch' },
  wraps: { sq: 'Wraps', en: 'Wraps' },
  burgera: { sq: 'Burgera', en: 'Burgers' },
  supa: { sq: 'Supa', en: 'Soups' },
  sallata: { sq: 'Sallata', en: 'Salads' },
  pasta: { sq: 'Pasta', en: 'Pasta' },
  risotto: { sq: 'Risotto', en: 'Risotto' },
  pica: { sq: 'Pica', en: 'Pizza' },
  sanduice_pice: { sq: 'Sanduiçë me Brumë Pice', en: 'Pizza Dough Sandwiches' },
  biftek: { sq: 'Biftek & Pjata Kryesore', en: 'Steaks & Mains' },
  kafe: { sq: 'Kafe & Pije të Ngrohta', en: 'Coffee & Hot Drinks' },
  pije_ftohta: { sq: 'Pije të Ftohta & të Gazuara', en: 'Cold & Soft Drinks' },
  embelsira: { sq: 'Ëmbëlsira', en: 'Desserts' },
  koktejle: { sq: 'Koktejle & Pije Alkoolike', en: 'Cocktails & Alcohol' },
  long_drinks: { sq: 'Long Drinks', en: 'Long Drinks' },
};

/** Known categories first (fixed order), then any category an admin invented. */
export function listCategories(usedIds = []) {
  const known = CATEGORY_ORDER.filter(id => usedIds.includes(id) || usedIds.length === 0);
  const extra = [...new Set(usedIds)].filter(id => !CATEGORY_ORDER.includes(id)).sort();
  return [...known, ...extra].map(id => ({
    id,
    sq: CATEGORY_LABELS[id]?.sq || id.replace(/_/g, ' '),
    en: CATEGORY_LABELS[id]?.en || id.replace(/_/g, ' '),
  }));
}
