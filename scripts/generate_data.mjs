import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

// Deterministic PRNG so sample datasets are reproducible
function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const rng = createRng(20261208);

const CROP_MANDIS = [
  // Tomato
  { crop: 'Tomato', state: 'Andhra Pradesh', district: 'Kurnool', mandi: 'Kurnool', base: 2050, trend: 6.8, amp: 140, dist: 18, transport: 95, rainBias: 0.6 },
  { crop: 'Tomato', state: 'Andhra Pradesh', district: 'Annamayya', mandi: 'Madanapalle', base: 2180, trend: 5.2, amp: 165, dist: 64, transport: 190, rainBias: 0.7 },
  { crop: 'Tomato', state: 'Karnataka', district: 'Kolar', mandi: 'Kolar', base: 1960, trend: 4.1, amp: 130, dist: 92, transport: 245, rainBias: 0.5 },
  { crop: 'Tomato', state: 'Maharashtra', district: 'Nashik', mandi: 'Nashik', base: 1890, trend: 3.5, amp: 120, dist: 145, transport: 340, rainBias: 0.4 },

  // Onion
  { crop: 'Onion', state: 'Maharashtra', district: 'Nashik', mandi: 'Lasalgaon', base: 2450, trend: 8.5, amp: 160, dist: 24, transport: 110, rainBias: 0.5 },
  { crop: 'Onion', state: 'Maharashtra', district: 'Pune', mandi: 'Pune', base: 2560, trend: 6.4, amp: 145, dist: 72, transport: 210, rainBias: 0.4 },
  { crop: 'Onion', state: 'Karnataka', district: 'Dharwad', mandi: 'Hubballi', base: 2320, trend: 4.9, amp: 130, dist: 115, transport: 280, rainBias: 0.4 },
  { crop: 'Onion', state: 'Andhra Pradesh', district: 'Kurnool', mandi: 'Kurnool', base: 2210, trend: 5.5, amp: 125, dist: 38, transport: 140, rainBias: 0.3 },

  // Potato
  { crop: 'Potato', state: 'Uttar Pradesh', district: 'Agra', mandi: 'Agra', base: 1680, trend: -3.6, amp: 85, dist: 16, transport: 85, rainBias: 0.2 },
  { crop: 'Potato', state: 'Uttar Pradesh', district: 'Kanpur Nagar', mandi: 'Kanpur', base: 1750, trend: -2.8, amp: 90, dist: 58, transport: 175, rainBias: 0.2 },
  { crop: 'Potato', state: 'West Bengal', district: 'Hooghly', mandi: 'Hooghly', base: 1840, trend: -1.5, amp: 95, dist: 95, transport: 250, rainBias: 0.3 },
  { crop: 'Potato', state: 'Punjab', district: 'Jalandhar', mandi: 'Jalandhar', base: 1590, trend: -4.2, amp: 80, dist: 130, transport: 315, rainBias: 0.2 },

  // Brinjal
  { crop: 'Brinjal', state: 'Andhra Pradesh', district: 'Kurnool', mandi: 'Kurnool', base: 1920, trend: 4.1, amp: 135, dist: 18, transport: 95, rainBias: 0.5 },
  { crop: 'Brinjal', state: 'Tamil Nadu', district: 'Madurai', mandi: 'Madurai', base: 2040, trend: 3.6, amp: 140, dist: 62, transport: 185, rainBias: 0.4 },
  { crop: 'Brinjal', state: 'Karnataka', district: 'Kolar', mandi: 'Kolar', base: 1860, trend: 2.9, amp: 120, dist: 90, transport: 240, rainBias: 0.4 },

  // Banana (Fruit)
  { crop: 'Banana', state: 'Tamil Nadu', district: 'Tiruchirappalli', mandi: 'Trichy', base: 2240, trend: 3.4, amp: 110, dist: 22, transport: 110, rainBias: 0.3 },
  { crop: 'Banana', state: 'Maharashtra', district: 'Jalgaon', mandi: 'Jalgaon', base: 2150, trend: 2.8, amp: 105, dist: 68, transport: 195, rainBias: 0.3 },
  { crop: 'Banana', state: 'Andhra Pradesh', district: 'YSR Kadapa', mandi: 'Kadapa', base: 2310, trend: 4.0, amp: 115, dist: 48, transport: 160, rainBias: 0.4 },

  // Mango (Fruit)
  { crop: 'Mango', state: 'Andhra Pradesh', district: 'Chittoor', mandi: 'Chittoor', base: 4650, trend: 7.2, amp: 240, dist: 24, transport: 130, rainBias: 0.4 },
  { crop: 'Mango', state: 'Maharashtra', district: 'Ratnagiri', mandi: 'Ratnagiri', base: 5200, trend: 8.1, amp: 260, dist: 85, transport: 265, rainBias: 0.3 },
  { crop: 'Mango', state: 'Uttar Pradesh', district: 'Lucknow', mandi: 'Malihabad', base: 4380, trend: 5.5, amp: 210, dist: 54, transport: 185, rainBias: 0.3 },

  // Rice
  { crop: 'Rice', state: 'Andhra Pradesh', district: 'Guntur', mandi: 'Guntur', base: 2620, trend: 3.1, amp: 70, dist: 22, transport: 105, rainBias: 0.4 },
  { crop: 'Rice', state: 'Andhra Pradesh', district: 'SPSR Nellore', mandi: 'Nellore', base: 2710, trend: 2.8, amp: 65, dist: 68, transport: 195, rainBias: 0.3 },
  { crop: 'Rice', state: 'Telangana', district: 'Nizamabad', mandi: 'Nizamabad', base: 2540, trend: 2.2, amp: 60, dist: 84, transport: 230, rainBias: 0.3 },
  { crop: 'Rice', state: 'Punjab', district: 'Ludhiana', mandi: 'Ludhiana', base: 2490, trend: 1.9, amp: 55, dist: 140, transport: 330, rainBias: 0.2 },

  // Wheat
  { crop: 'Wheat', state: 'Madhya Pradesh', district: 'Indore', mandi: 'Indore', base: 2580, trend: 2.4, amp: 55, dist: 20, transport: 95, rainBias: 0.2 },
  { crop: 'Wheat', state: 'Madhya Pradesh', district: 'Bhopal', mandi: 'Bhopal', base: 2530, trend: 2.0, amp: 50, dist: 65, transport: 190, rainBias: 0.2 },
  { crop: 'Wheat', state: 'Punjab', district: 'Ludhiana', mandi: 'Khanna', base: 2640, trend: 1.6, amp: 48, dist: 112, transport: 280, rainBias: 0.1 },
  { crop: 'Wheat', state: 'Uttar Pradesh', district: 'Meerut', mandi: 'Meerut', base: 2490, trend: 1.8, amp: 52, dist: 88, transport: 235, rainBias: 0.2 },

  // Cotton
  { crop: 'Cotton', state: 'Telangana', district: 'Adilabad', mandi: 'Adilabad', base: 7050, trend: 5.8, amp: 145, dist: 26, transport: 120, rainBias: 0.3 },
  { crop: 'Cotton', state: 'Telangana', district: 'Warangal', mandi: 'Warangal', base: 7180, trend: 6.2, amp: 155, dist: 62, transport: 190, rainBias: 0.3 },
  { crop: 'Cotton', state: 'Gujarat', district: 'Rajkot', mandi: 'Rajkot', base: 7290, trend: 4.5, amp: 140, dist: 125, transport: 310, rainBias: 0.2 },
  { crop: 'Cotton', state: 'Maharashtra', district: 'Akola', mandi: 'Akola', base: 6980, trend: 5.0, amp: 135, dist: 94, transport: 250, rainBias: 0.3 },

  // Groundnut
  { crop: 'Groundnut', state: 'Gujarat', district: 'Rajkot', mandi: 'Gondal', base: 6150, trend: 4.4, amp: 120, dist: 28, transport: 125, rainBias: 0.3 },
  { crop: 'Groundnut', state: 'Gujarat', district: 'Junagadh', mandi: 'Junagadh', base: 6240, trend: 3.9, amp: 115, dist: 54, transport: 175, rainBias: 0.3 },
  { crop: 'Groundnut', state: 'Andhra Pradesh', district: 'Anantapur', mandi: 'Anantapur', base: 5980, trend: 4.8, amp: 125, dist: 76, transport: 220, rainBias: 0.4 },
  { crop: 'Groundnut', state: 'Tamil Nadu', district: 'Villupuram', mandi: 'Villupuram', base: 5890, trend: 2.9, amp: 110, dist: 110, transport: 285, rainBias: 0.3 },

  // Chilli
  { crop: 'Chilli', state: 'Andhra Pradesh', district: 'Guntur', mandi: 'Guntur', base: 14800, trend: 14.5, amp: 320, dist: 19, transport: 115, rainBias: 0.5 },
  { crop: 'Chilli', state: 'Telangana', district: 'Khammam', mandi: 'Khammam', base: 14350, trend: 12.2, amp: 295, dist: 56, transport: 185, rainBias: 0.5 },
  { crop: 'Chilli', state: 'Telangana', district: 'Warangal', mandi: 'Warangal', base: 14100, trend: 11.4, amp: 280, dist: 88, transport: 245, rainBias: 0.4 },
  { crop: 'Chilli', state: 'Karnataka', district: 'Haveri', mandi: 'Byadgi', base: 15600, trend: 16.0, amp: 350, dist: 132, transport: 340, rainBias: 0.5 },

  // Maize
  { crop: 'Maize', state: 'Karnataka', district: 'Davangere', mandi: 'Davangere', base: 2180, trend: -2.9, amp: 65, dist: 21, transport: 95, rainBias: 0.2 },
  { crop: 'Maize', state: 'Telangana', district: 'Karimnagar', mandi: 'Karimnagar', base: 2120, trend: -2.1, amp: 60, dist: 52, transport: 165, rainBias: 0.2 },
  { crop: 'Maize', state: 'Bihar', district: 'Purnia', mandi: 'Gulabbagh', base: 2240, trend: -1.4, amp: 70, dist: 104, transport: 265, rainBias: 0.3 },

  // Turmeric
  { crop: 'Turmeric', state: 'Telangana', district: 'Nizamabad', mandi: 'Nizamabad', base: 12900, trend: 11.5, amp: 240, dist: 22, transport: 120, rainBias: 0.4 },
  { crop: 'Turmeric', state: 'Tamil Nadu', district: 'Erode', mandi: 'Erode', base: 13450, trend: 13.8, amp: 260, dist: 74, transport: 230, rainBias: 0.4 },
  { crop: 'Turmeric', state: 'Maharashtra', district: 'Sangli', mandi: 'Sangli', base: 13200, trend: 10.6, amp: 250, dist: 118, transport: 305, rainBias: 0.3 },
];

// 90 days ending 2026-12-07
const END_DATE = new Date('2026-12-07T00:00:00Z');
const TOTAL_DAYS = 90;

const priceRows = [
  'date,state,district,mandi,crop,min_price,max_price,modal_price,arrivals_tonnes,rainfall_mm,data_source',
];

const transportRows = [
  'crop,state,district,mandi,distance_km,transport_cost_per_quintal',
];

for (const cfg of CROP_MANDIS) {
  transportRows.push(
    `${cfg.crop},${cfg.state},${cfg.district},${cfg.mandi},${cfg.dist},${cfg.transport}`
  );

  for (let i = 0; i < TOTAL_DAYS; i++) {
    const d = new Date(END_DATE.getTime() - (TOTAL_DAYS - 1 - i) * 86400000);
    const iso = d.toISOString().slice(0, 10);

    // Keep first and last 3 days intact; randomly skip ~4% middle days to test missing-day handling
    if (i > 2 && i < TOTAL_DAYS - 3 && rng() < 0.04) {
      continue;
    }

    const dayOfWeek = d.getUTCDay();
    const weeklyWave = Math.sin((2 * Math.PI * dayOfWeek) / 7) * (cfg.amp * 0.35);
    const mediumWave = Math.sin((2 * Math.PI * i) / 28) * (cfg.amp * 0.45);
    const rainfall = rng() < 0.28 ? Number((4 + rng() * 34 * cfg.rainBias).toFixed(1)) : Number((rng() * 1.8).toFixed(1));
    const arrivalsBase = cfg.crop === 'Chilli' || cfg.crop === 'Turmeric' ? 140 : 420;
    const arrivals = Math.max(
      35,
      Math.round(arrivalsBase - rainfall * 2.1 + (cfg.trend < 0 ? i * 1.4 : -i * 0.6) + (rng() - 0.5) * 90)
    );

    const rainEffect = rainfall > 14 ? cfg.base * 0.018 : 0;
    const arrivalEffect = ((arrivalsBase - arrivals) / arrivalsBase) * cfg.base * 0.03;
    const noise = (rng() - 0.5) * (cfg.amp * 0.32);

    let modal = Math.round(cfg.base + cfg.trend * i + weeklyWave + mediumWave + rainEffect + arrivalEffect + noise);

    // Inject ~1.4% realistic outlier spikes in middle history for outlier detection validation
    if (i > 10 && i < TOTAL_DAYS - 10 && rng() < 0.014) {
      modal = Math.round(modal * (rng() > 0.5 ? 1.38 : 0.64));
    }

    modal = Math.max(400, modal);
    const spread = Math.max(80, Math.round(modal * (0.045 + rng() * 0.03)));
    const minPrice = Math.max(300, modal - spread);
    const maxPrice = modal + spread;

    priceRows.push(
      `${iso},${cfg.state},${cfg.district},${cfg.mandi},${cfg.crop},${minPrice},${maxPrice},${modal},${arrivals},${rainfall},Sample Dataset (Agmarknet Pattern)`
    );
  }
}

fs.writeFileSync(path.join(DATA_DIR, 'sample_prices.csv'), priceRows.join('\n') + '\n', 'utf8');
fs.writeFileSync(path.join(DATA_DIR, 'transport_costs.csv'), transportRows.join('\n') + '\n', 'utf8');

console.log(`Generated ${priceRows.length - 1} price rows and ${transportRows.length - 1} transport rows.`);
