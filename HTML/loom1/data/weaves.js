'use strict';

const DYES = {
  Indigo: '#24407a',
  Woad: '#86a9c4',
  Madder: '#b23a30',
  Weld: '#dcae33',
  Walnut: '#573d30',
  Undyed: '#f1ece0',
};
const TWILL = ['1100', '0110', '0011', '1001'];
const PLAIN = ['1010', '0101', '1010', '0101'];
const WEAVES = {
  'Plain weave': { thread: [0, 1, 2, 3], tread: [0, 1], tie: PLAIN, warp: ['Indigo'], weft: ['Undyed'] },
  Basket: { thread: [0, 0, 1, 1], tread: [0, 0, 1, 1], tie: PLAIN, warp: ['Walnut'], weft: ['Weld'] },
  Twill: { thread: [0, 1, 2, 3], tread: [0, 1, 2, 3], tie: TWILL, warp: ['Indigo'], weft: ['Woad'] },
  Herringbone: {
    thread: [0, 1, 2, 3, 0, 1, 2, 3, 1, 0, 3, 2, 1, 0, 3, 2],
    tread: [0, 1, 2, 3],
    tie: TWILL,
    warp: ['Walnut'],
    weft: ['Undyed'],
  },
  Diamonds: {
    thread: [0, 1, 2, 3, 2, 1],
    tread: [0, 1, 2, 3, 2, 1],
    tie: TWILL,
    warp: ['Madder'],
    weft: ['Undyed'],
  },
  Houndstooth: {
    thread: [0, 1, 2, 3],
    tread: [0, 1, 2, 3],
    tie: TWILL,
    warp: ['Indigo', 'Undyed'],
    weft: ['Indigo', 'Undyed'],
  },
  Rosepath: {
    thread: [0, 1, 2, 3, 0, 3, 2, 1],
    tread: [0, 1, 2, 3, 0, 3, 2, 1],
    tie: ['1100', '0110', '0011', '1001'],
    warp: ['Undyed'],
    weft: ['Madder'],
  },
};
