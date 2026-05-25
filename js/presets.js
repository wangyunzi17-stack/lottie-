/**
 * Curated gradient presets (color stops & opacity stops)
 * Colors are represented as R, G, B in 0-1 range.
 */
window.GRADIENT_PRESETS = [
  {
    name: 'Sunset Glow',
    colors: [
      { offset: 0, r: 0.95, g: 0.26, b: 0.21 }, // Orange-Red
      { offset: 0.5, r: 0.98, g: 0.49, b: 0.13 }, // Orange
      { offset: 1, r: 1, g: 0.84, b: 0 } // Gold
    ],
    opacities: [
      { offset: 0, alpha: 1 },
      { offset: 1, alpha: 1 }
    ]
  },
  {
    name: 'Neon Ocean',
    colors: [
      { offset: 0, r: 0, g: 0.95, b: 0.96 }, // Cyan
      { offset: 0.5, r: 0.1, g: 0.45, b: 0.94 }, // Royal Blue
      { offset: 1, r: 0.46, g: 0.11, b: 0.93 } // Purple
    ],
    opacities: [
      { offset: 0, alpha: 1 },
      { offset: 1, alpha: 1 }
    ]
  },
  {
    name: 'Aurora Borealis',
    colors: [
      { offset: 0, r: 0.05, g: 0.91, b: 0.53 }, // Mint Green
      { offset: 0.6, r: 0, g: 0.72, b: 0.83 }, // Teal
      { offset: 1, r: 0.4, g: 0.12, b: 0.92 } // Indigo
    ],
    opacities: [
      { offset: 0, alpha: 1 },
      { offset: 1, alpha: 1 }
    ]
  },
  {
    name: 'Solar Flare',
    colors: [
      { offset: 0, r: 1, g: 0.18, b: 0.33 }, // Coral
      { offset: 1, r: 1, g: 0.76, b: 0.03 } // Yellow
    ],
    opacities: [
      { offset: 0, alpha: 1 },
      { offset: 1, alpha: 1 }
    ]
  },
  {
    name: 'Sleek Cyberpunk',
    colors: [
      { offset: 0, r: 1, g: 0, b: 0.5 }, // Hot Magenta
      { offset: 0.5, r: 0.5, g: 0, b: 1 }, // Deep Indigo
      { offset: 1, r: 0, g: 1, b: 1 } // Electric Cyan
    ],
    opacities: [
      { offset: 0, alpha: 1 },
      { offset: 0.8, alpha: 0.9 },
      { offset: 1, alpha: 0.2 } // Fade out at the edge
    ]
  },
  {
    name: 'Forest Mist',
    colors: [
      { offset: 0, r: 0.04, g: 0.3, b: 0.24 }, // Dark Forest
      { offset: 0.5, r: 0.22, g: 0.55, b: 0.42 }, // Sage Green
      { offset: 1, r: 0.8, g: 0.92, b: 0.85 } // Pale Green-Grey
    ],
    opacities: [
      { offset: 0, alpha: 1 },
      { offset: 1, alpha: 0.8 }
    ]
  },
  {
    name: 'Royal Velvet',
    colors: [
      { offset: 0, r: 0.31, g: 0.03, b: 0.51 }, // Deep Purple
      { offset: 1, r: 0.92, g: 0.18, b: 0.55 } // Plum Pink
    ],
    opacities: [
      { offset: 0, alpha: 1 },
      { offset: 1, alpha: 1 }
    ]
  },
  {
    name: 'Glass Ice',
    colors: [
      { offset: 0, r: 1, g: 1, b: 1 }, // White
      { offset: 1, r: 0.68, g: 0.85, b: 0.9 } // Ice Blue
    ],
    opacities: [
      { offset: 0, alpha: 0.9 },
      { offset: 0.5, alpha: 0.4 },
      { offset: 1, alpha: 0.15 } // Clear fade-out for glass effects
    ]
  }
];

/**
 * Curated color palettes to easily copy individual hex colors or apply theme.
 */
window.COLOR_PALETTES = [
  {
    name: 'Nordic Chill',
    colors: ['#2E3440', '#3B4252', '#434C5E', '#4C566A', '#D8DEE9', '#E5E9F0', '#ECEFF4', '#8FBCBB', '#88C0D0', '#81A1C1']
  },
  {
    name: 'Synthwave Neon',
    colors: ['#FF0055', '#FF5E00', '#FFD600', '#00FF66', '#00FFFF', '#0077FF', '#7A00FF', '#FF00FF', '#1E1B29', '#0D0C15']
  },
  {
    name: 'Retro Pastels',
    colors: ['#FFB7B2', '#FFDAC1', '#E2F0CB', '#B5EAD7', '#C7CEEA', '#FFC6FF', '#BDE0FE', '#A2D2FF', '#FDFD96', '#FFCCD5']
  },
  {
    name: 'Desert Earth',
    colors: ['#264653', '#2A9D8F', '#E9C46A', '#F4A261', '#E76F51', '#A8DADC', '#457B9D', '#1D3557', '#F1FAEE', '#E63946']
  }
];
