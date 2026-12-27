// داده‌ی مشترک سازمان‌ها؛ سرور هم همین فایل را می‌خواند تا دو نسخه نشود
const W = (...a) => a.map(n => n * 1e3);
export const PAY_EVERY = 15, AD_COST = 60e3; // دقیقه، تومان
export const ORGS = {
  police: { n: 'Police', long: 'Police 021', c: '#4d86ff', lv: 10, pay: W(180, 210, 250, 300, 360, 450), ranks: ['Sarbaz', 'Goroohban', 'Afsar', 'Sargord', 'Sarhang', 'Farmande-ye Kol'], poi: 'police', about: 'Gasht, jarime, dastgiri va javab be 110.' },
  ems: { n: 'Orzhans', long: 'Orzhans 115', c: '#ff5a62', lv: 8, pay: W(180, 210, 250, 300, 360, 450), ranks: ['Karamooz', 'Emdadgar', 'Parastar', 'Pezeshk', 'Jarrah', 'Raees-e Bimarestan'], poi: 'hospital', about: 'Darman-e bazikon-ha, nejat-e zamin-gir-ha va javab be 115.' },
  mech: { n: 'Mechaniki', long: 'Emdad Mechanic', c: '#f2b81c', lv: 5, pay: W(160, 190, 225, 270, 330, 420), ranks: ['Shagerd', 'Komak Mechanic', 'Mechanic', 'Ostakar', 'Sar Ostakar', 'Sahab-e Tamirgah'], poi: 'mech', about: 'Tamir va benzin resani be mashin-e bazikon-ha, harjaye shahr.' },
  news: { n: 'Khabargozari', long: 'Khabargozari 021', c: '#ff7a3d', lv: 5, pay: W(160, 190, 225, 270, 330, 420), ranks: ['Karamooz', 'Khabarnegar', 'Gozareshgar', 'Dabir', 'Sardabir', 'Modir-e Shabake'], poi: 'hq_news', about: 'Khabar-e zende, mosahebe va taeed-e agahi-haye mardom.' },
  shahin: { n: 'Shahin', long: 'Khandan-e Shahin', c: '#c23a44', lv: 8, maf: 1, pay: W(140, 170, 205, 250, 310, 400), ranks: ['Tazevared', 'Sarbaz', 'Mohafez', 'Sardaste', 'Moaven', 'Pedarkhande'], poi: 'hq_shahin', about: 'Mahalle gereftan va mahmoole. Raghib: Khandan-e Alvand.' },
  alvand: { n: 'Alvand', long: 'Khandan-e Alvand', c: '#5a8fd8', lv: 8, maf: 1, pay: W(140, 170, 205, 250, 310, 400), ranks: ['Tazevared', 'Sarbaz', 'Mohafez', 'Sardaste', 'Moaven', 'Pedarkhande'], poi: 'hq_alvand', about: 'Mahalle gereftan va mahmoole. Raghib: Khandan-e Shahin.' },
};
// جای تحویل محموله: حیاط هر مقر
export const HQ = { shahin: [508, -449], alvand: [360.5, 711], police: [132, -327.9] };
export const DROPS = [[819.8, 752.9, 'Sahel-e Bandar'], [-819.5, -172.1, 'Gharb-e Shahrara'], [-681.6, 477.9, 'Payin Shahr'], [1296.9, -72.9, 'Shahrak Shargh'], [1072.9, 554.8, 'Shahrak Sanati'], [-282.8, 727.1, 'Bolvar Saheli'], [-522.3, -552.1, 'Bala Shahr'], [432.1, 132, 'Markaz-e Shahr'], [22.1, 249.8, 'Khiaban Vali'], [1072.9, -509.9, 'Shargh-e Bala Shahr']];
