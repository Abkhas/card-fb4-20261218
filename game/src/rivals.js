// The twelve rivals of the campaign ladder, with stats, bait cycles and portrait specs.
export const RIVALS = [
  {
    id: 'sable', name: 'Madame Sable', callout: 'SABLE', title: 'The Pawnbroker',
    hp: 100, then: [9, 10, 11],
    baits: [{ type: 'halve', ward: 6 }, { type: 'halve', ward: 6 }, { type: 'cut', cut: 4, ward: 5 }],
    quote: 'Every hour has a price, dear.',
    portrait: { skin: '#e8b99c', coat: '#4a1f4f', coat2: '#2a1233', hat: 'wide', hatColor: '#2a1233', accent: '#ffd166', hair: '#1b1024', eye: '#ffd166', lips: '#b23a48', accessory: 'monocle', extra: 'feather' },
  },
  {
    id: 'tallyman', name: 'The Tallyman', callout: 'TALLYMAN', title: 'Keeper of Debts',
    hp: 100, then: [10, 10, 11],
    baits: [{ type: 'cut', cut: 5, ward: 4 }, { type: 'halve', ward: 5 }, { type: 'cut', cut: 6, ward: 5 }],
    quote: 'I have counted your mistakes already.',
    portrait: { skin: '#d9a77f', coat: '#1f4a3a', coat2: '#123026', hat: 'cap', hatColor: '#3b2a1c', accent: '#c9e265', hair: '#3a2a1e', eye: '#2d1c12', lips: '#7a4034', accessory: 'spectacles', extra: 'ink' },
  },
  {
    id: 'quill', name: 'Widow Quill', callout: 'WIDOW QUILL', title: 'The Archivist',
    hp: 102, then: [10, 11, 11],
    baits: [{ type: 'halve', ward: 5 }, { type: 'cut', cut: 5, ward: 5 }, { type: 'halve', ward: 6 }],
    quote: 'Your name is already in the ledger.',
    portrait: { skin: '#f0d0bd', coat: '#3a2a63', coat2: '#22183e', hat: 'bonnet', hatColor: '#5b3d7a', accent: '#f2e6c9', hair: '#e8e2d4', eye: '#4a6b8a', lips: '#8a3a52', accessory: 'spectacles', extra: 'quill' },
  },
  {
    id: 'brass', name: 'Bishop Brass', callout: 'BISHOP BRASS', title: 'The Clockmaker',
    hp: 102, then: [11, 11, 12],
    baits: [{ type: 'cut', cut: 4, ward: 6 }, { type: 'halve', ward: 6 }, { type: 'cut', cut: 5, ward: 6 }],
    quote: 'Tick. I do not forgive a late hand.',
    portrait: { skin: '#c98f6a', coat: '#7a3d1c', coat2: '#4a2410', hat: 'mitre', hatColor: '#b5762e', accent: '#ffe08a', hair: '#d8d0c0', eye: '#2b1a12', lips: '#6b3328', accessory: 'goggles', extra: 'beard' },
  },
  {
    id: 'vane', name: 'Mistress Vane', callout: 'MISTRESS VANE', title: 'The Weather Clerk',
    hp: 104, then: [11, 12, 12],
    baits: [{ type: 'halve', ward: 6 }, { type: 'cut', cut: 5, ward: 6 }, { type: 'halve', ward: 7 }],
    quote: 'The wind is mine; your luck is not.',
    portrait: { skin: '#e3b28f', coat: '#1e4d66', coat2: '#123244', hat: 'tall', hatColor: '#163b52', accent: '#38d6f5', hair: '#2a1d1a', eye: '#38d6f5', lips: '#a84a58', accessory: 'compass', extra: 'collar' },
  },
  {
    id: 'ember', name: 'Doctor Ember', callout: 'DOCTOR EMBER', title: 'The Alchemist',
    hp: 104, then: [12, 12, 13],
    baits: [{ type: 'cut', cut: 6, ward: 5 }, { type: 'halve', ward: 6 }, { type: 'cut', cut: 6, ward: 6 }],
    quote: 'One spark is all I need.',
    portrait: { skin: '#d99b7c', coat: '#6b1f1f', coat2: '#3e1010', hat: 'none', hatColor: '#3e1010', accent: '#ff9f1c', hair: '#3a1a12', eye: '#ffb347', lips: '#7a2a2a', accessory: 'goggles', extra: 'vial' },
  },
  {
    id: 'locksmith', name: 'The Locksmith', callout: 'LOCKSMITH', title: 'Keeper of Keys',
    hp: 106, then: [12, 13, 13],
    baits: [{ type: 'halve', ward: 7 }, { type: 'cut', cut: 6, ward: 6 }, { type: 'halve', ward: 7 }],
    quote: 'Every lock has a second side.',
    portrait: { skin: '#b9825f', coat: '#173a3a', coat2: '#0d2424', hat: 'hood', hatColor: '#1f4a4a', accent: '#ffd166', hair: '#1a1210', eye: '#9be85a', lips: '#5a3028', accessory: 'lens', extra: 'keys' },
  },
  {
    id: 'moth', name: 'Captain Moth', callout: 'CAPTAIN MOTH', title: 'Night Watch',
    hp: 106, then: [12, 13, 13],
    baits: [{ type: 'cut', cut: 5, ward: 6 }, { type: 'halve', ward: 7 }, { type: 'cut', cut: 6, ward: 7 }],
    quote: 'The night watches back.',
    portrait: { skin: '#c99572', coat: '#3a3f55', coat2: '#222638', hat: 'captain', hatColor: '#1b2033', accent: '#b18cff', hair: '#2b2b33', eye: '#c9b8ff', lips: '#6b3f3f', accessory: 'moth', extra: 'scarf' },
  },
  {
    id: 'auctioneer', name: 'The Auctioneer', callout: 'AUCTIONEER', title: 'Voice of the Gavel',
    hp: 108, then: [13, 13, 14],
    baits: [{ type: 'halve', ward: 7 }, { type: 'cut', cut: 6, ward: 7 }, { type: 'halve', ward: 8 }],
    quote: 'Do I hear fourteen? Sold.',
    portrait: { skin: '#e0ad8d', coat: '#5a1f3a', coat2: '#341022', hat: 'tophat', hatColor: '#1d1424', accent: '#ffd166', hair: '#2a1a1a', eye: '#2b1a12', lips: '#8a3a4a', accessory: 'gavel', extra: 'cravat' },
  },
  {
    id: 'hush', name: 'Lady Hush', callout: 'LADY HUSH', title: 'The Masked Patron',
    hp: 108, then: [13, 14, 14],
    baits: [{ type: 'cut', cut: 6, ward: 7 }, { type: 'halve', ward: 8 }, { type: 'cut', cut: 7, ward: 7 }],
    quote: 'Shh. The Bell is listening.',
    portrait: { skin: '#f0d6c8', coat: '#3d2463', coat2: '#25143e', hat: 'veil', hatColor: '#4a2a7a', accent: '#e6d8ff', hair: '#1c1424', eye: '#b18cff', lips: '#a83a5a', accessory: 'mask', extra: 'finger' },
  },
  {
    id: 'clockwright', name: 'The Clockwright', callout: 'CLOCKWRIGHT', title: 'Master of Hours',
    hp: 110, then: [14, 14, 15],
    baits: [{ type: 'halve', ward: 8 }, { type: 'cut', cut: 7, ward: 7 }, { type: 'halve', ward: 8 }],
    quote: 'I built the hour that ends you.',
    portrait: { skin: '#c58e6c', coat: '#1d3566', coat2: '#10213f', hat: 'crown', hatColor: '#d99a2b', accent: '#38d6f5', hair: '#d9d4c8', eye: '#38d6f5', lips: '#5a3028', accessory: 'goggles', extra: 'gear' },
  },
  {
    id: 'toll', name: 'Grandmaster Toll', callout: 'GRANDMASTER TOLL', title: 'The Last Bellringer',
    hp: 112, then: [14, 15, 15],
    baits: [{ type: 'cut', cut: 7, ward: 8 }, { type: 'halve', ward: 8 }, { type: 'cut', cut: 8, ward: 8 }],
    quote: 'When the Bell stops, so do you.',
    portrait: { skin: '#b98363', coat: '#221a2e', coat2: '#120d1a', hat: 'bell', hatColor: '#b5762e', accent: '#ffe08a', hair: '#e6e0d2', eye: '#ffd166', lips: '#4a2824', accessory: 'cracked', extra: 'beard' },
  },
];

export const RIVAL_BY_ID = Object.fromEntries(RIVALS.map((rival) => [rival.id, rival]));

export function validateRivalData() {
  return {
    rivals: RIVALS.length,
    uniqueIds: new Set(RIVALS.map((rival) => rival.id)).size,
    uniqueNames: new Set(RIVALS.map((rival) => rival.name)).size,
  };
}
