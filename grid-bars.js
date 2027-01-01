/* The Karjat network drawn the way the Karjat Grid Connectivity sheets draw it: every substation is a bus bar, every
   circuit lands on the bar at its own point, and a LILO is an in leg and an out leg. Positions only; what is connected
   to what comes from grid-data.js, and the tests check that the two agree.

   BARS  id h y x1 x2 label   or   id v x y1 y2 label       label: t b l r = above, below, left, right; then an optional shift "+x,y"
   CKTS  a b : a's point > corners > b's point              one line per circuit, in the order of the circuits
         points  12 = at 12 along the bar;  ~30 = bend at 30;  40,50 = corner
         + Name@x,y side   substation or tap on that circuit only
         * = lands on a circuit, not on a bar (leg of a LILO that is not charged yet) */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.GridBars = f(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const B4 = `
kalwa v 60 470 660 t
kharghar h 400 140 310 t
vikhroli h 760 140 310 b
talegaon v 400 430 690 b
chakan h 490 510 650 t
punegis h 150 410 870 t
lonikand1 v 740 430 840 t+78,0
lonikand2 v 900 500 800 b
karjat h 860 1120 1380 b+92,5
puneeast h 1020 1000 1265 b
girawali v 1720 450 880 t+66,0
kallam h 330 1320 1600 b-90,0
parlipg h 330 1640 1920 b+80,0
newparli h 990 1800 1950 b
kumbhargaon h 830 2020 2240 b
chandrapur h 330 2030 2270 t
chandrapur2 v 2400 390 710 b
jejuri h 930 440 650 b+40,0
koyna4 h 1040 300 500 l
newkoyna h 1230 360 500 l
karad h 1120 560 830 l
kolhapur3 h 1400 660 860 b
alkud h 1400 1050 1300 b
solapurpg h 1120 1280 1695 b+43,0
lamboti h 1120 1730 1890 b+40,0`;
  const C4 = `
karjat lonikand2 : 1225 > 540
karjat lonikand2 : 1185 > 590
karjat girawali : 1275 > 540
karjat girawali : 1315 > 590
karjat puneeast : 1180 > 1180
karjat puneeast : 1220 > 1220
puneeast lonikand2 : 1060 > 690
puneeast lonikand2 : 1030 > 735
lonikand1 lonikand2 : 540 > 540
lonikand1 lonikand2 : 590 > 590
lonikand1 jejuri : 775 > 500
lonikand1 jejuri : 805 > 690,805 > 690,850 > 590,850 > 590
jejuri karad : 625 > 625,890 > 690,890 > 690
jejuri koyna4 : 470 > 470
lonikand1 koyna4 : 745 > 330
lonikand1 talegaon : 630 > 630
lonikand1 chakan : 570 > 620
chakan talegaon : 540 > 570
talegaon punegis : 455 > 430
talegaon punegis : 475 > 448
talegaon punegis : 495 > 466
talegaon punegis : 515 > 484
talegaon kharghar : 540 > 265
talegaon vikhroli : 600 > 265
kharghar vikhroli : 225 > 225
kharghar kalwa : 185 > 540
vikhroli kalwa : 185 > 600
punegis lonikand1 : 710 > 460
punegis lonikand1 : 685 > 490
koyna4 newkoyna : 400 > 400
koyna4 newkoyna : 430 > 430
newkoyna karad : 440 > ~1310 > 620
newkoyna karad : 475 > ~1285 > 590
karad kolhapur3 : 700 > 700
karad kolhapur3 : 730 > 730
karad solapurpg : 800 > ~1200 > 1320
kolhapur3 solapurpg : 790 > ~1260 > 1370
kolhapur3 alkud : 835 > ~1330 > 1090
alkud solapurpg : 1265 > ~1330 > 1420
girawali lamboti : 860 > 1775
lamboti solapurpg : 1760 > ~1210 > 1640
solapurpg parlipg : 1655 > 1655
solapurpg parlipg : 1680 > 1680
parlipg kallam : 1870 > ~235 > 1560
parlipg kallam : 1900 > ~210 > 1535
kallam punegis : 1365 > ~235 > 800
kallam punegis : 1390 > ~210 > 830
girawali newparli : 790 > 1860
girawali newparli : 820 > 1830
girawali kumbhargaon : 620 > 2080
girawali kumbhargaon : 650 > 2050
kumbhargaon chandrapur2 : 2170 > 600
kumbhargaon chandrapur2 : 2210 > 640
girawali chandrapur : 520 > 2065
chandrapur chandrapur2 : 2190 > 480
chandrapur chandrapur2 : 2235 > 430
kallam * : 1445 > 1445,540
kallam * : 1495 > 1495,540`;
  const B2 = `
karjat h 900 1180 1480 l
shirsuphal h 700 820 960 l
bhigwan h 700 1005 1245 b
bhose h 700 1340 1530 t
ahilyanagar v 1800 660 980 t+100,0
supa h 540 1580 1740 t
jeurkhandke h 800 2050 2200 b
babhaleshwar h 480 1990 2240 r
patoda v 2330 870 1010 t
beed v 2640 870 1010 t
girawali v 2920 860 1380 t
waghala v 3330 1160 1380 t
jeur h 1080 1170 1470 l
tembhurni h 1210 980 1100 l
malinagar h 1310 980 1100 l
pandharpur h 1420 640 1200 l
bhalwani h 1510 640 740 l
khanapur h 1600 810 910 r
vita h 1800 640 920 b+60,0
karad h 1800 340 540 t
karkambh h 1340 1380 1480 l
lamboti h 1640 1370 2000 b-170,0
solapurpg v 1650 1130 1480 b
southsolapur v 1800 1190 1260 r
narangwadi v 1800 1310 1380 r
bale h 1560 2090 2310 l
vairag h 1840 1560 1680 b
tuljapur h 1840 1780 1900 b
murud h 1640 2370 2470 r
paranda v 2020 1000 1240 b
barshi h 1085 2140 2270 t
osmanabad v 2400 1080 1320 b
parlipg v 2570 1080 1270 t
parli1 v 2770 1140 1440 b
baramati h 560 520 720 l
kurkumbh v 470 670 800 b
jejuri h 420 340 560 l
jejuriold h 420 630 760 r
lonand h 240 360 800 t-60,0
phaltan h 240 930 1230 t+60,0
bothe h 380 830 960 r
walchand h 460 1030 1230 r
phursungi v 180 410 590 t
theur v -180 410 690 t
lonikand1 v -420 380 740 b
lonikand2 v -640 500 700 b`;
  const C2 = `
karjat ahilyanagar : 1440 > 850
karjat bhose : 1390 > 1390
karjat shirsuphal : 1195 > ~840 > 920
karjat bhigwan : 1222 > 1222
karjat jeur : 1290 > 1290
karjat jeur : 1340 > 1340
ahilyanagar bhose : 790 > 1490
ahilyanagar babhaleshwar : 690 > 2030
ahilyanagar jeurkhandke : 725 > 2085
jeurkhandke babhaleshwar : 2160 > 2160
ahilyanagar patoda : 900 > 900
ahilyanagar patoda : 950 > 950
patoda beed : 900 > 900
patoda beed : 960 > 960 + Manjarsumba@2485,960 b
beed girawali : 900 > 900
beed girawali : 960 > 960
shirsuphal kurkumbh : 850 > 770
kurkumbh baramati : 705 > 560
bhigwan baramati : 1030 > ~630 > 690 + Kalyani@780,630 t + Baramati Agro@915,630 t
bhigwan walchand : 1080 > 1080
bhigwan walchand : 1170 > 1170 + Loni Deokar@1170,580 r
walchand phaltan : 1080 > 1080
walchand phaltan : 1170 > 1170 + CSSKL Bhavaninagar@1170,350 r
phaltan lonand : 990 > ~160 > 740
phaltan bothe : 945 > 945
lonand bothe : 770 > ~310 > 850
baramati jejuri : 540 > 540
baramati jejuriold : 690 > 690 + ISMT (tap)@690,490>750,490 r
lonand jejuri : 400 > 400
lonand jejuriold : 690 > 690
jejuri phursungi : 375 > 460
jejuri phursungi : 410 > 500
phursungi theur : 440 > 440
phursungi theur : 485 > 485
phursungi theur : 555 > 555 + Serum@65,555 b + Magarpatta@-70,555 b
theur lonikand1 : 640 > 640
lonikand1 lonikand2 : 600 > 600
babhaleshwar lonikand1 : 2120 > 2120,60 > -300,60 > -300,430 > 430 + Ranjangaon@300,60 b
jeur solapurpg : 1430 > 1430,1160 > 1160
jeur karkambh : 1430 > 1430 + VSSK@1430,1255 r
karkambh lamboti : 1430 > 1430
jeur tembhurni : 1205 > ~1140 > 1040
tembhurni malinagar : 1040 > 1040
malinagar pandharpur : 1040 > 1040
pandharpur lamboti : 1170 > ~1540 > 1390
pandharpur bhalwani : 690 > 690
bhalwani vita : 690 > 690 + Varkute@690,1600 l + Hivarwadi@690,1690 l
pandharpur khanapur : 860 > 860
khanapur vita : 860 > 860
vita karad : 670 > ~1870 > 480
solapurpg bale : 1420 > 2170
solapurpg bale : 1450 > 2135
solapurpg southsolapur : 1210 > 1210
solapurpg southsolapur : 1240 > 1240
solapurpg narangwadi : 1330 > 1330
solapurpg narangwadi : 1360 > 1360
bale lamboti : 2140 > ~1700 > 1975
bale osmanabad : 2280 > 1295
lamboti tuljapur : 1820 > 1820
lamboti tuljapur : 1860 > 1860
lamboti vairag : 1620 > 1620
osmanabad paranda : 1210 > 1210
paranda barshi : 1150 > 2170
barshi osmanabad : 2240 > 1150
jeur paranda : 1400 > 1020
jeur paranda : 1440 > 1048
osmanabad parlipg : 1110 > 1110
lamboti murud : 1930 > ~1750 > 2420
murud parli1 : 2420 > 1410
parlipg parli1 : 1160 > 1160
parlipg parli1 : 1195 > 1195
parlipg parli1 : 1240 > 1240 + Harangul@2668,1240 b
parli1 girawali : 1170 > 1170
parli1 girawali : 1215 > 1215
girawali waghala : 1190 > 1190
girawali waghala : 1230 > 1230
girawali waghala : 1320 > 1320 + Parli Unit 8@3030,1320 b + Parbhani@3210,1320 b
supa * : 1630 > 1630,790
supa * : 1690 > 1690,790`;
  // Where a bus or a circuit is normally open, and which way the 400 and 220 kV sheets are laid out
  const OPEN = [{ kv: 220, x: 930, y: 1420, v: false, note: 'Generally open', on: 'pandharpur' }, { kv: 220, x: 1430, y: 1205, v: true, note: 'Open', on: 'jeur karkambh' }];
  const SHIFT = { 400: [0, 0], 220: [-80, 1640] };
  const TITLE = { 400: ['Grid connectivity: 400 kV side', 1240, 40], 220: ['Grid connectivity: 220 kV side', 1330, -10] };
  const NAME = { 400: { punegis: '765/400 kV Pune GIS (Shikrapur PG)', puneeast: '765/400 kV Pune East', talegaon: 'Pune PG (Talegaon)' }, 220: { jejuri: '400 kV Jejuri', babhaleshwar: '400 kV BBLR', lamboti: '400 kV Lamboti', ahilyanagar: 'Ahilyanagar (Sonewadi)', jejuriold: 'Jejuri I (Old)', phaltan: 'Phaltan', lonikand1: '400 kV Lonikand I', lonikand2: '400 kV Lonikand II', karad: '400 kV Karad', girawali: '400 kV Girawali', parlipg: '400 kV Parli PG', solapurpg: '400 kV Solapur PG' } };

  const bars = [], ckts = [];
  for (const [kv, t] of [[400, B4], [220, B2]]) for (const r of t.trim().split('\n')) {
    const [id, o, c, a, b, l] = r.split(' '), m = l.match(/^([tblr])(?:([+-]\d+),(-?\d+))?$/);
    bars.push({ id, kv, v: o === 'v', c: +c, a: +a, b: +b, side: m[1], dx: +(m[2] || 0), dy: +(m[3] || 0) });
  }
  const bar = (id, kv) => bars.find(b => b.id === id && b.kv === kv);
  const on = (b, t) => b.v ? [b.c, t] : [t, b.c];
  for (const [kv, t] of [[400, C4], [220, C2]]) for (const r of t.trim().split('\n')) {
    const [h, body] = r.split(' : '), [a, b] = h.split(' '), [way, ...mid] = body.split(' + '), w = way.trim().split(' > '), A = bar(a, kv), Z = b === '*' ? null : bar(b, kv);
    const first = on(A, +w[0]), last = Z ? on(Z, +w[w.length - 1]) : w[w.length - 1].split(',').map(Number), p = [first];
    const inner = w.slice(1, -1);
    if (inner.length && inner[0][0] === '~') { const m = +inner[0].slice(1); p.push(A.v ? [m, first[1]] : [first[0], m], A.v ? [m, last[1]] : [last[0], m]); }
    else if (inner.length) inner.forEach(q => p.push(q.split(',').map(Number)));
    else if (Z && first[0] !== last[0] && first[1] !== last[1]) p.push(A.v ? [last[0], first[1]] : [first[0], last[1]]);
    p.push(last);
    ckts.push({ a, b: Z ? b : null, kv, p, mid: mid.map(s => { const m = s.match(/^(.+)@(-?\d+),(-?\d+)(?:>(-?\d+),(-?\d+))? ([tblr])$/); return { name: m[1], at: [+m[2], +m[3]], to: m[4] ? [+m[4], +m[5]] : null, side: m[6] }; }) });
  }
  return { bars, ckts, bar, OPEN, SHIFT, TITLE, NAME };
});
