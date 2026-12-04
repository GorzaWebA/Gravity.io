'use strict';

/*
 * Gravity.io — tuning constants.
 * Every number that affects balance lives here so the game can be tuned in one place.
 * Distances are world units (≈ pixels at zoom 1), times are seconds. Values here are for the Cradle;
 * each region in REGIONS scales them (and sets its own size, population and food).
 */
const CONFIG = {
  STEP: 1 / 60,                // fixed physics step
  MAX_STEPS_PER_FRAME: 5,

  // Size
  RADIUS_K: 6,                 // radius = RADIUS_K * sqrt(mass)
  START_MASS: 10,
  MIN_MASS: 9,
  EAT_RATIO: 1.2,              // you must be 20% heavier to absorb another body

  // Movement
  SPEED_BASE: 330,
  SPEED_EXP: -0.15,            // heavier bodies are slower
  DRAG: 2.6,
  BOOST_MUL: 1.9,
  BOOST_COST_FRAC: 0.025,      // fraction of mass burned per second while boosting
  BOOST_COST_FLAT: 0.7,
  BOOST_MIN_MASS: 12,
  NEBULA_DRAG: 1.4,            // nebulae slow you down but hide you

  // Gravity
  G: 46000,
  GRAV_RANGE: 4.5,             // gravity reaches this many radii...
  GRAV_RANGE_MAX: 2300,        // ...but never further than this
  FOOD_PULL_RANGE: 1.1,        // dust gets vacuumed from this many radii past the surface
  FOOD_PULL_ACCEL: 2600,
  SURGE_DURATION: 2.6,
  SURGE_COOLDOWN: 14,
  SURGE_STRENGTH: 2.2,
  SURGE_RANGE: 1.6,

  // Mass decay keeps giants from snowballing forever
  DECAY_START: 150,
  DECAY_RATE: 0.0022,
  DECAY_SOFTCAP: 3200,         // decay grows with the square of mass / this
  MASS_CEILING: 6000,          // past this, decay climbs steeply so no one owns the map

  // Food
  COMET_MAX: 6,
  COMET_INTERVAL: [5, 10],
  BELT_RADII: [0.36, 0.7],     // two asteroid belts, as fractions of the world radius
  BELT_WIDTH: 260,

  SPAWN_SHIELD: 3,

  // World events
  SUPERNOVA_FIRST: 30,
  SUPERNOVA_WARNING: 5,
  SUPERNOVA_BLAST: 1150,       // shockwave reach
  SUPERNOVA_CORE: 280,         // anything this close when it blows loses mass
  WORMHOLE_RADIUS: 60,
  WORMHOLE_MAX_MASS: 400,
};

/* Evolution ladder. `grav` and `range` multiply gravity strength and reach. */
const TIERS = [
  { key: 'asteroid',  name: 'Asteroid',     min: 0,    grav: 1.0,  range: 1.0,  decay: 1.0, perk: 'Absorb stardust and smaller rocks to grow.' },
  { key: 'moon',      name: 'Moon',         min: 35,   grav: 1.0,  range: 1.0,  decay: 1.0, perk: 'Comets are now within reach.' },
  { key: 'rocky',     name: 'Rocky Planet', min: 100,  grav: 1.08, range: 1.05, decay: 1.0, perk: 'Gravity +8%.' },
  { key: 'ocean',     name: 'Ocean World',  min: 250,  grav: 1.15, range: 1.1,  decay: 1.0, perk: 'Gravity +15%. Wormholes close to you at 400 mass.' },
  { key: 'gas',       name: 'Gas Giant',    min: 600,  grav: 1.25, range: 1.15, decay: 1.0, perk: 'Gravity +25% with a wider pull.' },
  { key: 'star',      name: 'Star',         min: 1400, grav: 1.4,  range: 1.25, decay: 1.1, perk: 'Gravity +40%. You light up the system.' },
  { key: 'blackhole', name: 'Black Hole',   min: 3000, grav: 1.8,  range: 1.4,  decay: 1.35, perk: 'Gravity +80%. Hawking radiation drains you faster.' },
  { key: 'quasar',    name: 'Quasar',       min: 8000, grav: 2.1,  range: 1.5,  decay: 1.4, perk: 'Gravity +110%. Twin jets light up the region.' },
  { key: 'supermassive', name: 'Supermassive', min: 24000, grav: 2.5, range: 1.6, decay: 1.4, perk: 'Gravity +150%. You are the heart of a galaxy.' },
];

/*
 * The galaxy is three regions. Each is the same game at a bigger scale S: masses are ×S, and sizes,
 * speeds and distances are ×√S, so a body that's middling for its region plays exactly like a
 * middling body in the Cradle. Reaching a region's `gate` form opens a rift to the next one;
 * reaching the last region's `goal` form wins the run.
 */
const REGIONS = [
  {
    key: 'cradle', name: 'The Cradle', S: 1, R: 5600, startMass: 10,
    bots: 55, dust: 4400, dustRate: 160, dustMass: 1, rocks: 320, nebulae: 8, wormholePairs: 3,
    supernova: [45, 75], gate: 5, maxTier: 6,
    ink: '#090b18', fabric: 'rgba(98,114,210,0.22)', nebulaHues: [285, 205, 335, 170, 22, 245],
    names: 'moons', musicKey: 0, dark: false,
    blurb: 'Where every rock starts out.',
  },
  {
    key: 'cluster', name: 'The Cluster', S: 4, R: 9800, startMass: 1400,
    bots: 70, dust: 6000, dustRate: 270, dustMass: 3, rocks: 420, nebulae: 12, wormholePairs: 4,
    supernova: [25, 45], gate: 7, maxTier: 7,
    ink: '#150b17', fabric: 'rgba(222,118,160,0.2)', nebulaHues: [8, 28, 340, 355, 42, 318],
    names: 'stars', musicKey: 5, dark: false,
    blurb: 'A crowded nursery of stars. Everything here is four times heavier.',
  },
  {
    key: 'core', name: 'The Core', S: 12, R: 15000, startMass: 8000,
    bots: 70, dust: 7500, dustRate: 305, dustMass: 8, rocks: 480, nebulae: 12, wormholePairs: 4,
    supernova: [40, 65], gate: null, goal: 8, maxTier: 8,
    ink: '#08060f', fabric: 'rgba(150,120,255,0.22)', nebulaHues: [262, 280, 230, 300, 250, 215],
    names: 'core', musicKey: -2, dark: true,
    blurb: 'The heart of the galaxy, where black holes feed on black holes.',
  },
];

const FOOD_DUST = 0;
const FOOD_ROCK = 1;
const FOOD_COMET = 2;
const FOOD_DEBRIS = 3;
const FOOD_REMNANT = 4;

/* The art direction's fixed colours. css/style.css mirrors these as custom properties. */
const COLORS = {
  ink: '#090b18',        // the void
  plate: '#141833',      // UI plates
  bone: '#f1ead9',       // text, stardust, highlights
  boneDim: '#a3a1b8',
  ember: '#ff7849',      // the brand accent
  threat: '#ff5468',     // can eat you
  prey: '#6fe0a6',       // you can eat it
  fabric: 'rgba(98,114,210,0.22)', // the spacetime grid
};

/* Stardust: mostly bone, some sand, a little ember. [hue, saturation, lightness] */
const DUST_COLORS = [
  [44, 45, 90],
  [40, 72, 70],
  [18, 95, 64],
];

/* Every body colour in the game comes from these eight hues (players and bots alike). */
const BODY_HUES = [200, 164, 88, 36, 14, 334, 276, 232];
const PLAYER_HUES = BODY_HUES;

/* Rivals are named after real objects: moons in the Cradle, stars in the Cluster, black holes and galaxies in the Core. */
const BOT_NAMES = [
  'Io', 'Europa', 'Ganymede', 'Callisto', 'Titan', 'Rhea', 'Iapetus', 'Dione', 'Tethys', 'Enceladus',
  'Mimas', 'Hyperion', 'Phoebe', 'Miranda', 'Ariel', 'Umbriel', 'Titania', 'Oberon', 'Triton', 'Nereid',
  'Proteus', 'Charon', 'Nix', 'Hydra', 'Kerberos', 'Styx', 'Phobos', 'Deimos', 'Ceres', 'Vesta',
  'Pallas', 'Hygiea', 'Eris', 'Sedna', 'Haumea', 'Makemake', 'Quaoar', 'Orcus', 'Varuna', 'Ixion',
  'Salacia', 'Dysnomia', 'Arrokoth', 'Larissa', 'Galatea', 'Amalthea', 'Himalia', 'Pandora',
  'Metis', 'Adrastea', 'Thebe', 'Leda', 'Elara', 'Lysithea', 'Carme', 'Ananke', 'Sinope', 'Pasiphae',
  'Janus', 'Epimetheus', 'Helene', 'Telesto', 'Calypso', 'Atlas', 'Prometheus', 'Pan', 'Daphnis', 'Ymir',
  'Tarvos', 'Kiviuq', 'Ijiraq', 'Cordelia', 'Ophelia', 'Bianca', 'Cressida', 'Desdemona', 'Juliet', 'Portia',
  'Rosalind', 'Belinda', 'Puck', 'Sycorax', 'Caliban', 'Prospero', 'Setebos', 'Naiad', 'Thalassa', 'Despina',
  'Halimede', 'Neso', 'Psamathe', 'Astraea', 'Hebe', 'Iris', 'Flora', 'Weywot', 'Vanth', 'Actaea',
];

const STAR_NAMES = [
  'Vega', 'Rigel', 'Sirius', 'Polaris', 'Altair', 'Deneb', 'Antares', 'Arcturus', 'Capella', 'Betelgeuse',
  'Aldebaran', 'Procyon', 'Spica', 'Regulus', 'Castor', 'Pollux', 'Mira', 'Algol', 'Fomalhaut', 'Achernar',
  'Canopus', 'Hadar', 'Mimosa', 'Shaula', 'Bellatrix', 'Alnilam', 'Mintaka', 'Saiph', 'Alhena', 'Menkar',
  'Hamal', 'Diphda', 'Mirach', 'Alpheratz', 'Schedar', 'Caph', 'Thuban', 'Kochab', 'Izar', 'Vindemiatrix',
  'Sabik', 'Rasalhague', 'Alderamin', 'Enif', 'Sadr', 'Albireo', 'Tarazed', 'Alcyone', 'Maia', 'Electra',
  'Merope', 'Taygeta', 'Atlas', 'Pleione', 'Adhara', 'Wezen', 'Aludra', 'Naos', 'Suhail', 'Avior',
  'Miaplacidus', 'Alphard', 'Denebola', 'Zosma', 'Algieba', 'Unukalhai', 'Kornephoros', 'Sheliak', 'Sulafat', 'Eltanin',
  'Gacrux', 'Acrux', 'Peacock', 'Alnair', 'Ankaa', 'Menkent', 'Nunki', 'Kaus', 'Ascella', 'Rukbat',
];

const CORE_NAMES = [
  'Sgr A*', 'M87*', 'TON 618', '3C 273', 'Cygnus X-1', 'Phoenix A', 'Holm 15A', 'NGC 1277', 'OJ 287', 'S5 0014',
  'Markarian 501', 'Centaurus A', 'Andromeda', 'Triangulum', 'Whirlpool', 'Sombrero', 'Pinwheel', 'Cartwheel', 'Bode', 'Cigar',
  'Sculptor', 'Fornax', 'Draco', 'Sextans', 'Carina', 'Leo I', 'Leo II', 'Hercules', 'Boötes', 'Malin 1',
  'IC 1101', 'NGC 4889', 'Hoag', 'Tadpole', 'Mice', 'Antennae', 'Black Eye', 'Sunflower', 'Medusa', 'Messier 82',
  'NGC 6240', 'Arp 220', 'Stephan', 'Seyfert', 'Swift J1644', 'GW150914', 'V404 Cygni', 'GRS 1915', 'A0620', 'XTE J1650',
  'SS 433', 'Circinus', 'NGC 4151', 'Messier 106', 'Abell 85', 'Abell 2029', 'Coma', 'Virgo A', 'Hydra A', 'Perseus A',
  'Pictor A', 'Fornax A', 'Cygnus A', '3C 48', '3C 147', 'PKS 2155', 'BL Lac', 'Mrk 421', 'APM 08279', 'ULAS J1342',
  'J0313-1806', 'SDSS J0100', 'HE 0450', 'NGC 3115', 'NGC 4258', 'Messier 60', 'Messier 84', 'Messier 49', 'Messier 104', 'Messier 64',
];

const NAME_LISTS = { moons: BOT_NAMES, stars: STAR_NAMES, core: CORE_NAMES };
