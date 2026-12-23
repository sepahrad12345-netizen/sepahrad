// ماشین‌های بازی. group: دسته، color: رنگ شروع، plate: ارتفاع مرکز پلاک جلو و عقب به متر (صفر یعنی بدون پلاک)
const S = 'https://sketchfab.com/3d-models/', by = (a, t, u) => ({ author: a, title: t, url: S + u });
export const CARS = [
  { id: 'peugeot405', group: 'city', name: 'پژو ۴۰۵', color: '#e9e9e4', plate: [0.42, 0.53], credit: by('Mehrdad995', '1994 Peugeot 405 GLX (facelift version)', 'b9b69099434c45bdb3265417dd720752') },
  { id: 'samand', group: 'city', name: 'سمند', color: '#aeb2b5', plate: [.44, .80], credit: by('Mpgs.studio3DModels', 'IKCO SAMAND X7', 'ikco-samand-x7-free-iranian-car-ab580f4bc3c9404d8634bed918d40831') },
  { id: 'peugeot206', group: 'city', name: 'پژو ۲۰۶', color: '#7d1420', plate: [.42, .56], credit: by('Mona x Supercars', 'Peugeot 206', '44ac8a85939f4e3089649d4712275886') },
  { id: 'l90', group: 'city', name: 'تندر ۹۰', color: '#e9e9e4', plate: [.36, .80], credit: by('tiunov.se', 'Renault Logan', 'f5ae16799df040d88ad155fb3fc7aacb') },
  { id: 'pride', group: 'city', name: 'پراید', color: '#e9e9e4', plate: [.40, .72], credit: by('Villanueva-Jonatan', 'Vehicle_Pride - Los Angeles Crimes', 'vehicle-pride-los-angeles-crimes-aac345a64be7487a8879f13a8ab78aae') },
  // این دو مجوز مشخصی ندارن؛ فایلشون توی مخزن عمومی نیست (assets/models/cars/CREDITS.md)
  { id: 'peugeot207', group: 'city', name: 'پژو ۲۰۷', color: '#aeb2b5', plate: [.30, .79], credit: { author: 'سازنده نامشخص، بدون مجوز مشخص', title: 'Peugeot 207', url: 'https://github.com/alexr4/Processing-VariousRnD' } },
  { id: 'pars', group: 'city', name: 'پژو پارس', color: '#e9e9e4', plate: [.40, .72], credit: { author: 'سازنده نامشخص، بدون مجوز مشخص', title: 'Peugeot Pars TU5', url: 'https://github.com/0AlirezaRamezani0/kilometer-2' } },
  { id: 'cielo', group: 'city', name: 'دوو سیلو', color: null, plate: [0.42, 0.5], credit: by('sMoKi', 'Daewoo - Nexia\\Cielo', 'none-90006f59fd594d2b95f1469f651491f1') },
  { id: 'duster', group: 'suv', name: 'رنو داستر', color: '#8a3b12', plate: [0.47, 0.85], credit: by('razor24', '2011 Dacia (Renault) Duster', '30bc2e09de66426bb67be72c95fa2476') },
  { id: 'camry', group: 'city', name: 'تویوتا کمری', color: '#33373b', plate: [.42, .85], credit: by('Ford mondeo', 'Toyota Camry 40', '560c174d073f4a10bb153ded41ada8c9') },
  { id: 'e30', group: 'germ', name: 'بی‌ام‌و E30 M3', color: '#7d1420', plate: [0.36, 0.57], credit: by('Martin Trafas', '[FREE] BMW M3 E30', 'none-ac3c7013434e403e8faff87948caf422') },
  { id: 'e34', group: 'germ', name: 'بی‌ام‌و E34', color: '#0b0c0e', plate: [.36, .74], credit: by('Myedsu', 'BMW E34 [stance style]', 'ffe1a3a1bcb34e0bb80f1aa41c9edb46') },
  { id: 'e90', group: 'germ', name: 'بی‌ام‌و E90', color: '#12244a', plate: [.4, .72], credit: by('rifdanzz', 'BMW 320i E90 Low Polly', '28f0bc2f0083417a8e521150529034d6') },
  { id: 'x5', group: 'suv', name: 'بی‌ام‌و X5 M', color: '#e9e9e4', plate: [.6, .95], credit: by('David_Holiday', '2020 BMW X5 M Competition', '9b211d525797457e988c903f67d0b753') },
  { id: 'benz190', group: 'germ', name: 'بنز ۱۹۰ EVO', color: '#0b0c0e', plate: [0.34, 0.68], credit: by('Betier Models', 'Mercedes 190E EVO 1982 3D Model Free', 'none-15e5576f4b724f2db357165caed3492b') },
  { id: 'gclass', group: 'suv', name: 'بنز G کلاس', color: '#0b0c0e', plate: [0.62, 0.52], credit: by('Lexyc16', 'Mercedes Benz G-class W263', '1a2a52b16cad4e618af347461817895c') },
  { id: 'amggt', group: 'sport', name: 'بنز AMG GT', color: '#aeb2b5', plate: [.3, .5], credit: by('Yan Carvalho', 'Mercedes Benz AMG GT', '661dcab94455463784651a3ebc63cfb9') },
  { id: 'megane', group: 'city', name: "رنو مگان", color: "#33373b", plate: [0.47, 0.48], credit: by("Mona x Supercars", "Renault Megane Sedan", "0c0d6c54a2424feb95447400a5c5e50e") },
  { id: 'golf', group: 'city', name: "فولکس گلف GTI", color: "#e9e9e4", plate: [0.42, 0.51], credit: by("Mona x Supercars", "Volkswagen Golf 8. GTI (A8)", "e87d7c0f8937481db236529beb5ecab7") },
  { id: 'lada', group: 'city', name: "لادا ۲۱۰۷", color: "#12244a", plate: [0.42, 0.62], credit: by("tiunov.se", "LADA 2107", "none-31201f80892b404a8e49c272490a664c") },
  { id: 'picanto', group: 'city', name: "کیا پیکانتو", color: "#7d1420", plate: [0.42, 0.5], credit: by("Nieve5677", "Kia Picanto Morning GT-Line", "b4fd928f3e814ef29900c706bccc344d") },
  { id: 'prius', group: 'city', name: "تویوتا پریوس", color: "#e9e9e4", plate: [0.4, 0.72], credit: by("Doz3", "Toyota Prius 2012", "04eaf6b288cc466785365b7d985e3b29") },
  { id: 'lexus', group: 'city', name: "لکسوس ES", color: "#aeb2b5", plate: [0.48, 0.8], credit: by("Mona x Supercars", "Lexus ES Hybrid", "b4edfa2fd5cc48ada679352215e0105e") },
  { id: 'a6', group: 'city', name: "آئودی A6", color: "#12244a", plate: [0.5, 0.78], credit: by("Mona x Supercars", "Audi A6 55 TFSI Quattro (C8)", "04925f2cea0c4090a58d13d88e3f16d9") },
  { id: 'eclass', group: 'germ', name: "بنز E کلاس", color: "#0b0c0e", plate: [0.4, 0.75], credit: by("Black Snow", "Mersedes-Benz E-class w212", "none-820387a848a8449eb6565ff35e74388a") },
  { id: 'gullwing', group: 'germ', name: "بنز 300SL", color: "#aeb2b5", plate: [0, 0.55], credit: by("Lexyc16", "Mercedes-Benz 300 SL Gullwing", "505241c829c540a4921533000736904e") },
  { id: 'hilux', group: 'suv', name: "تویوتا هایلوکس", color: "#e9e9e4", plate: [0.62, 0.6], credit: by("David_Holiday", "Toyota Hilux 2007", "0234ebed01ee4b87affed0e58673247e") },
  { id: 'tucson', group: 'suv', name: "هیوندای توسان", color: "#aeb2b5", plate: [0.44, 0.7], credit: by("razor24", "2015 Hyundai Tucson", "7674a3bd168a451daf73fc0a33d39589") },
  { id: 'sportage', group: 'suv', name: "کیا اسپورتیج", color: "#e9e9e4", plate: [0.5, 0.95], credit: by("xnova360", "Carro KIA Sportage Xnova360", "212016fe1b8b47fda3d0c30e1a22af2f") },
  { id: 'x3', group: 'suv', name: "بی‌ام‌و X3", color: "#12244a", plate: [0.5, 0.95], credit: by("tonielpro520", "2020 BMW X3", "5142078aebec406688e19401985050ec") },
  { id: 'q7', group: 'suv', name: "آئودی Q7", color: "#33373b", plate: [0.57, 0.95], credit: by("razor24", "2015 Audi Q7", "65917c52e0b24f1289126128600ed7aa") },
  { id: 'cullinan', group: 'suv', name: "رولزرویس کالینان", color: null, plate: [0.55, 0.87], credit: by("NewViStudios", "Rolls Royce Cullinan", "61f16a1d5be2403abcdd8fa552f730f7") },
  { id: 'porsche911', group: 'sport', name: "پورشه ۹۱۱ توربو", color: "#0b0c0e", plate: [0.4, 0.42], credit: by("Lexyc16", "Porsche 911 (930) Turbo 1975", "de1ffd344c41481892511f7fd332c136") },
  { id: 'r34', group: 'sport', name: "نیسان اسکای‌لاین R34", color: "#12244a", plate: [0.36, 0.5], credit: by("Lexyc16", "Nissan Skyline R34 GT-R", "ff8fb2251dfa4bb9979e7022c5a6666c") },
  { id: 'supra', group: 'sport', name: "تویوتا سوپرا", color: "#7d1420", plate: [0.35, 0.46], credit: by("Martin Trafas", "Toyota Supra MK IV (1994)", "none-eb9bb1eb41db431cb078088ae1ce45f8") },
  { id: 'mustang', group: 'sport', name: "فورد موستانگ GT500", color: "#12244a", plate: [0.36, 0.6], credit: by("Jiaxing", "Ford Mustang Shelby GT500", "0eaa7a16796540f29461ddae05ecdeb3") },
  { id: 'challenger', group: 'sport', name: "دوج چلنجر", color: "#0b0c0e", plate: [0.36, 0.5], credit: by("SDC PERFORMANCE™️", "( FREE ) Dodge Challenger SRT", "38a1fd572beb433fa2d26d8c1070c8fa") },
  { id: 'aventador', group: 'sport', name: "لامبورگینی اونتادور", color: "#e0a400", plate: [0, 0.42], credit: by("BlackCube", "Lamborghini Aventador", "none-2263b49846d840618046538012720c59") },
];
// ماشین‌های کار؛ seat: جای راننده (x, y, z). اتوبوس مدل خودمان است (bus.js)
export const WORKS = [
  { id: 'bus', group: 'work', name: 'اتوبوس شهری', color: '#1d6b57', plate: [.55, .72], seat: [.62, .54, 4.0], base: 5.9, credit: { author: 'نگین‌شهر', title: 'City bus' } },
  { id: 'titan', group: 'work', name: 'وانت باری', color: '#e9e9e4', plate: [.45, .62], seat: [.38, .42, 1.18], credit: by('kekis69', 'Mazda Titan 92 Lowpoly', 'mazda-titan-92-lowpoly-d1496fb911e749f89f07ec1e9e7e2445') },
  { id: 'sprinter', group: 'work', name: 'ون', color: '#e9e9e4', plate: [.45, .6], seat: [.45, .42, .98], credit: by('Savelliy 07', 'Mercedes-Benz Sprinter', 'mercedes-benz-sprinter-152f62800be34652af0545487129ca2e') },
];
export const GROUPS = [['city', 'خیابونی'], ['germ', 'بی‌ام‌و و بنز'], ['suv', 'شاسی‌بلند'], ['sport', 'اسپرت']];
export const PAINTS = [['سفید', '#e9e9e4'], ['نقره‌ای', '#aeb2b5'], ['نوک‌مدادی', '#33373b'], ['مشکی', '#0b0c0e'], ['آلبالویی', '#7d1420'], ['سرمه‌ای', '#12244a'], ['سبز یشمی', '#143a2c'], ['زرد تاکسی', '#e0a400']];
