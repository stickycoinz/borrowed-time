/**
 * Where tonight is: the ship, or the World's Fair (?place=fair). The ship is the game's own ground, and most of its files
 * name her decks. Those rules stay asleep at the Fair because the Fair's floors have names of their own.
 */
export const FAIR = new URLSearchParams(location.search).get('place') === 'fair';
/** Seconds into the evening at the Fair when the fire starts and everybody runs. */
export const FIRE = 480;
/** The floor an evening starts on. */
export const HOME = FAIR ? 'Fair' : 'D';
/** The page for the other place, keeping whatever else the address says. */
export function placeUrl(fair) {
  const u = new URL(location.href); u.hash = ''; u.searchParams.delete('join');
  if (fair) u.searchParams.set('place', 'fair'); else u.searchParams.delete('place');
  return u.href;
}

/** The floors at the Fair, top to bottom as the map lists them: [its tab, its name]. */
export const FLOORS = { Fair: ['Fair', 'The Fair'], Intramural: ['Railway', 'Elevated railway'], Englewood: ['63rd St', 'Englewood'], Castle2: ['Hotel 2', 'Hotel, second floor'], Castle3: ['Hotel 3', 'Hotel, third floor'], CastleCellar: ['Cellar', 'Hotel cellar'] };
/** Englewood is six hundred metres down the line, further than a match sends in one number: it goes round without them. */
export const farOff = (deck) => (FAIR && (deck === 'Englewood' || /^Castle/.test(deck)) ? 600 : 0);
/** Floors one above another. The rest of the Fair's are places apart. */
export const STACK = FAIR ? ['CastleCellar', 'Englewood', 'Castle2', 'Castle3'] : ['Lower', 'F', 'E', 'D', 'C', 'B', 'A', 'Boat'];
export const floorName = (deck) => FLOORS[deck]?.[1] || (deck === 'Boat' ? 'Boat deck' : deck === 'Lower' ? 'Lower deck' : 'Deck ' + deck);
