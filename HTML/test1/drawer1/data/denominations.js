'use strict';

const BILLS = [100, 50, 20, 10, 5, 1].map((n) => ({ id: `b${n}`, cents: n * 100, name: `$${n} bills` }));
const COINS = [
  { id: 'quarter', name: 'Quarters', cents: 25, roll: 40 },
  { id: 'dime', name: 'Dimes', cents: 10, roll: 50 },
  { id: 'nickel', name: 'Nickels', cents: 5, roll: 40 },
  { id: 'penny', name: 'Pennies', cents: 1, roll: 50 },
];
const ROLLS = COINS.map((c) => ({
  id: `${c.id}Roll`,
  cents: c.cents * c.roll,
  name: `Rolls of ${c.name.toLowerCase()}`,
}));
// Largest first; a bill comes before a roll worth the same.
const ALL = [...BILLS, ...ROLLS, ...COINS].sort((a, b) => b.cents - a.cents);
