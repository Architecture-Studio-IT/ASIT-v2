// Contours sur 36 × 36 ; pictogrammes sur 24 × 24, centrés dans le contour.
const box = 'M3 3H33V33H3Z';
const round = 'M10 2H26Q34 2 34 10V26Q34 34 26 34H10Q2 34 2 26V10Q2 2 10 2Z';
const hex = 'M18 1L33 9V27L18 35L3 27V9Z';
const cloud = 'M9 31A8 8 0 0 1 6 16A12 12 0 0 1 30 15A8 8 0 0 1 27 31Z';
const cylinder = 'M3 7C3 0 33 0 33 7V29C33 36 3 36 3 29ZM3 7C3 13 33 13 33 7';
export const NODE_SYMBOLS = {
  server: { shape: round, icon: 'M3 4H21V10H3ZM3 14H21V20H3ZM6 7H8M6 17H8' },
  switch: { shape: box, icon: 'M3 8H21L17 4M21 16H3L7 20M6 11V13M12 11V13M18 11V13' },
  router: {
    shape: hex,
    icon: 'M12 4V20M4 12H20M9 7L12 4L15 7M9 17L12 20L15 17M7 9L4 12L7 15M17 9L20 12L17 15',
  },
  firewall: {
    shape: 'M18 2L33 7V17Q32 29 18 35Q4 29 3 17V7Z',
    icon: 'M3 6H21V18H3ZM3 10H21M3 14H21M12 6V10M8 10V14M16 10V14M12 14V18',
  },
  storage: { shape: cylinder, icon: 'M3 14L6 7H18L21 14V19H3ZM3 14H21M6 16.5H8' },
  endpoint: { shape: round, icon: 'M2 4H22V16H2ZM12 16V20M7 20H17' },
  internet: {
    shape: 'M18 1A17 17 0 1 0 18 35A17 17 0 1 0 18 1',
    icon: 'M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2M12 2C6 6 6 18 12 22C18 18 18 6 12 2M2 12H22',
  },
  'cloud-gateway': { shape: cloud, icon: 'M4 13H20L16 9M12 6H6V20H12' },
  application: { shape: round, icon: 'M3 4H21V20H3ZM3 9H21M6 6.5H7' },
  middleware: { shape: hex, icon: 'M4 9L12 5L20 9L12 13ZM4 14L12 18L20 14' },
  database: {
    shape: cylinder,
    icon: 'M4 8C4 4 20 4 20 8V18C20 22 4 22 4 18ZM4 8C4 12 20 12 20 8M4 13C4 17 20 17 20 13',
  },
  'cloud-service': { shape: cloud, icon: 'M9 9L5 13L9 17M15 9L19 13L15 17M13 8L11 18' },
  'external-actor': {
    shape: round,
    icon: 'M12 3A4 4 0 1 0 12 11A4 4 0 1 0 12 3M4 21Q4 14 12 14Q20 14 20 21',
  },
} as const;

/**
 * Pourtour de chaque type de zone (NORMES_ET_DESIGNER §3.4) : la zone se reconnaît sans la couleur,
 * par son trait (plein, tireté, pointillé), son épaisseur et l'arrondi de ses coins.
 * `dasharray` absent = trait plein.
 */
export const ZONE_STROKES = {
  site: { pattern: 'solid', width: 3, radius: 6 },
  subnet: { pattern: 'dashed', width: 2, radius: 6, dasharray: '8 5' },
  dmz: { pattern: 'dotted', width: 3, radius: 6, dasharray: '0.5 6' },
  cloud: { pattern: 'solid', width: 2, radius: 32 },
  domain: { pattern: 'dashed', width: 2, radius: 12, dasharray: '14 4 3 4' },
} as const;
