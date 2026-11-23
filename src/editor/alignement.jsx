import { Extension } from '@tiptap/core';

const ALIGNEMENTS = ['left', 'center', 'right', 'justify'];

// Alignement du texte (gauche, centre, droite, justifié) pour les paragraphes et les titres.
// Stocké dans l'attribut `textAlign` du nœud et rendu en `style="text-align: …"`.
export const Alignement = Extension.create({
  name: 'alignement',

  addOptions() {
    return { types: ['paragraph', 'heading'] };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          textAlign: {
            default: null,
            parseHTML: (element) => {
              const v = element.style.textAlign;
              return ALIGNEMENTS.includes(v) ? v : null;
            },
            renderHTML: (attributes) => (
              attributes.textAlign ? { style: `text-align: ${attributes.textAlign}` } : {}
            ),
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      definirAlignement: (valeur) => ({ commands }) => {
        if (!ALIGNEMENTS.includes(valeur)) return false;
        return this.options.types
          .map((type) => commands.updateAttributes(type, { textAlign: valeur }))
          .some(Boolean);
      },
      retirerAlignement: () => ({ commands }) => (
        this.options.types.map((type) => commands.resetAttributes(type, 'textAlign')).some(Boolean)
      ),
    };
  },

  addKeyboardShortcuts() {
    return {
      'Mod-Shift-l': () => this.editor.commands.definirAlignement('left'),
      'Mod-Shift-e': () => this.editor.commands.definirAlignement('center'),
      'Mod-Shift-r': () => this.editor.commands.definirAlignement('right'),
      'Mod-Shift-j': () => this.editor.commands.definirAlignement('justify'),
    };
  },
});

// Alignement actif à la sélection (gauche par défaut)
export function alignementActif(editor) {
  for (const a of ['center', 'right', 'justify']) {
    if (editor.isActive({ textAlign: a })) return a;
  }
  return 'left';
}

// Icônes : quatre traits dont la longueur et la position changent
const TRAITS = {
  left: [[2, 14], [2, 9], [2, 14], [2, 9]],
  center: [[2, 14], [4.5, 9], [2, 14], [4.5, 9]],
  right: [[2, 14], [7, 9], [2, 14], [7, 9]],
  justify: [[2, 14], [2, 14], [2, 14], [2, 14]],
};

export function IconeAlignement({ type }) {
  return (
    <svg width="14" height="14" viewBox="0 0 18 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      {TRAITS[type].map(([x, l], i) => (
        <line key={i} x1={x + 1} x2={x + 1 + l - 2} y1={2 + i * 4} y2={2 + i * 4} />
      ))}
    </svg>
  );
}

export const OPTIONS_ALIGNEMENT = [
  { type: 'left', titre: 'Aligner à gauche', raccourci: 'L' },
  { type: 'center', titre: 'Centrer', raccourci: 'E' },
  { type: 'right', titre: 'Aligner à droite', raccourci: 'R' },
  { type: 'justify', titre: 'Justifier (aligné aux bordures)', raccourci: 'J' },
];
