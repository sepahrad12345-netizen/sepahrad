// ماشین‌های بازی. group: دسته، color: رنگ شروع، plate: ارتفاع مرکز پلاک جلو و عقب به متر (صفر یعنی بدون پلاک)
const S = 'https://sketchfab.com/3d-models/', by = (a, t, u) => ({ author: a, title: t, url: S + u });
export const CARS = [
  { id: 'peugeot405', group: 'city', name: 'Peugeot 405', color: '#e9e9e4', plate: [0.42, 0.53], credit: by('Mehrdad995', '1994 Peugeot 405 GLX (facelift version)', 'b9b69099434c45bdb3265417dd720752') },
  { id: 'samand', group: 'city', name: 'Samand', color: '#aeb2b5', plate: [.44, .80], credit: by('Mpgs.studio3DModels', 'IKCO SAMAND X7', 'ikco-samand-x7-free-iranian-car-ab580f4bc3c9404d8634bed918d40831') },
  { id: 'peugeot206', group: 'city', name: 'Peugeot 206', color: '#7d1420', plate: [.42, .56], credit: by('Mona x Supercars', 'Peugeot 206', '44ac8a85939f4e3089649d4712275886') },
  { id: 'l90', group: 'city', name: 'Tondar 90', color: '#e9e9e4', plate: [.36, .80], credit: by('tiunov.se', 'Renault Logan', 'f5ae16799df040d88ad155fb3fc7aacb') },
  { id: 'pride', group: 'city', name: 'Pride', color: '#e9e9e4', plate: [.40, .72], credit: by('Villanueva-Jonatan', 'Vehicle_Pride - Los Angeles Crimes', 'vehicle-pride-los-angeles-crimes-aac345a64be7487a8879f13a8ab78aae') },
  // این دو مجوز مشخصی ندارن؛ فایلشون توی مخزن عمومی نیست (assets/models/cars/CREDITS.md)
  { id: 'peugeot207', group: 'city', name: 'Peugeot 207', color: '#aeb2b5', plate: [.30, .79], credit: { author: 'Sazande namoshakhas, bedoone mojavez-e moshakhas', title: 'Peugeot 207', url: 'https://github.com/alexr4/Processing-VariousRnD' } },
  { id: 'pars', group: 'city', name: 'Peugeot Pars', color: '#e9e9e4', plate: [.40, .72], credit: { author: 'Sazande namoshakhas, bedoone mojavez-e moshakhas', title: 'Peugeot Pars TU5', url: 'https://github.com/0AlirezaRamezani0/kilometer-2' } },
  { id: 'cielo', group: 'city', name: 'Daewoo Cielo', color: null, plate: [0.42, 0.5], credit: by('sMoKi', 'Daewoo - Nexia\\Cielo', 'none-90006f59fd594d2b95f1469f651491f1') },
  { id: 'duster', group: 'suv', name: 'Renault Duster', color: '#8a3b12', plate: [0.47, 0.85], credit: by('razor24', '2011 Dacia (Renault) Duster', '30bc2e09de66426bb67be72c95fa2476') },
  { id: 'camry', group: 'city', name: 'Toyota Camry', color: '#33373b', plate: [.42, .85], credit: by('Ford mondeo', 'Toyota Camry 40', '560c174d073f4a10bb153ded41ada8c9') },
  { id: 'e30', group: 'germ', name: 'BMW E30 M3', color: '#7d1420', plate: [0.36, 0.57], credit: by('Martin Trafas', '[FREE] BMW M3 E30', 'none-ac3c7013434e403e8faff87948caf422') },
  { id: 'e34', group: 'germ', name: 'BMW E34', color: '#0b0c0e', plate: [.36, .74], credit: by('Myedsu', 'BMW E34 [stance style]', 'ffe1a3a1bcb34e0bb80f1aa41c9edb46') },
  { id: 'e90', group: 'germ', name: 'BMW E90', color: '#12244a', plate: [.4, .72], credit: by('rifdanzz', 'BMW 320i E90 Low Polly', '28f0bc2f0083417a8e521150529034d6') },
  { id: 'x5', group: 'suv', name: 'BMW X5 M', color: '#e9e9e4', plate: [.6, .95], credit: by('David_Holiday', '2020 BMW X5 M Competition', '9b211d525797457e988c903f67d0b753') },
  { id: 'benz190', group: 'germ', name: 'Benz 190 EVO', color: '#0b0c0e', plate: [0.34, 0.68], credit: by('Betier Models', 'Mercedes 190E EVO 1982 3D Model Free', 'none-15e5576f4b724f2db357165caed3492b') },
  { id: 'gclass', group: 'suv', name: 'Benz G Class', color: '#0b0c0e', plate: [0.62, 0.52], credit: by('Lexyc16', 'Mercedes Benz G-class W263', '1a2a52b16cad4e618af347461817895c') },
  { id: 'amggt', group: 'sport', name: 'Benz AMG GT', color: '#aeb2b5', plate: [.3, .5], credit: by('Yan Carvalho', 'Mercedes Benz AMG GT', '661dcab94455463784651a3ebc63cfb9') },
  { id: 'megane', group: 'city', name: "Renault Megane", color: "#33373b", plate: [0.47, 0.48], credit: by("Mona x Supercars", "Renault Megane Sedan", "0c0d6c54a2424feb95447400a5c5e50e") },
  { id: 'golf', group: 'city', name: "Volks Golf GTI", color: "#e9e9e4", plate: [0.42, 0.51], credit: by("Mona x Supercars", "Volkswagen Golf 8. GTI (A8)", "e87d7c0f8937481db236529beb5ecab7") },
  { id: 'lada', group: 'city', name: "Lada 2107", color: "#12244a", plate: [0.42, 0.62], credit: by("tiunov.se", "LADA 2107", "none-31201f80892b404a8e49c272490a664c") },
  { id: 'picanto', group: 'city', name: "Kia Picanto", color: "#7d1420", plate: [0.42, 0.5], credit: by("Nieve5677", "Kia Picanto Morning GT-Line", "b4fd928f3e814ef29900c706bccc344d") },
  { id: 'prius', group: 'city', name: "Toyota Prius", color: "#e9e9e4", plate: [0.4, 0.72], credit: by("Doz3", "Toyota Prius 2012", "04eaf6b288cc466785365b7d985e3b29") },
  { id: 'lexus', group: 'city', name: "Lexus ES", color: "#aeb2b5", plate: [0.48, 0.8], credit: by("Mona x Supercars", "Lexus ES Hybrid", "b4edfa2fd5cc48ada679352215e0105e") },
  { id: 'a6', group: 'city', name: "Audi A6", color: "#12244a", plate: [0.5, 0.78], credit: by("Mona x Supercars", "Audi A6 55 TFSI Quattro (C8)", "04925f2cea0c4090a58d13d88e3f16d9") },
  { id: 'eclass', group: 'germ', name: "Benz E Class", color: "#0b0c0e", plate: [0.4, 0.75], credit: by("Black Snow", "Mersedes-Benz E-class w212", "none-820387a848a8449eb6565ff35e74388a") },
  { id: 'gullwing', group: 'germ', name: "Benz 300SL", color: "#aeb2b5", plate: [0, 0.55], credit: by("Lexyc16", "Mercedes-Benz 300 SL Gullwing", "505241c829c540a4921533000736904e") },
  { id: 'hilux', group: 'suv', name: "Toyota Hilux", color: "#e9e9e4", plate: [0.62, 0.6], credit: by("David_Holiday", "Toyota Hilux 2007", "0234ebed01ee4b87affed0e58673247e") },
  { id: 'tucson', group: 'suv', name: "Hyundai Tucson", color: "#aeb2b5", plate: [0.44, 0.7], credit: by("razor24", "2015 Hyundai Tucson", "7674a3bd168a451daf73fc0a33d39589") },
  { id: 'sportage', group: 'suv', name: "Kia Sportage", color: "#e9e9e4", plate: [0.5, 0.95], credit: by("xnova360", "Carro KIA Sportage Xnova360", "212016fe1b8b47fda3d0c30e1a22af2f") },
  { id: 'x3', group: 'suv', name: "BMW X3", color: "#12244a", plate: [0.5, 0.95], credit: by("tonielpro520", "2020 BMW X3", "5142078aebec406688e19401985050ec") },
  { id: 'q7', group: 'suv', name: "Audi Q7", color: "#33373b", plate: [0.57, 0.95], credit: by("razor24", "2015 Audi Q7", "65917c52e0b24f1289126128600ed7aa") },
  { id: 'cullinan', group: 'suv', name: "Rolls-Royce Cullinan", color: null, plate: [0.55, 0.87], credit: by("NewViStudios", "Rolls Royce Cullinan", "61f16a1d5be2403abcdd8fa552f730f7") },
  { id: 'porsche911', group: 'sport', name: "Porsche 911 Turbo", color: "#0b0c0e", plate: [0.4, 0.42], credit: by("Lexyc16", "Porsche 911 (930) Turbo 1975", "de1ffd344c41481892511f7fd332c136") },
  { id: 'r34', group: 'sport', name: "Nissan Skyline R34", color: "#12244a", plate: [0.36, 0.5], credit: by("Lexyc16", "Nissan Skyline R34 GT-R", "ff8fb2251dfa4bb9979e7022c5a6666c") },
  { id: 'supra', group: 'sport', name: "Toyota Supra", color: "#7d1420", plate: [0.35, 0.46], credit: by("Martin Trafas", "Toyota Supra MK IV (1994)", "none-eb9bb1eb41db431cb078088ae1ce45f8") },
  { id: 'mustang', group: 'sport', name: "Ford Mustang GT500", color: "#12244a", plate: [0.36, 0.6], credit: by("Jiaxing", "Ford Mustang Shelby GT500", "0eaa7a16796540f29461ddae05ecdeb3") },
  { id: 'challenger', group: 'sport', name: "Dodge Challenger", color: "#0b0c0e", plate: [0.36, 0.5], credit: by("SDC PERFORMANCE™️", "( FREE ) Dodge Challenger SRT", "38a1fd572beb433fa2d26d8c1070c8fa") },
  { id: 'aventador', group: 'sport', name: "Lamborghini Aventador", color: "#e0a400", plate: [0, 0.42], credit: by("BlackCube", "Lamborghini Aventador", "none-2263b49846d840618046538012720c59") },
];
// ماشین‌های کار؛ seat: جای راننده (x, y, z). اتوبوس مدل خودمان است (bus.js)
CARS.push(
  { id: 'm3e92', group: 'germ', name: 'BMW M3', color: '#12244a', plate: [.36, .58], credit: by('Black Snow', 'BMW M3 E92', 'none-c35a14d811b042d792a6da69381f7f80') },
  { id: 'cls500', group: 'germ', name: 'Benz CLS500', color: '#0b0c0e', plate: [.4, .72], credit: by('Black Snow', 'Mercedes-Benz CLS', 'none-3b11611c6d06415b82b96495f5f249ce') },
  { id: 's500', group: 'germ', name: 'Benz S500', color: '#aeb2b5', plate: [.4, .72], credit: by('Black Snow', 'Mercedes-Benz S-Class', 'none-6b1c0ad55406406a8cf8177dc0a4f2b9') });
CARS.push(
  { id: 'p3008', group: 'suv', name: 'Peugeot 3008', color: '#7d1420', plate: [0.61, 0.9], credit: by("David_Holiday", "Peugeot 3008", '3e5e14fdb1f94f25a5b572caf518f55d') },
  { id: 'elantra', group: 'city', name: 'Hyundai Elantra N', color: '#aeb2b5', plate: [0.42, 0.52], credit: by("Maroi Mister Let Me Think Official 3D Studio", "2021-2023 Hyundai Elantra N", '673a4a83715d411ba713c0c270cdf93f') },
  { id: 'e39', group: 'germ', name: 'BMW E39 M5', color: '#33373b', plate: [0.45, 0.72], credit: by("Black Snow", "BMW E39 Free", 'none-531a5a93da5d493d9918eb36f011c20d') },
  { id: 'cruiser', group: 'suv', name: 'Toyota Land Cruiser', color: '#e9e9e4', plate: [0.67, 0.91], credit: by("David_Holiday", "Toyota Land Cruiser J200 2017", '374e85a6e18743429f6d9c0e7bbffb3c') },
  { id: 'rrsport', group: 'suv', name: 'Range Rover Sport', color: '#0b0c0e', plate: [0.55, 1.02], credit: by("Mona x Supercars", "Land Rover Range Rover Sport SVR", '5462d65acb0e4dca8c20da82360261db') },
  { id: 'cayenne', group: 'suv', name: 'Porsche Cayenne', color: '#33373b', plate: [0.52, 0.62], credit: by("Ddiaz Design", "2022 Porsche Cayenne Turbo GT", '74fbea5a4dfc4197839fdd2bf654369a') },
  { id: 'panamera', group: 'germ', name: 'Porsche Panamera', color: '#12244a', plate: [0.36, 0.68], credit: by("Ddiaz Design", "2021 Porsche Panamera Turbo S Sport Turismo", 'f2269fdf74f64257a3a9b0872eb9b2d8') },
  { id: 'g63', group: 'suv', name: 'Benz G63 AMG', color: '#0b0c0e', plate: [0.62, 0.61], credit: by("Black Snow", "Mersedes-Benz G63 AMG", 'none-e5e2a1d2238048a1a494b3df983c16bb') },
  { id: 'maybach', group: 'suv', name: 'Maybach GLS 600', color: '#0b0c0e', plate: [0.63, 0.95], credit: by("Black Snow", "Mersedes- Benz Maybach GLS 600", 'none-34c4687ba8204efaa7551afea9f5689f') },
  { id: 'm4', group: 'germ', name: 'BMW M4', color: '#e9e9e4', plate: [0.51, 0.79], credit: by("Black Snow", "BMW M4 f82", 'none-8e87379f40fd40dcac0a751e22c1a188') },
  { id: 'gtr', group: 'sport', name: 'Nissan GT-R R35', color: '#aeb2b5', plate: [0, 0.58], credit: by("Black Snow", "Nissan Skyline GTR r35", 'none-7b142ea3376e4811a326256c59bbc7a2') },
  { id: 'gt3', group: 'sport', name: 'Porsche 911 GT3 RS', color: '#c2451d', plate: [0.57, 0.64], credit: by("ChevroletSS", "Porsche 911 GT3", 'none-78d5c47ab2554c2592b7e499179a0792') },
  { id: 'f8', group: 'sport', name: 'Ferrari F8 Tributo', color: '#a01218', plate: [0, 0.55], credit: by("Ddiaz Design", "2020 Ferrari F8 Tributo", '8a86c4d634f64f8b8ee836bc93fa6ac8') },
  { id: 'chiron', group: 'sport', name: 'Bugatti Chiron', color: '#12244a', plate: [0, 0.6], credit: by("DisneyCars", "2023 Bugatti Chiron Profilee", '6da5092ee455446cb050e4c6b4a3ac05') });
CARS.push(
  { id: 'azera', group: 'city', name: 'Hyundai Azera', color: '#aeb2b5', plate: [0.42, 0.8], credit: by("Nieve5677", "2009 Hyundai Azera", '711b67ea05f9441a863dce4badaca660') },
  { id: 'jacj3', group: 'city', name: 'JAC J3', color: '#e9e9e4', plate: [0.42, 0.82], credit: by("Rafael Novais", "Jac J3 - All Black Car", 'a44f33e047b645c0a164e06f4ca4e24c') },
  { id: 'peykan', group: 'city', name: 'Peykan 48', color: '#ece7d8', plate: [.45, .43], credit: by('87-Motors', 'Peykan48', '39fd8063cefd485aa1e22db4a9eace9d') },
  { id: 'r5', group: 'city', name: 'Renault 5', color: '#e0a400', plate: [.45, .77], credit: by('41iveR', 'Renault 5 V2', '8e1b46fcc3144809b3aec69028eb1811') },
  { id: 'zamyad', group: 'suv', name: 'Nissan Zamyad', color: '#4a9fe6', plate: [.42, .42], credit: by('tazeshiyasin', 'iranian Zamyad', 'ff757f94da2744d1ab31c1e7e104197f') },
  { id: 'xantia', group: 'city', name: 'Citroen Xantia', color: '#6f8583', plate: [.48, .74], credit: by('YAEMRM', 'Citroen Xantia - سیتروئن زانتیا', 'f446dacbcfbc48c6870e0f2339987f0f') },
  { id: 'saina', group: 'city', name: 'Saipa Saina', color: '#e9e9e4', plate: [.48, .77], credit: by('akyolefe319', 'Saipa 232', 'f205582239a64730848fffb4a09881cc') },
  { id: 'p406', group: 'city', name: 'Peugeot 406', color: null, plate: [0.4, 0.74], credit: by("DisneyCars", "1998 Peugeot 406", '4b55488b331041c299955a937334113b') },
  { id: 'rav4', group: 'suv', name: 'Toyota RAV4', color: '#e9e9e4', plate: [.565, .92], credit: by("tonielpro520", "2021 Toyota RAV4 Hybrid", 'de74fe4e98004c92b1103947597d1b53') },
  { id: 'xtrail', group: 'suv', name: 'Nissan X-Trail', color: '#7d1420', plate: [0.52, 0.88], credit: by("Ddiaz Design", "2023 Nissan X-Trail 4x4-i", 'f9f2cbdacac74ee7acfe1c731195ccaa') },
  { id: 'carnival', group: 'suv', name: 'Kia Carnival', color: '#33373b', plate: [0.46, 0.86], credit: by("Doz3", "Kia Carnival 2011", '855c464351f244cbaafa8269a5d472df') },
  { id: 'frontier', group: 'suv', name: 'Nissan Vanet Do Kabin', color: '#12244a', plate: [0, 0.62], credit: by("David_Holiday", "Nissan Frontier/Navara", '144b72c190b54463a29e0fe0075824fa') });
export const WORKS = [
  { id: 'bus', group: 'work', name: 'Otoboos Shahri', color: '#1d6b57', plate: [.55, .72], seat: [.62, .54, 4.0], base: 5.9, credit: { author: 'Iran 021', title: 'City bus' } },
  { id: 'titan', group: 'work', name: 'Vanet Bari', color: '#e9e9e4', plate: [.45, .62], seat: [.38, .42, 1.18], credit: by('kekis69', 'Mazda Titan 92 Lowpoly', 'mazda-titan-92-lowpoly-d1496fb911e749f89f07ec1e9e7e2445') },
  { id: 'sprinter', group: 'work', name: 'Van', color: '#e9e9e4', plate: [.45, .6], seat: [.45, .42, .98], credit: by('Savelliy 07', 'Mercedes-Benz Sprinter', 'mercedes-benz-sprinter-152f62800be34652af0545487129ca2e') },
];
export const GROUPS = [['city', 'Khiabooni'], ['germ', 'BMW o Benz'], ['suv', 'Shasi Boland'], ['sport', 'Sport']];
export const PAINTS = [['Sefid', '#e9e9e4'], ['Noghrei', '#aeb2b5'], ['Nook Medadi', '#33373b'], ['Meshki', '#0b0c0e'], ['Albalooi', '#7d1420'], ['Sormei', '#12244a'], ['Sabz Yashmi', '#143a2c'], ['Zard Taxi', '#e0a400'], ['Ghermez', '#b8101a'], ['Abi Barghi', '#1455c8'], ['Narenji', '#d9500f'], ['Banafsh', '#4a1f78'], ['Firoozei', '#0f8a92'], ['Sabz Limooi', '#7fae1c'], ['Nescafe', '#6b5138'], ['Toosi Siman', '#8b9095']];
