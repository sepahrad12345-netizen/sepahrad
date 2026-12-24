// شخصیت‌ها: شناسه، نام، سبک، لولی که بازش می‌کند، زن یا مرد
export const SKINS = [
  ['hero', 'Marcus', 'Rekabi o Jean', 1], ['m20', 'Tyler', 'Hoodie Ghahvei', 2], ['f08', 'Emma', 'T-shirt Tarhdar o Jean', 2], ['m11', 'Dominic', 'Pirahan Meshki', 3], ['f05', 'Sophia', 'Kot Chaharkhane', 4], ['m09', 'Ryan', 'T-shirt Tire o Jean', 5],
  ['f04', 'Chloe', 'Kapshan Charm', 6], ['m06', 'Lucas', 'Bolooz Ghermez', 7], ['f14', 'Olivia', 'Kot Baft', 8], ['m10', 'Jason', 'Garmkon Zereshki', 9], ['f07', 'Natalie', 'Kot Charm o Chakme', 10], ['m04', 'Ethan', 'Kapshan Kolahdar', 11],
  ['f09', 'Isabella', 'Kot Boland Pashmi', 12], ['bm6', 'Daniel', 'Pirahan Sefid', 13], ['f15', 'Grace', 'Pirahan Abi o Morvarid', 14], ['m07', 'Adrian', 'Kot Toosi', 15], ['fp2', 'Victoria', 'Lebas Mehmani', 16], ['bm2', 'Nathan', 'Kot o Shalvar Sormei', 17], ['bf4', 'Vanessa', 'Kot o Shalvar Rah-Rah', 18], ['bm1', 'Vincent', 'Kot o Shalvar Meshki', 20],
].map(([id, name, look, lv]) => ({ id, name, look, lv, f: id.includes('f'), src: id === 'hero' ? './assets/models/hero.glb' : `./assets/models/skins/${id}.glb`, img: `./assets/models/skins/${id}.webp` }));
export const MAXLV = 999; // آخرین لول بازی
export const need = l => Math.min(6000, 150 + 45 * (l - 1) + 2 * (l - 1) ** 2); // امتیاز لازم برای رفتن از لول l به بعدی
