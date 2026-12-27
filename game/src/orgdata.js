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
export const HQ = { shahin: [800.5, -140], alvand: [63.5, 666], police: [-312, 24] };
export const DROPS = [[-608, 463.1, 'Payin Shahr'], [-735, 560, 'Koochehaye Payin Shahr'], [-500, 350, 'Naziabad'], [1120, 300, 'Shahrak Sanati'], [1188, 640, 'Anbarhaye Sanati'], [740, 540, 'Bandar'], [-300, -150, 'Park-e Laleh'], [60, 745, 'Sahel'], [-160, 870, 'Eskele'], [-770, -230, 'Shahrara'], [780, -730, 'Niavaran'], [250, -660, 'Bala Shahr'], [966, 60, 'Shahrak Shargh'], [80, 560, 'Khorasan'], [-240, 340, 'Moniriyeh'], [-560, -500, 'Zir-e Pol-e Hemmat']];
