/* All fixed data of the Lines pages: substations, line routes, the maintenance register and who to call.
   Contacts edited on the site are kept by contacts.js; the names here are the starting point. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.LineData = make(); })(typeof self !== 'undefined' ? self : this, function () {
'use strict';
// Paste the Google Apps Script web app address here (see README) so that contact edits reach everyone.
const CONTACTS_API = '';

const SUBSTATIONS = {
  // ---- Core 400kV Karjat network (confirmed exact pins) ----
  karjat: { name: "400 kV Karjat SS", lat: 18.448778, lon: 74.746306, kv: "400", group: "karjat" },
  lilo: { name: "LILO / Tee point", lat: 18.494797, lon: 74.758146, kv: "tee", group: "karjat" },
  girawali: { name: "400 kV Girawali SS", lat: 18.747447, lon: 76.457604, kv: "400", group: "karjat" },
  lonikand2: { name: "400 kV Lonikand-II SS", lat: 18.639778, lon: 74.040083, kv: "400", group: "karjat" },
  puneeast: { name: "765/400 kV Pune East SS", lat: 18.729387, lon: 75.020199, kv: "planned", group: "karjat" },
  ahilyanagar: { name: "220 kV Ahilyanagar SS", lat: 19.049833, lon: 74.7005, kv: "220", group: "karjat" },
  belwandi: { name: "220 kV Bhose / Belwandi SS", lat: 18.685139, lon: 74.62575, kv: "220", group: "karjat" },
  bhigwan: { name: "220 kV Bhigwan SS", lat: 18.304861, lon: 74.758389, kv: "220", group: "karjat" },
  shirsuphal: { name: "220 kV Shirsuphal SS", lat: 18.320306, lon: 74.56975, kv: "220", group: "karjat" },
  jeur: { name: "220 kV Jeur SS (I & II)", lat: 18.262806, lon: 75.151167, kv: "220", group: "karjat" },
  cut_ab: { name: "Cut point", lat: 18.859, lon: 74.66, kv: "tee", group: "karjat", hidden: true },
  // ---- Statewide 400kV grid (from uploaded connectivity diagram) ----
  kharghar: { name: "400 kV Kharghar SS", lat: 19.038129, lon: 73.062497, kv: "400", group: "state400" },
  kalwa: { name: "400 kV Kalwa SS", lat: 19.167205, lon: 72.994114, kv: "400", group: "state400" },
  punepg: { name: "400 kV Pune PG SS", lat: 18.794584, lon: 73.697426, kv: "400", group: "state400" },
  chakan: { name: "400 kV Chakan SS", lat: 18.740187, lon: 73.841062, kv: "400", group: "state400" },
  shikrapur: { name: "765 kV Shikrapur PG SS", lat: 18.716774, lon: 74.173417, kv: "765", group: "state400" },
  lonikand1: { name: "400 kV Lonikand-I SS", lat: 18.637, lon: 74.0385, kv: "400", group: "state400" },
  jejuri: { name: "400 kV Jejuri SS", lat: 18.282896, lon: 74.138483, kv: "400", group: "state400" },
  karad: { name: "400 kV Karad SS", lat: 17.302972, lon: 74.140245, kv: "400", group: "state400" },
  kiv: { name: "400 kV K-IV SS", lat: 17.46, lon: 73.612, kv: "400", group: "state400", approx: true },
  kalamb: { name: "400 kV Kalamb SS", lat: 18.57, lon: 76.13, kv: "400", group: "state400", approx: true },
  chandrapur1: { name: "400 kV Chandrapur-I SS", lat: 19.986132, lon: 79.289196, kv: "400", group: "state400", approx: true },
  chandrapur2: { name: "400 kV Chandrapur-II SS", lat: 19.99, lon: 79.292, kv: "400", group: "state400", approx: true },
  kumbhargaon: { name: "400 kV Kumbhargaon SS", lat: 19.221, lon: 77.167, kv: "400", group: "state400", approx: true },
  // ---- Statewide 220kV grid (from uploaded Karjat-220kV-bus diagram) ----
  phaltan: { name: "220 kV Phaltan SS", lat: 18.013506, lon: 74.332742, kv: "220", group: "state220" },
  lonand: { name: "220 kV Lonand SS", lat: 17.93, lon: 74.15, kv: "220", group: "state220", approx: true },
  bothe: { name: "220 kV Bothe SS", lat: 17.72, lon: 74.56, kv: "220", group: "state220", approx: true },
  jejuri1: { name: "220 kV Jejuri-I SS", lat: 18.279, lon: 74.135, kv: "220", group: "state220" },
  baramati: { name: "220 kV Baramati SS", lat: 18.1516, lon: 74.5815, kv: "220", group: "state220" },
  walchandnagar: { name: "220 kV Walchandnagar SS", lat: 18.026889, lon: 74.772115, kv: "220", group: "state220" },
  supamidc: { name: "220 kV Supa MIDC SS", lat: 18.953299, lon: 74.519556, kv: "220", group: "state220", approx: true },
  bblr: { name: "400 kV Babhaleshwar (BBLR) SS", lat: 19.525, lon: 74.461, kv: "400", group: "state220", approx: true },
  jeurkhandke: { name: "220 kV Jeur Khandke SS", lat: 19.06, lon: 74.774, kv: "220", group: "state220", approx: true },
  sonewadi: { name: "220 kV Sonewadi SS", lat: 19.049833, lon: 74.7005, kv: "220", group: "state220" },
  // same site as Ahilyanagar
  patoda: { name: "220 kV Patoda SS", lat: 18.764, lon: 75.417, kv: "220", group: "state220", approx: true },
  karkambh: { name: "220 kV Karkambh SS", lat: 17.895, lon: 75.33, kv: "220", group: "state220", approx: true },
  paranda: { name: "220 kV Paranda SS", lat: 18.27, lon: 75.45, kv: "220", group: "state220", approx: true },
  barshi: { name: "220 kV Barshi SS", lat: 18.250275, lon: 75.701348, kv: "220", group: "state220" },
  osmanabad: { name: "220 kV Osmanabad (Dharashiv) SS", lat: 18.136697, lon: 76.067609, kv: "220", group: "state220" },
  solapurs2: { name: "220 kV Solapur S2 (Bale) SS", lat: 17.707137, lon: 75.878999, kv: "220", group: "state220" },
  lamboti: { name: "400 kV Lamboti SS", lat: 17.777494, lon: 75.735356, kv: "400", group: "state220" },
  kurkumbh: { name: "220 kV Kurkumbh SS", lat: 18.4, lon: 74.5, kv: "220", group: "state220", approx: true },
  parlipg: { name: "400 kV Parli PG SS", lat: 18.8, lon: 76.3, kv: "400", group: "state400", approx: true },
  solapurpg: { name: "400 kV Solapur PG SS", lat: 17.77, lon: 75.935, kv: "400", group: "state400", approx: true },
  beed: { name: "220 kV Beed SS", lat: 18.923, lon: 75.697, kv: "220", group: "state220", approx: true },
  tuljapur: { name: "220 kV Tuljapur SS", lat: 17.953054, lon: 76.026304, kv: "220", group: "state220" },
  tembhurni: { name: "220 kV Tembhurni SS", lat: 18.01, lon: 75.1, kv: "220", group: "state220", approx: true },
  malinagar: { name: "220 kV Malinagar SS", lat: 17.903, lon: 75.074, kv: "220", group: "state220", approx: true },
  bhalwani: { name: "220 kV Bhalwani SS", lat: 17.761, lon: 75.272, kv: "220", group: "state220", approx: true },
  pandharpur1: { name: "220 kV Pandharpur-I SS", lat: 17.654623, lon: 75.325002, kv: "220", group: "state220" },
  pandharpur2: { name: "220 kV Pandharpur-II SS", lat: 17.657, lon: 75.327, kv: "220", group: "state220", approx: true }
};
const LINES = [
  // ---- Core Karjat 400kV ----
  {
    key: "karjat_lilo",
    from: "karjat",
    to: "lilo",
    kv: "400",
    circuits: 4,
    status: "existing",
    km: "~5.3 km shared corridor",
    path: [[18.448778, 74.746306], [18.4708, 74.7395], [18.494797, 74.758146]]
  },
  {
    key: "lilo_lonikand2",
    from: "lilo",
    to: "lonikand2",
    kv: "400",
    circuits: 2,
    status: "existing",
    km: "77.4 km",
    path: [[18.494797, 74.758146], [18.4996, 74.42], [18.562, 74.19], [18.639778, 74.040083]]
  },
  {
    key: "lilo_girawali",
    from: "lilo",
    to: "girawali",
    kv: "400",
    circuits: 2,
    status: "existing",
    km: "206.6 km",
    path: [[18.494797, 74.758146], [18.46, 75.12], [18.57, 75.65], [18.66, 76.12], [18.747447, 76.457604]]
  },
  {
    key: "karjat_puneeast",
    from: "karjat",
    to: "puneeast",
    kv: "400",
    circuits: 2,
    status: "planned",
    km: "~50 km D/C",
    path: [[18.448778, 74.746306], [18.56, 74.83], [18.65, 74.95], [18.729387, 75.020199]]
  },
  // ---- Core Karjat 220kV ----
  // Ahilyanagar + Belwandi share a double-circuit corridor up to the historic cut point, then split
  {
    key: "karjat_cutab",
    from: "karjat",
    to: "cut_ab",
    kv: "220",
    circuits: 2,
    status: "existing",
    km: "shared corridor",
    path: [[18.448778, 74.746306], [18.56, 74.71], [18.72, 74.685], [18.859, 74.66]]
  },
  {
    key: "cutab_belwandi",
    from: "cut_ab",
    to: "belwandi",
    kv: "220",
    circuits: 1,
    status: "existing",
    km: "40.7 km (total from Karjat)",
    path: [[18.859, 74.66], [18.685139, 74.62575]]
  },
  {
    key: "cutab_ahilyanagar",
    from: "cut_ab",
    to: "ahilyanagar",
    kv: "220",
    circuits: 1,
    status: "existing",
    km: "79.6 km (total from Karjat)",
    path: [[18.859, 74.66], [18.96, 74.68], [19.049833, 74.7005]]
  },
  {
    key: "karjat_bhigwan",
    from: "karjat",
    to: "bhigwan",
    kv: "220",
    circuits: 1,
    status: "existing",
    km: "19.84 km",
    path: [[18.448778, 74.746306], [18.375, 74.755], [18.304861, 74.758389]]
  },
  {
    key: "karjat_shirsuphal",
    from: "karjat",
    to: "shirsuphal",
    kv: "220",
    circuits: 1,
    status: "existing",
    km: "19.84 km",
    path: [[18.448778, 74.746306], [18.38, 74.65], [18.320306, 74.56975]]
  },
  {
    key: "karjat_jeur",
    from: "karjat",
    to: "jeur",
    kv: "220",
    circuits: 2,
    status: "existing",
    km: "50.69 km (Ckt I & II)",
    path: [[18.448778, 74.746306], [18.39, 74.92], [18.32, 75.05], [18.262806, 75.151167]]
  },
  // ---- Statewide links: same connections as network-model.js (diagrams checked against the power map of 25.09.2025) ----
  { key: "lonikand1_lonikand2", from: "lonikand1", to: "lonikand2", kv: "400", circuits: 2, status: "existing", km: "", path: [] },
  { key: "lonikand1_chakan", from: "lonikand1", to: "chakan", kv: "400", circuits: 1, status: "existing", km: "", path: [] },
  { key: "chakan_punepg", from: "chakan", to: "punepg", kv: "400", circuits: 1, status: "existing", km: "", path: [] },
  { key: "lonikand1_punepg", from: "lonikand1", to: "punepg", kv: "400", circuits: 1, status: "existing", km: "", path: [] },
  { key: "punepg_kharghar", from: "punepg", to: "kharghar", kv: "400", circuits: 1, status: "existing", km: "", path: [] },
  { key: "punepg_kalwa", from: "punepg", to: "kalwa", kv: "400", circuits: 1, status: "existing", km: "", path: [] },
  { key: "kharghar_kalwa", from: "kharghar", to: "kalwa", kv: "400", circuits: 1, status: "existing", km: "", path: [] },
  { key: "lonikand1_kiv", from: "lonikand1", to: "kiv", kv: "400", circuits: 1, status: "existing", km: "", path: [] },
  { key: "lonikand1_jejuri", from: "lonikand1", to: "jejuri", kv: "400", circuits: 1, status: "existing", km: "", path: [] },
  { key: "jejuri_kiv", from: "jejuri", to: "kiv", kv: "400", circuits: 1, status: "existing", km: "", path: [] },
  { key: "lonikand1_karad", from: "lonikand1", to: "karad", kv: "400", circuits: 1, status: "existing", km: "", path: [] },
  { key: "girawali_kumbhargaon", from: "girawali", to: "kumbhargaon", kv: "400", circuits: 2, status: "existing", km: "", path: [] },
  { key: "girawali_chandrapur1", from: "girawali", to: "chandrapur1", kv: "400", circuits: 1, status: "existing", km: "", path: [] },
  { key: "kumbhargaon_chandrapur2", from: "kumbhargaon", to: "chandrapur2", kv: "400", circuits: 2, status: "existing", km: "", path: [] },
  { key: "chandrapur1_chandrapur2", from: "chandrapur1", to: "chandrapur2", kv: "400", circuits: 2, status: "existing", km: "", path: [] },
  { key: "girawali_parlipg", from: "girawali", to: "parlipg", kv: "400", circuits: 2, status: "existing", km: "", path: [] },
  { key: "girawali_lamboti", from: "girawali", to: "lamboti", kv: "400", circuits: 1, status: "existing", km: "", path: [] },
  { key: "lamboti_solapurpg", from: "lamboti", to: "solapurpg", kv: "400", circuits: 1, status: "existing", km: "", path: [] },
  { key: "solapurpg_karad", from: "solapurpg", to: "karad", kv: "400", circuits: 1, status: "existing", km: "", path: [] },
  { key: "belwandi_ahilyanagar", from: "belwandi", to: "ahilyanagar", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "ahilyanagar_bblr", from: "ahilyanagar", to: "bblr", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "ahilyanagar_jeurkhandke", from: "ahilyanagar", to: "jeurkhandke", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "jeurkhandke_bblr", from: "jeurkhandke", to: "bblr", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "patoda_beed", from: "patoda", to: "beed", kv: "220", circuits: 2, status: "existing", km: "", path: [] },
  { key: "beed_girawali", from: "beed", to: "girawali", kv: "220", circuits: 2, status: "existing", km: "", path: [] },
  { key: "shirsuphal_kurkumbh", from: "shirsuphal", to: "kurkumbh", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "kurkumbh_baramati", from: "kurkumbh", to: "baramati", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "bhigwan_baramati", from: "bhigwan", to: "baramati", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "bhigwan_walchandnagar", from: "bhigwan", to: "walchandnagar", kv: "220", circuits: 2, status: "existing", km: "", path: [] },
  { key: "baramati_jejuri", from: "baramati", to: "jejuri", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "baramati_lonand", from: "baramati", to: "lonand", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "jejuri_jejuri1", from: "jejuri", to: "jejuri1", kv: "220", circuits: 2, status: "existing", km: "", path: [] },
  { key: "jejuri1_lonand", from: "jejuri1", to: "lonand", kv: "220", circuits: 2, status: "existing", km: "", path: [] },
  { key: "walchandnagar_phaltan", from: "walchandnagar", to: "phaltan", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "walchandnagar_bothe", from: "walchandnagar", to: "bothe", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "phaltan_lonand", from: "phaltan", to: "lonand", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "phaltan_bothe", from: "phaltan", to: "bothe", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "lonand_bothe", from: "lonand", to: "bothe", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "jeur_karkambh", from: "jeur", to: "karkambh", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "karkambh_lamboti", from: "karkambh", to: "lamboti", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "jeur_tembhurni", from: "jeur", to: "tembhurni", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "tembhurni_malinagar", from: "tembhurni", to: "malinagar", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "malinagar_bhalwani", from: "malinagar", to: "bhalwani", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "bhalwani_pandharpur1", from: "bhalwani", to: "pandharpur1", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "pandharpur1_lamboti", from: "pandharpur1", to: "lamboti", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "paranda_barshi", from: "paranda", to: "barshi", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "paranda_osmanabad", from: "paranda", to: "osmanabad", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "barshi_osmanabad", from: "barshi", to: "osmanabad", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "osmanabad_girawali", from: "osmanabad", to: "girawali", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "osmanabad_solapurs2", from: "osmanabad", to: "solapurs2", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "tuljapur_lamboti", from: "tuljapur", to: "lamboti", kv: "220", circuits: 2, status: "existing", km: "", path: [] },
  { key: "tuljapur_solapurs2", from: "tuljapur", to: "solapurs2", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "tuljapur_girawali", from: "tuljapur", to: "girawali", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "lamboti_solapurs2", from: "lamboti", to: "solapurs2", kv: "220", circuits: 1, status: "existing", km: "", path: [] },
  { key: "karjat_kalamb_plan", from: "karjat", to: "kalamb", kv: "400", circuits: 2, status: "planned", km: "", path: [] },
  { key: "kalamb_girawali_plan", from: "kalamb", to: "girawali", kv: "400", circuits: 2, status: "planned", km: "", path: [] },
  { key: "puneeast_lonikand2_plan", from: "puneeast", to: "lonikand2", kv: "400", circuits: 2, status: "planned", km: "", path: [] },
  { key: "belwandi_supamidc_plan", from: "belwandi", to: "supamidc", kv: "220", circuits: 1, status: "planned", km: "", path: [] },
  { key: "supamidc_ahilyanagar_plan", from: "supamidc", to: "ahilyanagar", kv: "220", circuits: 1, status: "planned", km: "", path: [] },
  { key: "ahilyanagar_patoda_plan", from: "ahilyanagar", to: "patoda", kv: "220", circuits: 2, status: "planned", km: "", path: [] },
  { key: "jeur_paranda_plan", from: "jeur", to: "paranda", kv: "220", circuits: 2, status: "planned", km: "", path: [] },
  { key: "lonikand1_jejuri_plan", from: "lonikand1", to: "jejuri", kv: "400", circuits: 1, status: "planned", km: "", path: [] },
  { key: "jejuri_karad_plan", from: "jejuri", to: "karad", kv: "400", circuits: 1, status: "planned", km: "", path: [] },
  { key: "pandharpur1_pandharpur2", from: "pandharpur1", to: "pandharpur2", kv: "220", circuits: 2, status: "existing", km: "", path: [] }
];
// Links without a surveyed route are drawn straight between their two substations
LINES.forEach((l) => {
  if (!l.path.length) l.path = [l.from, l.to].map((k) => [SUBSTATIONS[k].lat, SUBSTATIONS[k].lon]);
});

// LMSD colours used on the route strip and the map
const OFFICES = {
  'LMSD Lonikand': '#0D9488', '400 kV LMSD Lamboti': '#D97706', 'LMSD Girwali': '#C026D3',
  'LMSD Kedgaon': '#7C3AED', 'LMSD Baramati': '#16A34A', 'POWERGRID (to be assigned)': '#64748B'
};
const P = {
  kirtane: { name: 'Aishwarya Kirtane', post: 'AEE', mobile: '9922364856' },
  nadgire: { name: 'Shri Nadgire', post: 'DyCT', mobile: '9850704944' },
  saray: { name: 'Nagesh Saray', post: 'AE', mobile: '8554994942' },
  katore: { name: 'Kishor Katore', post: 'AEE', mobile: '9762430884' },
  patil: { name: 'Kailash Patil', post: 'DyEE', mobile: '7030831440' },
  mali: { name: 'Mali', post: 'AEE', mobile: '7798430251' }
};
const team = (teamName, office, ...members) => ({ teamName, office, members: members.map(m => ({ ...m })) });
/* One entry per line of the maintenance register. km is the register length from Karjat.
   segs: [km up to, office]. paths: keys of LINES from Karjat outwards. tee: register km of the LILO point
   (register 214.6 and 85.4 km minus the 206.6 and 77.4 km beyond the tee). trip: elements on the outage page.
   Teams of Karjat - Girawali were matched to the three sections by their order in the register. */
const REGISTER = [
  { id: 'girawali', name: 'Karjat – Girawali 1 & 2', end: 'girawali', kv: 400, ckts: 2, km: 214.6, paths: ['karjat_lilo', 'lilo_girawali'], tee: 8, trip: ['karjat4-girawali4-1', 'karjat4-girawali4-2'],
    segs: [[37, 'LMSD Lonikand'], [87, '400 kV LMSD Lamboti'], [214.6, 'LMSD Girwali']],
    teams: [team('Team 1', 'LMSD Lonikand', P.kirtane), team('Team 2', '400 kV LMSD Lamboti', P.nadgire), team('Team 3', 'LMSD Girwali', P.saray)], byOrder: true },
  { id: 'lonikand', name: 'Karjat – Lonikand II 1 & 2', end: 'lonikand2', kv: 400, ckts: 2, km: 85.4, paths: ['karjat_lilo', 'lilo_lonikand2'], tee: 8, trip: ['karjat4-lonikand2-1', 'karjat4-lonikand2-2'],
    segs: [[85.4, 'LMSD Lonikand']], teams: [team('Team 1', 'LMSD Lonikand', P.kirtane)] },
  { id: 'ahilyanagar', name: 'Karjat – Ahilyanagar', end: 'ahilyanagar', kv: 220, ckts: 1, km: 79.6, paths: ['karjat_cutab', 'cutab_ahilyanagar'], trip: ['karjat2-sonewadi'],
    segs: [[79.6, 'LMSD Kedgaon']], teams: [team('Team 1', 'LMSD Kedgaon', P.katore, P.patil)] },
  { id: 'belwandi', name: 'Karjat – Bhose / Belwandi', end: 'belwandi', kv: 220, ckts: 1, km: 40.7, paths: ['karjat_cutab', 'cutab_belwandi'], trip: ['karjat2-belwandi'],
    segs: [[40.7, 'LMSD Kedgaon']], teams: [team('Team 1', 'LMSD Kedgaon', P.katore, P.patil)] },
  { id: 'bhigwan', name: 'Karjat – Bhigwan', end: 'bhigwan', kv: 220, ckts: 1, km: 19.84, paths: ['karjat_bhigwan'], trip: ['karjat2-bhigwan'],
    segs: [[19.84, 'LMSD Baramati']], teams: [team('Team 1', 'LMSD Baramati', P.mali)] },
  { id: 'shirsuphal', name: 'Karjat – Shirsuphal', end: 'shirsuphal', kv: 220, ckts: 1, km: 19.84, paths: ['karjat_shirsuphal'], trip: ['karjat2-shirsuphal'],
    segs: [[19.84, 'LMSD Baramati']], teams: [team('Team 1', 'LMSD Baramati', P.mali)] },
  { id: 'jeur', name: 'Karjat – Jeur 1 & 2', end: 'jeur', kv: 220, ckts: 2, km: 50.69, paths: ['karjat_jeur'], trip: ['karjat2-jeur-1', 'karjat2-jeur-2'],
    segs: [[50.69, 'LMSD Baramati']], teams: [team('Team 1', 'LMSD Baramati', P.mali)] },
  { id: 'puneeast', name: 'Karjat – Pune East', end: 'puneeast', kv: 400, ckts: 2, km: 50, about: true, planned: true, paths: ['karjat_puneeast'], trip: [],
    segs: [[50, 'POWERGRID (to be assigned)']], teams: [] }
];
return { CONTACTS_API, SUBSTATIONS, LINES, OFFICES, REGISTER };
});
