/**
 * What the player's six slots lack against these five rivals: the cheap answers of the first minutes and what shows whoever goes invisible.
 * The owner, Dec 28 2026: "el rango de la segunda habilidad de Zeus en vez de sugerir comprar una varita mágica si no la tengo en el inventario". A fact about a rival's skill isn't a tip; what to buy because of it is.
 * Pure, and only with what Valve's files say. Without having read the slots nothing is said to be missing.
 */
import { has } from '../coach/shop';
import { answers } from '../stats';
import type { Ability, Hero, Item } from '../types';
import { dec, num } from '../ui-text';
import type { Say } from './base';
import type { Cand } from './plays';

/** Skills cast over and over: each time one of them is seen casting nearby, a Magic Stick gets a charge. Checked against the game's file by a test: active, not the ultimate, back in 10 seconds or less from the first level, and not one that goes with an attack. */
export const FAST = ['zuus_arc_lightning', 'bristleback_quill_spray', 'batrider_sticky_napalm', 'skywrath_mage_arcane_bolt', 'leshrac_lightning_storm', 'shadow_demon_shadow_poison', 'storm_spirit_static_remnant', 'shredder_whirling_death', 'pugna_nether_blast', 'queenofpain_scream_of_pain', 'venomancer_plague_ward', 'necrolyte_death_pulse', 'bounty_hunter_shuriken_toss', 'tidehunter_anchor_smash', 'oracle_purifying_flames', 'winter_wyvern_splinter_blast', 'phantom_assassin_stifling_dagger', 'earthshaker_enchant_totem', 'lich_frost_nova', 'arc_warden_spark_wraith', 'abaddon_death_coil', 'nevermore_shadowraze1', 'dark_seer_ion_shell', 'dazzle_shadow_wave', 'death_prophet_carrion_swarm', 'crystal_maiden_frostbite', 'luna_lucent_beam', 'phantom_lancer_spirit_lance', 'slardar_slithereen_crush', 'slark_dark_pact', 'beastmaster_wild_axes', 'magnataur_empower', 'gyrocopter_rocket_barrage', 'puck_phase_shift', 'ancient_apparition_ice_vortex'];
/** One hit of magical damage of more than 75 by the second level: what an Infused Raindrop takes 120 from. Checked by the same test. */
export const HITS = ['zuus_arc_lightning', 'zuus_lightning_bolt', 'lina_dragon_slave', 'lina_light_strike_array', 'lion_impale', 'skywrath_mage_concussive_shot', 'pugna_nether_blast', 'queenofpain_scream_of_pain', 'crystal_maiden_crystal_nova', 'ogre_magi_fireblast', 'tiny_avalanche', 'tiny_toss', 'shadow_shaman_ether_shock', 'nevermore_shadowraze1', 'lich_frost_nova', 'storm_spirit_static_remnant', 'puck_illusory_orb', 'leshrac_split_earth', 'leshrac_lightning_storm', 'void_spirit_resonant_pulse', 'void_spirit_dissimilate', 'nyx_assassin_impale', 'earthshaker_fissure', 'magnataur_shockwave', 'keeper_of_the_light_illuminate', 'morphling_waveform', 'muerta_dead_shot', 'grimstroke_dark_artistry', 'rubick_fade_bolt', 'windrunner_powershot', 'necrolyte_death_pulse', 'kunkka_torrent', 'sven_storm_bolt', 'vengefulspirit_magic_missile', 'skeleton_king_hellfire_blast', 'arc_warden_spark_wraith', 'bounty_hunter_shuriken_toss', 'brewmaster_thunder_clap', 'centaur_double_edge', 'rattletrap_rocket_flare', 'death_prophet_carrion_swarm', 'dragon_knight_breathe_fire', 'earth_spirit_boulder_smash', 'gyrocopter_homing_missile', 'huskar_inner_fire', 'mars_spear', 'night_stalker_void', 'oracle_fortunes_end', 'oracle_purifying_flames', 'sandking_burrowstrike', 'snapfire_scatterblast', 'techies_sticky_bomb', 'tidehunter_gush', 'void_spirit_aether_remnant', 'winter_wyvern_splinter_blast'];
/** Valve's own numbers of the three cheap items, compared with the game's text by a test. */
export const STICK = { each: 15, range: 1200, magic_stick: 10, magic_wand: 20, drop: 120, over: 75, times: 6 };
export const SEE = ['dust', 'ward_sentry', 'ward_dispenser', 'gem'];
/** From these seconds and until these ones each is worth its slot. Raindrops are sold from 3:00. */
export const STICKS = [0, 720], DROPS = [180, 840], WAND = 240, SEEN = { help: 240, core: 1200, last: 420 };
const secs = (v: number, l: 'es' | 'en') => (Number.isInteger(v) ? num(v, l) : dec(v, l));
const both = (f: (l: 'es' | 'en', es: boolean) => string): Say => [f('es', true), f('en', false)], first = (v: Ability['cd']) => Number(Array.isArray(v) ? v[0] : v);
/** Its quickest skill, if it has one of those. */
export const fastOf = (h: Hero): Ability | null => h.ab.filter((a) => FAST.includes(a.code)).sort((a, b) => first(a.cd) - first(b.cd))[0] ?? null;
export const hitsOf = (h: Hero): Ability[] => h.ab.filter((a) => HITS.includes(a.code) && a.key !== 'R');

export interface Asked { t: number; pos: number; foes: Hero[]; rival?: number[]; items: string[] | null; gold: number | null; goods: Record<string, Item>; name: (k: string) => string }
export function needs({ t, pos, foes, rival = [], items, gold, goods, name }: Asked): Cand[] {
  if (!items) return []; const out: Cand[] = [], got = (l: string[]) => l.some((k) => has(items, k, goods)), near = (h: Hero) => (rival.includes(h.id) ? 1 : 0), bag: Say = ['No está en tus 6 casillas; lo que haya en la mochila no se ve.', "It isn't in your 6 slots; what is in the backpack is not seen."];
  const add = (id: string, p: number, foe: Hero, item: string, line: Say, why: Say, x: Partial<Cand> = {}) => out.push({ id, kind: 'item', of: 'shop', tone: 'green', calm: true, p, foe: foe.id, item, line, why, ...x });
  // 1. Somebody casts all the time: each cast near them is life and mana for whoever has a stick.
  const quick = foes.flatMap((h) => { const a = fastOf(h); return a ? [{ h, a, cd: first(a.cd) }] : []; }).sort((a, b) => near(b.h) - near(a.h) || a.cd - b.cd)[0];
  if (quick && t >= STICKS[0] && t <= STICKS[1] && !got(['magic_stick'])) {
    const k = t >= WAND && (gold === null || gold >= goods.magic_wand.c) ? 'magic_wand' : 'magic_stick', I = name(k), c = goods[k].c, { h, a, cd } = quick;
    add('need:stick', near(h) ? 70 : 63, h, k, both((l, es) => (es ? `Compra ${I} (${c}): carga con cada ${a.en} de ${h.name} (vuelve en ${secs(cd, l)} s)` : `Buy ${I} (${c}): it charges with every ${a.en} of ${h.name} (back in ${secs(cd, l)} s)`)), both((l, es) => (es ? `Cada carga cura ${STICK.each} de vida y ${STICK.each} de maná al momento, hasta ${STICK[k]} cargas. Se carga cuando ves a un rival lanzar un poder a ${num(STICK.range, l)} o menos. ${bag[0]}` : `Each charge heals ${STICK.each} health and ${STICK.each} mana at once, up to ${STICK[k]} charges. It charges when you see an enemy cast a skill within ${num(STICK.range, l)}. ${bag[1]}`)), { skill: a.code });
  }
  // 2. Magical hits, one after another: two rivals who have them, or the one in front with two.
  const magic = foes.map((h) => ({ h, l: hitsOf(h) })).filter((x) => x.l.length).sort((a, b) => near(b.h) - near(a.h) || b.l.length - a.l.length), one = magic[0];
  if (one && (one.l.length >= 2 || magic.length >= 2) && t >= DROPS[0] && t <= DROPS[1] && !got(['infused_raindrop'])) {
    const I = name('infused_raindrop'), c = goods.infused_raindrop.c, /** The second one only while the line still fits on its card. */ two = magic.slice(1).find((x) => one.h.name.length + x.h.name.length <= 20)?.h;
    add('need:drops', near(one.h) ? 61 : 55, one.h, 'infused_raindrop', both((_, es) => (es ? `Compra ${I} (${c}): quita ${STICK.drop} a cada golpe mágico de ${one.h.name}${two ? ` y ${two.name}` : ''}, ${STICK.times} veces` : `Buy ${I} (${c}): it takes ${STICK.drop} off each magical hit of ${one.h.name}${two ? ` and ${two.name}` : ''}, ${STICK.times} times`)), both((_, es) => (es ? `Sirve con golpes de más de ${STICK.over}, como ${one.l.map((a) => a.en).join(' y ')}. ${bag[0]}` : `It works on hits of more than ${STICK.over}, such as ${one.l.map((a) => a.en).join(' and ')}. ${bag[1]}`)), { skill: one.l[0].code });
  }
  // 3. Somebody goes invisible and nothing of theirs shows them. With the ultimate, not before they can have it.
  const hidden = (answers(foes).find((x) => x.purpose === 'sight')?.why ?? []).filter((x) => t >= (x.a.key === 'R' ? SEEN.last : 0)).sort((a, b) => near(b.h) - near(a.h))[0], help = pos >= 4;
  if (hidden && t >= (help ? SEEN.help : SEEN.core) && !got(SEE)) {
    const { h, a } = hidden, k = help ? 'ward_sentry' : 'dust', other = help ? 'dust' : 'ward_sentry';
    add('need:see', 59, h, k, both((_, es) => (es ? `Nada de lo que llevas muestra a ${h.name} invisible: compra ${name(k)} (${goods[k].c})` : `Nothing you carry shows ${h.name} when invisible: buy ${name(k)} (${goods[k].c})`)), both((_, es) => (es ? `Se esconde con ${a.en}. ${name(other)} (${goods[other].c}) también lo muestra. ${bag[0]}` : `They hide with ${a.en}. ${name(other)} (${goods[other].c}) shows them too. ${bag[1]}`)), { skill: a.code, again: 720 });
  }
  return out;
}

/** Skills they have to stand still for: any stun ends them. */
export const CUT = ['bane_fiends_grip', 'crystal_maiden_freezing_field', 'enigma_black_hole', 'pugna_life_drain', 'shadow_shaman_shackles', 'witch_doctor_death_ward'];
/** The player's own stun or hex, if it is something to press. */
export const stunOf = (h: Hero): Ability | undefined => h.ab.find((o) => o.t !== 'passive' && !!o.ctl && ['stun', 'hex'].includes(o.ctl.e) && !o.ctl.wall);
/** Ultimates that hold for 2 seconds or more through Black King Bar. */
export const throughOf = (h: Hero): Ability | undefined => h.ab.find((a) => a.key === 'R' && a.bkb === true && !!a.ctl && Number(a.ctl.s.at(-1) ?? 0) >= 2);
/**
 * What to keep for whom, for the rivals who have no lines of their own (base.ts): the stun that ends what they channel, and the ultimate a Black King Bar doesn't stop.
 * Both change what the player does with something they have; neither says what a skill is.
 */
export function keeps({ t, me, pos, foes, items, goods, name }: { t: number; me: Hero; pos: number; foes: Hero[]; items: string[] | null; goods: Record<string, Item>; name: (k: string) => string }): Cand[] {
  const out: Cand[] = [], mine = stunOf(me);
  if (mine && t >= 420) for (const h of foes) { const a = h.ab.find((x) => CUT.includes(x.code)); if (a) out.push({ id: `cut:${h.id}`, kind: 'skill', tone: 'yellow', p: 39, foe: h.id, skill: a.code, own: mine.code, line: [`Guarda ${mine.en} para ${h.name}: corta ${a.en}, que lanza sin moverse`, `Keep ${mine.en} for ${h.name}: it ends ${a.en}, which they cast standing still`], why: ['Es un poder canalizado: un aturdimiento lo termina en el acto. Si lo gastas antes en otro, les entra completo.', 'It is channelled: a stun ends it at once. Use it on somebody else before and you take all of it.'] }); }
  if (pos >= 1 && pos <= 3 && t >= 900) for (const h of foes) {
    const a = throughOf(h); if (!a) continue; const s = Number(a.ctl!.s.at(-1)), S = name('sphere'), block = !!a.aim && !has(items ?? [], 'sphere', goods);
    out.push({ id: `past:${h.id}`, kind: 'skill', tone: 'red', p: has(items ?? [], 'black_king_bar', goods) ? 48 : 38, foe: h.id, skill: a.code, ...(block ? { item: 'sphere' } : {}), line: block ? [`BKB no para ${a.en} de ${h.name}, ${S} sí: cómprala si eres su objetivo`, `BKB doesn't stop ${a.en} of ${h.name}, ${S} does: buy it if they go for you`] : [`BKB no para ${a.en} de ${h.name}: entra cuando ya lo haya gastado`, `BKB doesn't stop ${a.en} of ${h.name}: go in once they have used it`], why: both((l, es) => (es ? `Dura hasta ${secs(s, l)} s y atraviesa la inmunidad, según el archivo del juego de este parche.` : `It lasts up to ${secs(s, l)} s and goes through the immunity, by the game's file of this patch.`)) });
  }
  return out;
}
