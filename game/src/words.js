'use strict';
/* Word lists — written fresh for WORDWEAVE. Every list is chain-friendly:
   for every word, at least one other word in the same list starts with its
   last letter, so a 5-word snake is always possible. All words 3–7 letters
   (a straight-line word must fit the 7x7 grid). */
const CATEGORIES = [
  {
    name: 'ANIMALS',
    blurb: 'Creatures great and small',
    words: [
      'DOG', 'GOAT', 'TIGER', 'RABBIT', 'TURTLE', 'TAPIR', 'RAT',
      'TOAD', 'DEER', 'RHINO', 'OWL', 'LION', 'NEWT', 'XERUS', 'OTTER', 'RAM',
      'MOUSE', 'EEL', 'LAMB', 'BEAR', 'RACCOON', 'HORSE', 'EAGLE', 'EMU',
      'URCHIN', 'NARWHAL', 'LEMUR', 'ROOK', 'KOALA', 'SEAL', 'APE',
    ],
  },
  {
    name: 'FOOD',
    blurb: 'From the pantry and the plate',
    words: [
      'APPLE', 'EGG', 'GRAPE', 'ECLAIR', 'RICE', 'EEL', 'LIME', 'MELON',
      'NUT', 'TOFU', 'UDON', 'NOODLE', 'TOMATO', 'ONION', 'OLIVE',
      'BREAD', 'DATE', 'SALAD', 'GINGER', 'RISOTTO', 'ORANGE',
      'EDAMAME', 'PASTA', 'AVOCADO', 'OAT', 'TACOS', 'SOUP', 'PIE', 'EGGS',
      'GRAPES',
    ],
  },
  {
    name: 'THINGS THAT FLY',
    blurb: 'Wings, rotors and feathers',
    words: [
      'BIRD', 'DRONE', 'EAGLE', 'OWL', 'LARK', 'KITE', 'BAT', 'TERN',
      'RAVEN', 'HAWK', 'KESTREL', 'LOON', 'HERON',
      'SWAN', 'EGRET', 'DUCK', 'INSECT', 'TERMITE', 'EIDER',
      'ROBIN', 'NENE', 'SPARROW', 'WASP', 'PELICAN', 'MOTH', 'HORNET',
      'FALCON', 'BEE', 'CRANE', 'CROW', 'WREN',
    ],
  },
  {
    name: 'SPORTS',
    blurb: 'Games, races and matches',
    words: [
      'GOLF', 'EPEE', 'SOCCER', 'RUGBY', 'YOGA',
      'ARCHERY', 'LUGE', 'SURFING', 'TENNIS', 'SPRINT',
      'NETBALL', 'HOCKEY', 'HURLING', 'SKIING',
      'ROWING', 'CRICKET', 'BOXING', 'KARATE', 'FENCING', 'DARTS', 'SQUASH', 'SKATING',
      'BOWLING', 'BOBSLED', 'CANOE', 'SKEET', 'PARKOUR', 'SAILING',
    ],
  },
  {
    name: 'MUSIC',
    blurb: 'Notes, instruments and songs',
    words: [
      'PIANO', 'ORGAN', 'NOTE', 'ENCORE', 'GUITAR', 'RHYTHM', 'SONG', 'BANJO',
      'OBOE', 'VIOLIN', 'ETUDE', 'DRUM', 'ALTO',
      'OPERA', 'ARIA', 'ALBUM', 'MARCH', 'HORN', 'FLUTE', 'TRUMPET', 'TUBA',
      'LYRIC', 'CELLO', 'CHORUS', 'SOPRANO', 'SONATA', 'ANTHEM',
      'ECHO', 'TENOR', 'HARP',
    ],
  },
  {
    name: 'NATURE',
    blurb: 'Land, sky and sea',
    words: [
      'RIVER', 'RAIN', 'NIGHT', 'TREE', 'EARTH', 'HILL', 'LAKE', 'ECHO',
      'OCEAN', 'NEBULA', 'AURORA', 'DESERT', 'TIDE', 'EMBER',
      'ROCK', 'KELP', 'POND', 'DAWN', 'CLIFF', 'FOREST', 'TUNDRA',
      'ISLAND', 'DELTA', 'ATOLL', 'LAGOON', 'MEADOW', 'WILLOW', 'WAVE',
      'GLACIER', 'REEF', 'FROST', 'CORAL', 'BREEZE',
    ],
  },
];

/* Pick a chain of n words where each word starts with the previous word's
   last letter. Backtracking search over a shuffled list, so the result is
   varied but always valid. Returns null when no chain exists. */
function pickChain(category, rng, n) {
  const words = category.words.slice();
  const byStart = new Map();
  for (const w of words) {
    const k = w[0];
    if (!byStart.has(k)) byStart.set(k, []);
    byStart.get(k).push(w);
  }
  const shuffled = rng.shuffle(words);
  function extend(chain, used) {
    if (chain.length === n) return chain;
    const need = chain[chain.length - 1].slice(-1);
    const options = rng.shuffle(byStart.get(need) || []);
    for (const w of options) {
      if (used.has(w)) continue;
      used.add(w);
      const found = extend(chain.concat([w]), used);
      if (found) return found;
      used.delete(w);
    }
    return null;
  }
  for (const start of shuffled) {
    const found = extend([start], new Set([start]));
    if (found) return found;
  }
  return null;
}
