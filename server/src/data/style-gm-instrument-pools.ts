import type { GMInstrumentPool, GMInstrumentPoolItem } from '../types/composition';
import { GM_MELODIC } from './gm-instruments';

function gm(program: number, family: string, weight: number, hint: string): GMInstrumentPoolItem {
  return {
    program,
    programName: GM_MELODIC[program] || `GM ${program}`,
    family,
    weight,
    enabled: true,
    hint,
  };
}

function pool(
  primary: GMInstrumentPoolItem[],
  harmony: GMInstrumentPoolItem[],
  texture: GMInstrumentPoolItem[],
): GMInstrumentPool {
  return { primary, harmony, texture };
}

const emotionalTrap = pool(
  [gm(24, 'guitar', 92, 'nylon guitar arpeggio'), gm(25, 'guitar', 82, 'steel guitar loop'), gm(0, 'piano', 78, 'sad piano top line'), gm(5, 'keys', 78, 'Rhodes melody and chords'), gm(10, 'bell', 70, 'music box hook'), gm(14, 'bell', 62, 'soft bell motif'), gm(73, 'flute', 46, 'breathy hook'), gm(80, 'lead', 42, 'soft square lead'), gm(89, 'pad', 42, 'pad chord melody'), gm(11, 'keys', 36, 'vibraphone phrase')],
  [gm(5, 'keys', 88, 'Rhodes chord bed'), gm(0, 'piano', 82, 'open piano chords'), gm(89, 'pad', 72, 'warm pad support'), gm(88, 'pad', 58, 'airy pad'), gm(24, 'guitar', 55, 'guitar harmony'), gm(4, 'keys', 46, 'Wurlitzer warmth'), gm(52, 'choir', 36, 'quiet vocal pad'), gm(48, 'strings', 32, 'soft string layer')],
  [gm(98, 'fx', 58, 'crystal ear candy'), gm(99, 'fx', 48, 'atmospheric wash'), gm(76, 'flute', 36, 'breathy color'), gm(49, 'strings', 34, 'slow strings tail'), gm(94, 'pad', 42, 'halo shimmer'), gm(53, 'choir', 30, 'voice ooh texture'), gm(120, 'fx', 18, 'guitar fret noise accent'), gm(96, 'fx', 28, 'rain texture')],
);

export const STYLE_GM_INSTRUMENT_POOLS: Record<string, GMInstrumentPool> = {
  trap: emotionalTrap,
  'melodic-rap': emotionalTrap,
  'melodic-trap': emotionalTrap,
  'pain-rap': pool(
    [gm(24, 'guitar', 95, 'sad fingerpicked guitar'), gm(0, 'piano', 88, 'lonely piano motif'), gm(5, 'keys', 82, 'Rhodes emotional loop'), gm(10, 'bell', 68, 'fragile music box'), gm(25, 'guitar', 64, 'steel guitar hook'), gm(73, 'flute', 48, 'soft breathy melody'), gm(14, 'bell', 42, 'distant bell'), gm(89, 'pad', 38, 'melancholy pad melody'), gm(52, 'choir', 32, 'vocal-like line'), gm(11, 'keys', 34, 'soft vibraphone')],
    [gm(5, 'keys', 88, 'warm Rhodes chords'), gm(0, 'piano', 86, 'open sad piano'), gm(89, 'pad', 78, 'warm ambient pad'), gm(24, 'guitar', 62, 'guitar chord support'), gm(88, 'pad', 58, 'new age pad bed'), gm(4, 'keys', 46, 'soft Wurlitzer'), gm(48, 'strings', 38, 'low strings support'), gm(52, 'choir', 36, 'choir pad')],
    [gm(99, 'fx', 62, 'wide atmosphere'), gm(98, 'fx', 52, 'crystal tear accent'), gm(94, 'pad', 50, 'halo pad tail'), gm(49, 'strings', 42, 'slow string swell'), gm(76, 'flute', 38, 'air noise color'), gm(96, 'fx', 34, 'rain ambience'), gm(53, 'choir', 30, 'voice ooh texture'), gm(120, 'fx', 24, 'guitar fret detail')],
  ),
  'dark-trap': pool(
    [gm(14, 'bell', 96, 'dark bell hook'), gm(9, 'bell', 78, 'icy glock motif'), gm(81, 'lead', 78, 'saw lead stab'), gm(80, 'lead', 66, 'square lead motif'), gm(92, 'pad', 58, 'bowed pad melody'), gm(24, 'guitar', 55, 'minor guitar loop'), gm(10, 'bell', 54, 'music box tension'), gm(52, 'choir', 48, 'dark choir phrase'), gm(48, 'strings', 46, 'string stab'), gm(4, 'keys', 42, 'gritty Wurlitzer')],
    [gm(92, 'pad', 88, 'bowed glass chord bed'), gm(89, 'pad', 78, 'warm dark pad'), gm(52, 'choir', 66, 'choir harmony'), gm(4, 'keys', 56, 'gritty keys'), gm(5, 'keys', 48, 'dark Rhodes support'), gm(48, 'strings', 52, 'string tension'), gm(19, 'organ', 36, 'church organ color'), gm(0, 'piano', 34, 'low piano chords')],
    [gm(98, 'fx', 68, 'crystal dark accent'), gm(99, 'fx', 58, 'dark atmosphere'), gm(96, 'fx', 44, 'rainy texture'), gm(49, 'strings', 42, 'slow tension strings'), gm(55, 'hit', 34, 'orchestra hit accent'), gm(119, 'fx', 28, 'reverse cymbal transition'), gm(76, 'flute', 26, 'blown bottle texture'), gm(94, 'pad', 36, 'halo unease')],
  ),
  'cloud-rap': pool(
    [gm(89, 'pad', 92, 'warm pad chord melody'), gm(88, 'pad', 82, 'airy new age pad loop'), gm(5, 'keys', 80, 'soft Rhodes loop'), gm(75, 'flute', 62, 'floating pan flute motif'), gm(10, 'bell', 60, 'distant music box'), gm(98, 'fx', 55, 'crystal melodic accent'), gm(24, 'guitar', 52, 'washed guitar arpeggio'), gm(73, 'flute', 50, 'soft flute phrase'), gm(94, 'pad', 48, 'halo pad topline'), gm(11, 'keys', 42, 'vibraphone cloud motif')],
    [gm(89, 'pad', 94, 'warm cloud bed'), gm(88, 'pad', 82, 'new age pad harmony'), gm(99, 'fx', 72, 'atmospheric chord wash'), gm(5, 'keys', 68, 'Rhodes harmony'), gm(94, 'pad', 62, 'halo support'), gm(52, 'choir', 48, 'choir haze'), gm(0, 'piano', 40, 'soft piano chords'), gm(50, 'strings', 36, 'synth strings bed')],
    [gm(98, 'fx', 78, 'crystal shimmer'), gm(99, 'fx', 74, 'wide atmosphere'), gm(96, 'fx', 54, 'rain wash'), gm(76, 'flute', 50, 'breathy texture'), gm(94, 'pad', 58, 'halo tail'), gm(53, 'choir', 42, 'voice ooh haze'), gm(122, 'fx', 24, 'seashore ambience'), gm(102, 'fx', 34, 'echo texture')],
  ),
  'ambient-trap': pool(
    [gm(88, 'pad', 92, 'ambient pad melody'), gm(89, 'pad', 88, 'warm sustained motif'), gm(94, 'pad', 78, 'halo chord melody'), gm(99, 'fx', 68, 'atmospheric tonal loop'), gm(5, 'keys', 58, 'soft Rhodes fragments'), gm(75, 'flute', 48, 'distant flute line'), gm(98, 'fx', 46, 'crystal tone'), gm(52, 'choir', 44, 'choir melody'), gm(24, 'guitar', 38, 'washed guitar phrase'), gm(0, 'piano', 34, 'minimal piano notes')],
    [gm(88, 'pad', 94, 'wide new age bed'), gm(89, 'pad', 90, 'warm pad bed'), gm(94, 'pad', 82, 'halo harmony'), gm(95, 'pad', 74, 'sweep pad movement'), gm(99, 'fx', 62, 'atmospheric harmony'), gm(52, 'choir', 54, 'choir pad'), gm(50, 'strings', 44, 'synth string wash'), gm(5, 'keys', 32, 'distant Rhodes')],
    [gm(99, 'fx', 86, 'atmosphere wash'), gm(96, 'fx', 68, 'rain texture'), gm(98, 'fx', 62, 'crystal glints'), gm(102, 'fx', 52, 'echo motion'), gm(94, 'pad', 58, 'halo tail'), gm(119, 'fx', 36, 'reverse swell'), gm(76, 'flute', 34, 'bottle air'), gm(122, 'fx', 24, 'environment layer')],
  ),
  rage: pool(
    [gm(81, 'lead', 96, 'distorted saw hook'), gm(80, 'lead', 86, 'square synth riff'), gm(87, 'lead', 78, 'bass lead motif'), gm(82, 'lead', 62, 'arcade lead'), gm(84, 'lead', 58, 'charang stab'), gm(90, 'pad', 56, 'polysynth chord riff'), gm(62, 'brass', 42, 'synth brass hit'), gm(100, 'fx', 40, 'brightness hook'), gm(14, 'bell', 34, 'metallic hook'), gm(92, 'pad', 32, 'aggressive pad color')],
    [gm(90, 'pad', 88, 'polysynth chord stack'), gm(81, 'lead', 70, 'saw chord stab'), gm(62, 'brass', 62, 'synth brass support'), gm(89, 'pad', 54, 'warm backing pad'), gm(95, 'pad', 50, 'sweep pad lift'), gm(50, 'strings', 42, 'synth strings layer'), gm(4, 'keys', 26, 'thin key support'), gm(14, 'bell', 24, 'metallic doubling')],
    [gm(100, 'fx', 72, 'bright impact'), gm(98, 'fx', 56, 'crystal lift'), gm(119, 'fx', 54, 'reverse transition'), gm(96, 'fx', 36, 'noise color'), gm(103, 'fx', 42, 'sci-fi accent'), gm(55, 'hit', 40, 'orchestra hit'), gm(118, 'fx', 34, 'synth drum tone'), gm(95, 'pad', 38, 'sweep riser')],
  ),
  plugg: pool(
    [gm(10, 'bell', 88, 'toy music box loop'), gm(8, 'bell', 80, 'celesta pluck'), gm(11, 'keys', 76, 'soft vibraphone bounce'), gm(80, 'lead', 68, 'simple square lead'), gm(5, 'keys', 64, 'light Rhodes chord melody'), gm(15, 'strings', 58, 'dulcimer pluck'), gm(89, 'pad', 46, 'soft pad melody'), gm(12, 'keys', 42, 'marimba bounce'), gm(24, 'guitar', 34, 'tiny guitar loop'), gm(73, 'flute', 30, 'playful flute')],
    [gm(5, 'keys', 78, 'light Rhodes chords'), gm(8, 'bell', 62, 'celesta harmony'), gm(89, 'pad', 60, 'soft pad support'), gm(0, 'piano', 48, 'simple piano chords'), gm(88, 'pad', 44, 'airy harmony'), gm(11, 'keys', 42, 'vibes support'), gm(4, 'keys', 36, 'Wurlitzer light bed'), gm(24, 'guitar', 28, 'simple guitar harmony')],
    [gm(98, 'fx', 54, 'sparkle accent'), gm(96, 'fx', 42, 'rain color'), gm(10, 'bell', 40, 'tiny bell fill'), gm(94, 'pad', 36, 'halo tail'), gm(76, 'flute', 28, 'air accent'), gm(99, 'fx', 26, 'small atmosphere'), gm(112, 'bell', 24, 'tinkle accent'), gm(113, 'perc', 18, 'agogo color')],
  ),
  pluggnb: pool(
    [gm(5, 'keys', 92, 'glossy Rhodes chords and melody'), gm(4, 'keys', 82, 'soft Wurlitzer voicing'), gm(8, 'bell', 76, 'celesta top melody'), gm(10, 'bell', 74, 'music box response'), gm(89, 'pad', 66, 'warm synth key loop'), gm(80, 'lead', 58, 'soft square lead'), gm(11, 'keys', 50, 'vibraphone ornament'), gm(0, 'piano', 48, 'bright piano chord melody'), gm(52, 'choir', 38, 'vocal-like lead'), gm(24, 'guitar', 34, 'muted guitar color')],
    [gm(5, 'keys', 96, 'R&B Rhodes harmony'), gm(4, 'keys', 74, 'Wurlitzer chords'), gm(89, 'pad', 68, 'glossy warm pad'), gm(0, 'piano', 60, 'piano extensions'), gm(52, 'choir', 48, 'choir support'), gm(88, 'pad', 46, 'airy pad'), gm(16, 'organ', 38, 'organ passing voicing'), gm(48, 'strings', 30, 'soft strings')],
    [gm(98, 'fx', 62, 'glossy sparkle'), gm(94, 'pad', 52, 'halo shine'), gm(99, 'fx', 42, 'dream atmosphere'), gm(53, 'choir', 40, 'voice ooh color'), gm(96, 'fx', 32, 'rain texture'), gm(76, 'flute', 26, 'air detail'), gm(102, 'fx', 28, 'echo accent'), gm(112, 'bell', 24, 'tiny top bell')],
  ),
  jerk: pool(
    [gm(80, 'lead', 86, 'thin square hook'), gm(81, 'lead', 76, 'raw saw riff'), gm(10, 'bell', 70, 'cheap music box line'), gm(8, 'bell', 62, 'celesta loop'), gm(90, 'pad', 58, 'digital synth loop'), gm(100, 'fx', 46, 'bright digital hook'), gm(5, 'keys', 42, 'simple keys'), gm(14, 'bell', 40, 'metal bell motif'), gm(82, 'lead', 36, 'nasal lead'), gm(11, 'keys', 32, 'vibraphone odd phrase')],
    [gm(90, 'pad', 70, 'digital chord bed'), gm(5, 'keys', 58, 'simple EP support'), gm(80, 'lead', 48, 'square chord stab'), gm(89, 'pad', 42, 'warm backing layer'), gm(4, 'keys', 38, 'thin Wurlitzer'), gm(0, 'piano', 30, 'loose piano support'), gm(88, 'pad', 32, 'airy bed'), gm(62, 'brass', 26, 'synth brass color')],
    [gm(100, 'fx', 62, 'digital brightness'), gm(98, 'fx', 54, 'glitch sparkle'), gm(103, 'fx', 42, 'sci-fi accent'), gm(119, 'fx', 36, 'reverse hit'), gm(96, 'fx', 32, 'noise wash'), gm(112, 'bell', 26, 'tiny bell accent'), gm(118, 'fx', 24, 'synth drum color'), gm(99, 'fx', 24, 'small atmosphere')],
  ),
  drill: pool(
    [gm(48, 'strings', 90, 'cold string motif'), gm(0, 'piano', 82, 'eerie piano stab'), gm(14, 'bell', 78, 'icy bell phrase'), gm(52, 'choir', 72, 'choir hit motif'), gm(9, 'bell', 62, 'glock tension'), gm(24, 'guitar', 52, 'dark guitar pluck'), gm(19, 'organ', 45, 'church organ threat'), gm(81, 'lead', 36, 'thin saw tension'), gm(73, 'flute', 32, 'cold flute line'), gm(55, 'hit', 30, 'orchestra hit motif')],
    [gm(48, 'strings', 86, 'low string support'), gm(52, 'choir', 78, 'choir bed'), gm(0, 'piano', 66, 'sparse piano chords'), gm(92, 'pad', 56, 'bowed pad tension'), gm(19, 'organ', 44, 'organ support'), gm(49, 'strings', 48, 'slow strings'), gm(89, 'pad', 30, 'very quiet pad'), gm(5, 'keys', 22, 'cold EP color')],
    [gm(99, 'fx', 58, 'cold atmosphere'), gm(98, 'fx', 52, 'icy accent'), gm(119, 'fx', 48, 'reverse transition'), gm(55, 'hit', 42, 'orchestra stab'), gm(76, 'flute', 34, 'bottle texture'), gm(96, 'fx', 30, 'rain noise'), gm(53, 'choir', 32, 'voice texture'), gm(120, 'fx', 20, 'fret noise accent')],
  ),
  'uk-drill': pool(
    [gm(48, 'strings', 92, 'cold string motif'), gm(0, 'piano', 80, 'eerie piano stab'), gm(52, 'choir', 78, 'choir hit motif'), gm(14, 'bell', 70, 'icy bell phrase'), gm(9, 'bell', 56, 'glock tension'), gm(19, 'organ', 48, 'church organ threat'), gm(24, 'guitar', 42, 'dark guitar pluck'), gm(73, 'flute', 30, 'cold flute line'), gm(55, 'hit', 34, 'orchestra hit motif'), gm(81, 'lead', 28, 'thin saw tension')],
    [gm(48, 'strings', 88, 'low string support'), gm(52, 'choir', 80, 'choir bed'), gm(0, 'piano', 62, 'sparse piano chords'), gm(92, 'pad', 54, 'bowed pad tension'), gm(19, 'organ', 46, 'organ support'), gm(49, 'strings', 44, 'slow strings'), gm(89, 'pad', 26, 'very quiet pad'), gm(5, 'keys', 20, 'cold EP color')],
    [gm(99, 'fx', 58, 'cold atmosphere'), gm(98, 'fx', 52, 'icy accent'), gm(119, 'fx', 50, 'reverse transition'), gm(55, 'hit', 44, 'orchestra stab'), gm(76, 'flute', 32, 'bottle texture'), gm(96, 'fx', 28, 'rain noise'), gm(53, 'choir', 30, 'voice texture'), gm(120, 'fx', 18, 'fret noise accent')],
  ),
  'jersey-club-rap': pool(
    [gm(10, 'bell', 70, 'short club bell chop'), gm(80, 'lead', 68, 'simple square stab'), gm(81, 'lead', 58, 'saw stab'), gm(98, 'fx', 56, 'vocal-like crystal chop'), gm(100, 'fx', 46, 'bright stab'), gm(11, 'keys', 42, 'vibe chop'), gm(5, 'keys', 40, 'short key stab'), gm(9, 'bell', 36, 'glock bounce'), gm(73, 'flute', 24, 'short flute chop'), gm(62, 'brass', 24, 'synth brass stab')],
    [gm(5, 'keys', 54, 'short chord stab'), gm(89, 'pad', 42, 'brief pad chord'), gm(90, 'pad', 40, 'polysynth hit'), gm(0, 'piano', 36, 'piano stab'), gm(80, 'lead', 34, 'square chord hit'), gm(61, 'brass', 24, 'brass support'), gm(48, 'strings', 22, 'string hit'), gm(4, 'keys', 24, 'Wurlitzer stab')],
    [gm(98, 'fx', 78, 'vocal chop color'), gm(100, 'fx', 62, 'bright club accent'), gm(119, 'fx', 42, 'reverse transition'), gm(96, 'fx', 30, 'rain noise'), gm(112, 'bell', 34, 'small bell accent'), gm(99, 'fx', 26, 'short atmosphere'), gm(113, 'perc', 22, 'agogo rhythmic color'), gm(55, 'hit', 24, 'hit accent')],
  ),
  'lofi-hiphop': pool(
    [gm(0, 'piano', 92, 'dusty piano loop'), gm(5, 'keys', 88, 'warm Rhodes fragment'), gm(24, 'guitar', 76, 'nylon guitar loop'), gm(11, 'keys', 66, 'vibraphone motif'), gm(4, 'keys', 60, 'Wurlitzer stabs'), gm(26, 'guitar', 54, 'jazz guitar phrase'), gm(10, 'bell', 42, 'tiny music box'), gm(73, 'flute', 36, 'soft flute phrase'), gm(16, 'organ', 34, 'organ color'), gm(48, 'strings', 30, 'sampled string chop')],
    [gm(5, 'keys', 90, 'Rhodes chords'), gm(0, 'piano', 84, 'dusty piano chords'), gm(24, 'guitar', 68, 'warm guitar harmony'), gm(4, 'keys', 58, 'Wurlitzer bed'), gm(89, 'pad', 44, 'very soft pad'), gm(16, 'organ', 40, 'organ support'), gm(48, 'strings', 34, 'string bed'), gm(26, 'guitar', 36, 'jazz guitar support')],
    [gm(98, 'fx', 48, 'vinyl-like sparkle'), gm(96, 'fx', 38, 'rain texture'), gm(49, 'strings', 34, 'slow string tail'), gm(76, 'flute', 30, 'air texture'), gm(99, 'fx', 30, 'atmosphere'), gm(10, 'bell', 28, 'tiny bell detail'), gm(122, 'fx', 20, 'noise bed'), gm(53, 'choir', 22, 'soft voice color')],
  ),
  'east-coast': pool(
    [gm(0, 'piano', 86, 'gritty piano chop'), gm(56, 'brass', 78, 'trumpet stab'), gm(61, 'brass', 72, 'brass section hit'), gm(48, 'strings', 70, 'string chop'), gm(26, 'guitar', 58, 'jazz guitar sample'), gm(5, 'keys', 55, 'Rhodes stab'), gm(16, 'organ', 48, 'organ riff'), gm(11, 'keys', 42, 'vibraphone phrase'), gm(66, 'reed', 36, 'tenor sax stab'), gm(55, 'hit', 32, 'orchestra hit')],
    [gm(5, 'keys', 76, 'Rhodes support'), gm(0, 'piano', 74, 'piano chord chop'), gm(48, 'strings', 60, 'string support'), gm(26, 'guitar', 52, 'jazz guitar chords'), gm(16, 'organ', 48, 'organ bed'), gm(61, 'brass', 38, 'brass support'), gm(33, 'bass', 28, 'finger bass tone'), gm(4, 'keys', 36, 'Wurlitzer color')],
    [gm(55, 'hit', 44, 'orchestra hit'), gm(66, 'reed', 40, 'sax accent'), gm(56, 'brass', 38, 'horn accent'), gm(49, 'strings', 36, 'slow string sample'), gm(98, 'fx', 24, 'small sparkle'), gm(119, 'fx', 22, 'reverse transition'), gm(120, 'fx', 22, 'fret noise'), gm(53, 'choir', 18, 'voice sample color')],
  ),
  'sample-soul': pool(
    [gm(16, 'organ', 86, 'soul organ phrase'), gm(5, 'keys', 84, 'Rhodes soul loop'), gm(26, 'guitar', 74, 'soul guitar lick'), gm(56, 'brass', 68, 'trumpet answer'), gm(0, 'piano', 66, 'gospel piano phrase'), gm(52, 'choir', 54, 'vocal choir hook'), gm(11, 'keys', 46, 'vibraphone soul color'), gm(48, 'strings', 44, 'string sample'), gm(73, 'flute', 36, 'flute lick'), gm(61, 'brass', 40, 'brass section hook')],
    [gm(5, 'keys', 86, 'Rhodes harmony'), gm(16, 'organ', 82, 'organ chords'), gm(0, 'piano', 72, 'gospel piano chords'), gm(26, 'guitar', 64, 'guitar chord chop'), gm(48, 'strings', 54, 'string harmony'), gm(52, 'choir', 48, 'choir support'), gm(4, 'keys', 42, 'Wurlitzer warmth'), gm(61, 'brass', 32, 'brass bed')],
    [gm(53, 'choir', 54, 'voice ooh texture'), gm(56, 'brass', 42, 'horn accent'), gm(49, 'strings', 46, 'slow strings'), gm(98, 'fx', 28, 'subtle sparkle'), gm(120, 'fx', 26, 'guitar noise'), gm(119, 'fx', 24, 'reverse swell'), gm(73, 'flute', 28, 'flute answer'), gm(55, 'hit', 24, 'soul hit')],
  ),
  'jazz-hiphop': pool(
    [gm(5, 'keys', 90, 'jazz Rhodes phrase'), gm(0, 'piano', 82, 'jazz piano motif'), gm(26, 'guitar', 78, 'jazz guitar loop'), gm(11, 'keys', 72, 'vibraphone lead'), gm(66, 'reed', 62, 'tenor sax phrase'), gm(56, 'brass', 52, 'trumpet phrase'), gm(73, 'flute', 48, 'flute line'), gm(16, 'organ', 42, 'organ color'), gm(48, 'strings', 32, 'string sample'), gm(4, 'keys', 38, 'Wurlitzer jazz color')],
    [gm(5, 'keys', 88, 'Rhodes jazz chords'), gm(0, 'piano', 82, 'piano voicings'), gm(26, 'guitar', 74, 'jazz guitar chords'), gm(16, 'organ', 56, 'organ voicings'), gm(11, 'keys', 48, 'vibraphone support'), gm(48, 'strings', 34, 'string bed'), gm(52, 'choir', 24, 'subtle vocal pad'), gm(4, 'keys', 42, 'Wurlitzer support')],
    [gm(66, 'reed', 50, 'sax accent'), gm(56, 'brass', 40, 'trumpet accent'), gm(73, 'flute', 44, 'flute answer'), gm(98, 'fx', 26, 'small sparkle'), gm(120, 'fx', 24, 'fret noise'), gm(49, 'strings', 30, 'slow string tail'), gm(53, 'choir', 20, 'voice color'), gm(76, 'flute', 22, 'breathy color')],
  ),
  'emo-rap': emotionalTrap,
  'hyperpop-rap': pool(
    [gm(80, 'lead', 88, 'bright square hook'), gm(81, 'lead', 82, 'hyper saw lead'), gm(100, 'fx', 76, 'brightness melody'), gm(98, 'fx', 68, 'crystal lead'), gm(8, 'bell', 64, 'celesta sparkle'), gm(10, 'bell', 58, 'music box gloss'), gm(90, 'pad', 56, 'polysynth loop'), gm(82, 'lead', 50, 'calliope lead'), gm(5, 'keys', 42, 'glossy EP'), gm(94, 'pad', 38, 'halo melody')],
    [gm(90, 'pad', 84, 'bright polysynth chords'), gm(89, 'pad', 72, 'warm glossy pad'), gm(5, 'keys', 62, 'digital EP chords'), gm(80, 'lead', 54, 'square chord stack'), gm(88, 'pad', 48, 'airy chord layer'), gm(100, 'fx', 42, 'brightness support'), gm(0, 'piano', 30, 'processed piano'), gm(52, 'choir', 26, 'vocal synth layer')],
    [gm(98, 'fx', 82, 'crystal glitch'), gm(100, 'fx', 78, 'bright digital accent'), gm(103, 'fx', 58, 'sci-fi blip'), gm(102, 'fx', 50, 'echo glitch'), gm(119, 'fx', 42, 'reverse pop'), gm(96, 'fx', 36, 'rain noise'), gm(112, 'bell', 32, 'tiny sparkle'), gm(94, 'pad', 34, 'halo tail')],
  ),
  memphis: pool(
    [gm(112, 'bell', 96, 'Memphis cowbell hook'), gm(0, 'piano', 72, 'dark lo-fi piano'), gm(48, 'strings', 64, 'horror string stab'), gm(19, 'organ', 54, 'cheap organ loop'), gm(52, 'choir', 48, 'vocal chant tone'), gm(14, 'bell', 42, 'dark bell'), gm(55, 'hit', 40, 'orchestra hit'), gm(81, 'lead', 32, 'thin saw menace'), gm(9, 'bell', 30, 'icy bell'), gm(116, 'perc', 28, 'taiko tonal hit')],
    [gm(0, 'piano', 62, 'dark piano center'), gm(48, 'strings', 58, 'string tension'), gm(19, 'organ', 52, 'organ bed'), gm(52, 'choir', 44, 'choir loop'), gm(92, 'pad', 34, 'bowed pad unease'), gm(89, 'pad', 26, 'minimal pad'), gm(5, 'keys', 22, 'lo-fi EP'), gm(55, 'hit', 24, 'hit support')],
    [gm(112, 'bell', 86, 'cowbell accent'), gm(55, 'hit', 52, 'orchestra hit'), gm(53, 'choir', 44, 'voice texture'), gm(99, 'fx', 36, 'dark atmosphere'), gm(119, 'fx', 34, 'reverse hit'), gm(96, 'fx', 24, 'noise texture'), gm(116, 'perc', 26, 'taiko color'), gm(120, 'fx', 18, 'grit detail')],
  ),
  phonk: pool(
    [gm(112, 'bell', 98, 'dominant cowbell melody'), gm(14, 'bell', 58, 'metallic bell hook'), gm(81, 'lead', 48, 'distorted saw phrase'), gm(0, 'piano', 44, 'dark sample piano'), gm(48, 'strings', 38, 'minor string loop'), gm(10, 'bell', 36, 'music box darkness'), gm(55, 'hit', 34, 'hit motif'), gm(52, 'choir', 30, 'dark vocal tone'), gm(9, 'bell', 32, 'glock aggression'), gm(80, 'lead', 30, 'square support')],
    [gm(48, 'strings', 52, 'dark sample harmony'), gm(0, 'piano', 48, 'minor piano center'), gm(92, 'pad', 40, 'dark pad support'), gm(52, 'choir', 34, 'choir bed'), gm(19, 'organ', 28, 'organ darkness'), gm(89, 'pad', 24, 'minimal pad'), gm(5, 'keys', 20, 'gritty EP'), gm(55, 'hit', 22, 'hit support')],
    [gm(112, 'bell', 88, 'cowbell fill'), gm(99, 'fx', 48, 'dark atmosphere'), gm(55, 'hit', 46, 'impact hit'), gm(119, 'fx', 40, 'reverse transition'), gm(98, 'fx', 32, 'crystal edge'), gm(96, 'fx', 26, 'noise color'), gm(53, 'choir', 24, 'voice texture'), gm(116, 'perc', 20, 'percussive accent')],
  ),
};

export const STYLE_GM_POOL_ALIASES: Record<string, string> = {
  'boom-bap': 'east-coast',
  'lo-fi-hip-hop': 'lofi-hiphop',
  'soul-sample': 'sample-soul',
  'melodic-trap': 'melodic-rap',
  'uk-drill': 'drill',
  'memphis-rap': 'memphis',
};
