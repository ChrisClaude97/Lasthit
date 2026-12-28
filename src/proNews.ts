/** News of professional Dota, by hand: only what already happened, each one with the page that tells it. The results are checked against the matches of the league before writing them. */
export interface ProNews { day: string; es: string; en: string; from: string; url: string }
export const PRO: ProNews[] = [
  { day: '2026-12-13', es: 'Team Liquid gana la DreamLeague Season 30: 3 a 2 a Team Yandex en la final, después de ir 0 a 2', en: 'Team Liquid wins DreamLeague Season 30: 3-2 against Team Yandex in the final, after being 0-2 down', from: 'TechnoSports', url: 'https://technosports.co.in/team-liquid-reverse-sweep-yandex-dreamleague-s30/' },
  { day: '2026-08-23', es: 'Team Spirit gana The International 2026 en Shanghái: 3 a 2 a Team Vision. Es su tercer Aegis', en: 'Team Spirit wins The International 2026 in Shanghai: 3-2 against Team Vision. It is their third Aegis', from: 'Dot Esports', url: 'https://dotesports.com/dota-2/news/team-spirit-champions-ti-2026' },
];
