/* Connections shown on the Grid diagram page (grid.html). Topology only: no loading is stored here, this repo is public.
   Sources: SLDC 400 kV screens of 05.09.2025 and 14.11.2025, MSETCL 220 kV single line diagram of 31.07.2024 with the
   handwritten Karjat changes, and the SCADA screen at Karjat of 01.01.2027.

   NODES  id: [name, levels, 1 if in the Karjat view (drawn by grid-bars.js), [x, y] in the Maharashtra view]   0 = not in that view
   LINES  'from to circuits | options'    options, in this order: plan (not charged)  open (normally open)  ? (please confirm)  S / K (that view only)
          on=2: Loni Deokar   stations looped into or tapped on circuit 2 only, in order; * = on every circuit;  via=remark */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.GridData = f(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const N = {
    // ---- 400 kV, and 400/220 kV
    karjat: ['Karjat', '4,2', 1, [20, 12.5]],
    lonikand2: ['Lonikand II', '4,2', 1, [16.5, 12.5]], lonikand1: ['Lonikand I', '4,2', 1, [14, 12.5]],
    chakan: ['Chakan', '4', 1, [12, 10]], talegaon: ['Talegaon PG', '4', 1, [10, 11.5]], punegis: ['Pune GIS', '4', 1, [14, 8.5]],
    jejuri: ['Jejuri', '4,2', 1, [14, 15.5]], koyna4: ['Koyna Stage 4', '4', 1, [8, 17]], newkoyna: ['New Koyna', '4', 1, [5, 18.5]],
    karad: ['Karad', '4,2', 1, [10, 19.5]], kolhapur3: ['Talandage (Kolhapur 3)', '4,2', 1, [10, 23]], alkud: ['Alkud', '4,2', 1, [14, 22.5]],
    solapurpg: ['Solapur PG', '4,2', 1, [21, 20.7]], lamboti: ['Lamboti', '4,2', 1, [22, 18.5]],
    girawali: ['Girawali (Parli 2)', '4,2', 1, [26, 12.5]], kallam: ['Kallam PG', '4', 1, [23, 10.3]], parlipg: ['Parli PG', '4,2', 1, [25.6, 9]],
    newparli: ['New Parli PG', '4', 1, [28.2, 10.6]], kumbhargaon: ['Kumbhargaon', '4,2', 1, [29.4, 14.2]],
    chandrapur2: ['Chandrapur 2', '4', 1, [33.4, 15.6]], chandrapur: ['Chandrapur', '4,2', 1, [34.6, 13]],
    babhaleshwar: ['Babhaleshwar', '4,2', 1, [14, 5.5]], puneeast: ['Pune East', '4', 1, [17.4, 10.4]],
    // west
    kala: ['Kala', '4', 0, [6, .4]], tarapur: ['Tarapur', '4', 0, [1, 2]], kudus: ['Kudus', '4', 0, [5, 3]], boisarpg: ['Boisar PG', '4,2', 0, [1, 5]],
    padghe: ['Padghe', '4,2', 0, [5.4, 6.5]], padghapg: ['Padgha PG', '4', 0, [2.8, 7.4]], kalwa: ['Kalwa', '4,2', 1, [6.6, 9]], vikhroli: ['Vikhroli', '4', 1, [4, 10.6]],
    navimumbai: ['Navi Mumbai PG', '4', 0, [1.6, 12.2]], kharghar: ['Kharghar', '4,2', 1, [7, 11.9]], nagothane: ['Nagothane', '4,2', 0, [4.6, 14.6]],
    dabhol: ['Dabhol', '4', 0, [1.6, 17]], jsw: ['JSW Jaigad', '4', 0, [2, 21]],
    // south
    kolhapurpg: ['Kolhapur PG', '4', 0, [6.2, 23.4]], mapusa: ['Mapusa (Goa)', '4', 0, [3, 25.4]], narendra: ['Narendra (Karnataka)', '4', 0, [6.4, 26]],
    // north
    nashikib: ['India Bulls Nashik', '4', 0, [10.4, 3.6]], dhule: ['Dhule', '4,2', 0, [14, 2.4]], dhulebd: ['Dhule BD', '4', 0, [11, 1]], sardar: ['Sardar Sarovar', '4', 0, [14, .2]],
    khandwa: ['Khandwa', '4', 0, [17, .4]], bhusawal3: ['Bhusawal 3', '4', 0, [21.4, .8]], bhusawal2: ['Bhusawal 2', '4,2', 0, [21.4, 3.2]], aurangabad3: ['Aurangabad 3', '4', 0, [20, 6]],
    ektuni: ['Ektuni', '4', 0, [17.2, 7.2]], waluj: ['Waluj', '4,2', 0, [17.2, 8.9]], aurangabadpg: ['Aurangabad PG', '4', 0, [22.4, 7.6]],
    // east
    akola: ['Akola', '4,2', 0, [26, 5.4]], akolaad: ['Akola Adani', '4', 0, [26, 2.8]], ratan: ['Ratan India', '4', 0, [28.4, 1.4]], wardhapg: ['Wardha PG', '4,2', 0, [29.6, 8]],
    warorapg: ['Warora PG', '4', 0, [30.8, 10.4]], warora: ['Warora', '4,2', 0, [33.2, 10.4]], apml: ['APML', '4', 0, [35.8, 10.4]], iepl: ['IEPL', '4', 0, [33.2, 8]],
    koradi2: ['Koradi 2', '4', 0, [33.2, 5.6]], koradi3: ['Koradi 3', '4', 0, [35.6, 4.8]], koradi: ['Koradi', '4,2', 0, [32.4, 2.4]], khaparkheda2: ['Khaparkheda 2', '4', 0, [35.2, 2.4]],
    satpura: ['Satpura', '4', 0, [32.4, .2]], bhilai: ['Bhilai', '4', 0, [35.2, .4]], mouda: ['Mouda', '4', 0, [36, 7]], betul: ['Betul', '4', 0, [38, 5.6]], raipur: ['Raipur', '4', 0, [38, 8.6]],
    bhadravati: ['Bhadravati', '4', 0, [31.8, 12.4]], dhariwal: ['Dhariwal', '4', 0, [36.4, 14.8]], chandrapursw: ['Chandrapur SW', '4', 0, [35.8, 17]],
    // ---- 220 kV
    ahilyanagar: ['Ahilyanagar', '2', 1, [18.9, 8.3]], bhose: ['Bhose (Belwandi)', '2', 1, [18.9, 10.4]], supa: ['Supa MIDC', '2', 1, 0],
    jeurkhandke: ['Jeur Khandke', '2', 1, 0], patoda: ['Patoda', '2', 1, 0], beed: ['Beed', '2', 1, 0],
    shirsuphal: ['Shirsuphal', '2', 1, [18.2, 14]], bhigwan: ['Bhigwan', '2', 1, [19.6, 14.6]], jeur: ['Jeur', '2', 1, [22.2, 14.4]],
    kurkumbh: ['Kurkumbh', '2', 1, 0], baramati: ['Baramati', '2', 1, [17, 15.5]], jejuriold: ['Jejuri Old', '2', 1, 0],
    phursungi: ['Phursungi', '2', 1, [11.4, 14.6]], theur: ['Theur', '2', 1, [12, 13.2]],
    walchand: ['Walchandnagar', '2', 1, [18.4, 16.6]], phaltan: ['Phaltan MIDC', '2', 1, [16.2, 17.1]], lonand: ['Lonand', '2', 1, [13.4, 17.7]], bothe: ['Bothe', '2', 1, 0],
    tembhurni: ['Tembhurni', '2', 1, [20.7, 15.7]], malinagar: ['Malinagar', '2', 1, 0], pandharpur: ['Pandharpur', '2', 1, [19.2, 18.5]], karkambh: ['Karkambh', '2', 1, [21.9, 16.7]],
    bhalwani: ['Bhalwani', '2', 1, 0], khanapur: ['Khanapur', '2', 1, 0], vita: ['Vita', '2', 1, [13.2, 20.2]],
    bale: ['Bale (Solapur 2)', '2', 1, [23.9, 19.8]], southsolapur: ['South Solapur', '2', 1, 0], narangwadi: ['Narangwadi', '2', 1, 0], vairag: ['Vairag', '2', 1, 0],
    osmanabad: ['Osmanabad', '2', 1, [24.8, 16]], paranda: ['Paranda', '2', 1, 0], barshi: ['Barshi', '2', 1, 0],
    tuljapur: ['Tuljapur', '2', 1, [25.2, 18]], murud: ['Murud', '2', 1, [27, 16.6]], parli1: ['Parli 1', '2', 1, [28, 13.6]],
    waghala: ['Waghala (Nanded)', '2', 1, [30, 12.2]],
    nashik: ['Nashik', '2', 0, [9, 5.5]], navsari: ['Navsari (Gujarat)', '2', 0, [8, 1.8]], borivali: ['Borivali', '2', 0, [2.4, 9.2]], apta: ['Apta', '2', 0, [5, 13]],
    kandalgaon: ['Kandalgaon', '2', 0, [7.6, 15.2]], chinchwad: ['Chinchwad', '2', 0, [9.4, 13.2]],
    chalisgaon: ['Chalisgaon', '2', 0, [17, 3.9]], badnera: ['Badnera', '2', 0, [28.6, 5.4]], wardha: ['Wardha', '2', 0, [30.6, 6]], ambazari: ['Ambazari', '2', 0, [30.6, 3.6]],
    mudshingi: ['Mudshingi', '2', 0, [8, 21.4]], miraj: ['Miraj', '2', 0, [12, 24.4]], goa: ['Amona, Ponda (Goa)', '2', 0, [9.6, 25.8]],
  };
  const L4 = `
karjat lonikand2 2
karjat girawali 2
karjat puneeast 2 | plan
puneeast lonikand2 2 | plan
lonikand1 lonikand2 2
lonikand1 jejuri 2
jejuri karad 1
jejuri koyna4 1
lonikand1 koyna4 1
lonikand1 talegaon 1
lonikand1 chakan 1
chakan talegaon 1
talegaon punegis 4
punegis lonikand1 2 | plan
talegaon kharghar 1
talegaon vikhroli 1
kharghar vikhroli 1
kharghar kalwa 1
vikhroli kalwa 1
vikhroli navimumbai 1
kharghar padghapg 1
kudus padghapg 2
kudus kala 2
kudus tarapur 2
kudus babhaleshwar 2
padghe kalwa 2
padghe nagothane 2
padghe boisarpg 1
padghe tarapur 2
padghe babhaleshwar 2
nagothane dabhol 2
dabhol newkoyna 2
koyna4 newkoyna 2
newkoyna karad 2
newkoyna jsw 2
karad jsw 2
karad kolhapur3 2
karad solapurpg 1
kolhapur3 kolhapurpg 2
kolhapurpg mapusa 2
kolhapurpg narendra 2
kolhapur3 alkud 1
alkud solapurpg 1
kolhapur3 solapurpg 1
girawali lamboti 1
lamboti solapurpg 1
solapurpg parlipg 2
parlipg kallam 2
kallam punegis 2
parlipg warorapg 2
parlipg bhadravati 2
girawali newparli 2
girawali kumbhargaon 2
kumbhargaon chandrapur2 2
girawali chandrapur 1
chandrapur chandrapur2 2
chandrapur khaparkheda2 1
chandrapur bhadravati 4
chandrapur2 dhariwal 2
chandrapur2 chandrapursw 2
chandrapur2 warora 2
warora apml 2
warora warorapg 2
warora iepl 1
iepl koradi2 1
koradi2 koradi3 2
koradi2 wardhapg 1
wardhapg warorapg 1
wardhapg akola 2
wardhapg mouda 2
wardhapg raipur 2
mouda betul 2
koradi khaparkheda2 2
koradi satpura 1
koradi bhilai 1
koradi bhusawal2 1
koradi ratan 1
ratan akola 1
ratan akolaad 2
akola akolaad 2
akola aurangabadpg 2
akola bhusawal2 1
bhusawal2 bhusawal3 2
bhusawal3 aurangabad3 2
bhusawal2 aurangabad3 1
bhusawal2 babhaleshwar 1
ektuni babhaleshwar 2
ektuni waluj 2 | ?
aurangabad3 babhaleshwar 1
aurangabad3 aurangabadpg 2
aurangabad3 punegis 2
aurangabadpg boisarpg 2
dhule dhulebd 2
dhule sardar 2
dhule khandwa 2
dhule babhaleshwar 2
babhaleshwar nashikib 2`;
  const L2 = `
karjat ahilyanagar 1
karjat bhose 1
karjat shirsuphal 1
karjat bhigwan 1
karjat jeur 2
ahilyanagar bhose 1
ahilyanagar babhaleshwar 1
ahilyanagar jeurkhandke 1
jeurkhandke babhaleshwar 1
ahilyanagar babhaleshwar 1 | S on=1: Jeur Khandke
ahilyanagar patoda 2 | plan
patoda beed 2 | on=2: Manjarsumba
beed girawali 2
shirsuphal kurkumbh 1
kurkumbh baramati 1
shirsuphal baramati 1 | S on=1: Kurkumbh
bhigwan baramati 1 | on=1: Baramati Agro, Kalyani
bhigwan walchand 2 | on=2: Loni Deokar
walchand phaltan 2 | on=2: CSSKL Bhavaninagar
phaltan lonand 1
phaltan bothe 1
lonand bothe 1
baramati jejuri 1
baramati jejuriold 1 | on=1: ISMT (tap)
lonand jejuri 1
lonand jejuriold 1
lonand baramati 1 | S on=1: Jejuri Old
jejuri phursungi 2
phursungi theur 3 | on=3: Serum, Magarpatta
theur lonikand1 1
lonikand1 lonikand2 1
babhaleshwar lonikand1 1 | ? on=1: Ranjangaon
jeur solapurpg 1 | via=Tap ahead of VSSK, to Chincholi
jeur karkambh 1 | open on=1: VSSK via=Generally open at VSSK
karkambh lamboti 1
jeur tembhurni 1
tembhurni malinagar 1
malinagar pandharpur 1
tembhurni pandharpur 1 | S on=1: Malinagar
pandharpur lamboti 1
pandharpur bhalwani 1
bhalwani vita 1 | on=1: Varkute, Hivarwadi
pandharpur khanapur 1
khanapur vita 1
pandharpur vita 2 | S on=1: Bhalwani; 2: Khanapur
vita karad 1
solapurpg bale 2
solapurpg southsolapur 2
solapurpg narangwadi 2
bale lamboti 1
bale osmanabad 1
lamboti tuljapur 2
lamboti vairag 1
osmanabad paranda 1
paranda barshi 1
barshi osmanabad 1
jeur paranda 2 | plan
osmanabad parlipg 1
lamboti murud 1 | ? via=Drawn across the Bale and Tuljapur buses
murud parli1 1
parlipg parli1 3 | on=3: Harangul
parli1 girawali 2
girawali waghala 3 | on=3: Parli Unit 8, Parbhani
babhaleshwar nashik 2 | S
nashik navsari 1 | S
navsari padghe 1 | S
nashik padghe 1 | S ? on=1: Ghatghar
nashik kalwa 1 | S ? on=1: Airoli
boisarpg borivali 3 | S on=*: Boisar 2
borivali kharghar 2 | S
padghe kalwa 2 | S open on=*: Temghar via=Generally open at the Temghar coupler
kharghar kalwa 2 | S
apta kalwa 1 | S ?
apta nagothane 1 | S ?
kandalgaon nagothane 1 | S ?
kandalgaon karad 2 | S ? on=*: Pedambe, Koyna
kandalgaon lonand 1 | S
kandalgaon chinchwad 1 | S ? on=1: Pirangut, Hinjewadi
chinchwad phursungi 1 | S ? on=1: Parvati
babhaleshwar waluj 2 | S on=1: Deogaon Rangari; 2: Bhenda
babhaleshwar chalisgaon 1 | S
chalisgaon dhule 1 | S
chalisgaon bhusawal2 2 | S ?
waluj akola 2 | S on=*: Georai, Thapti Tanda, Jalna, Chikhali, Paras
akola badnera 2 | S
badnera wardha 2 | S on=1: Dhamangaon; 2: Deoli
badnera ambazari 1 | S on=1: Amravati, Karanja
koradi ambazari 2 | S ?
ambazari wardha 1 | S ? on=1: Butibori
wardha warora 2 | S ? on=*: Bhugaon
warora chandrapur 2 | S ? on=2: Wani
girawali wardhapg 1 | S ? on=1: Hingoli, Pusad
waghala badnera 1 | S ? on=1: Ghatodi, Pusad, Yavatmal
karad mudshingi 2 | S on=1: Peth; 2: Wathar
mudshingi kolhapur3 2 | S ?
kolhapur3 miraj 1 | S ?
karad miraj 1 | S on=1: Kadegaon
vita alkud 1 | S
alkud miraj 1 | S on=1: Mhaisal
mudshingi goa 2 | S on=*: Halkarni, Mahalaxmi`;
  const nodes = Object.entries(N).map(([id, a]) => ({ id, name: a[0], kv: a[1].split(',').map(k => k === '4' ? 400 : 220), K: !!a[2], S: a[3] || null }));
  const parse = (t, kv) => t.trim().split('\n').map(r => {
    const [h, o = ''] = r.split(' | '), [a, b, n] = h.split(' '), via = (o.match(/via=(.*)$/) || [])[1] || '', o2 = o.replace(/ ?via=.*$/, ''), st = (o2.match(/on=(.*)$/) || [])[1], f = o2.replace(/ ?on=.*$/, '').split(' ');
    const on = st ? st.split('; ').map(x => { const [c, l] = x.split(': '); return { c: c === '*' ? 0 : +c, names: l.split(', ') }; }) : [];
    return { a, b, n: +n, kv, via, on, state: f.includes('plan') ? 'plan' : f.includes('open') ? 'open' : 'on', ask: f.includes('?'), only: f.includes('S') ? 'S' : f.includes('K') ? 'K' : '' };
  });
  const lines = [...parse(L4, 400), ...parse(L2, 220)];
  // LILOs that are not charged yet: the line they will cut into stays as it is until then
  const LILO = [{ at: 'kallam', a: 'karjat', b: 'girawali', kv: 400 }, { at: 'supa', a: 'bhose', b: 'ahilyanagar', kv: 220 }];
  // LILOs already in service, as drawn on the Karjat 400 kV sheet
  const LOOPED = { karjat: 'both circuits of Girawali to Lonikand II', chakan: 'one circuit of Lonikand I to Pune PG', kharghar: 'one circuit of Kalwa to Pune PG', jejuri: 'the Lonikand I to Karad line' };
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
  /** What one view shows. */
  function view(v) { const ns = nodes.filter(n => n[v]); return { nodes: ns, lines: lines.filter(l => (!l.only || l.only === v) && byId[l.a][v] && byId[l.b][v]) }; }
  return { nodes, lines, byId, view, LILO, LOOPED };
});
