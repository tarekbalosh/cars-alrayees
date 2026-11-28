import type { CarImageAngle, FuelType, Transmission } from '@/core/domain';

export type CarBodyStyle =
  | 'sedan'
  | 'hatchback'
  | 'suv'
  | 'mpv'
  | 'pickup'
  | 'roadster';

export interface SeedCategoryRecord {
  slug: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  icon: string;
}

export interface SeedCarImageRecord {
  /** Local per-car WebP path under `/images/cars/<slug>/...` */
  url: string;
  altAr: string;
  altEn: string;
  angle: CarImageAngle;
  sortOrder: number;
  isPrimary: boolean;
  isIllustrative: boolean;
}

export interface SeedCarRecord {
  brand: string;
  model: string;
  year: number;
  slug: string;
  categorySlug: string;
  bodyStyle: CarBodyStyle;
  /** Distinct automotive paint color for the illustrative studio render */
  paintHex: string;
  /** Optional lower cladding / contrast accent tone */
  trimHex?: string;
  /** Marks Malaysia demo catalog additions behind SEED_DEMO_CARS=true */
  isDemo: boolean;
  descriptionAr: string;
  descriptionEn: string;
  transmission: Transmission;
  fuelType: FuelType;
  seats: number;
  doors: number;
  engine: string;
  luggageCapacity: number;
  features: string[];
  isFeatured: boolean;
  isAvailable: boolean;
  pricing: {
    dailyRate: number;
    weeklyRate: number;
    monthlyRate: number;
    securityDeposit: number;
  };
  images: SeedCarImageRecord[];
}

export function createIllustrativeCarImages(
  slug: string,
  brand: string,
  model: string,
  year: number
): SeedCarImageRecord[] {
  const titleEn = `${brand} ${model} ${year}`;
  const titleAr = `${brand} ${model} ${year}`;

  return [
    {
      url: `/images/cars/${slug}/01-front.webp`,
      altEn: `Illustration of ${titleEn} - Front View`,
      altAr: `رسم توضيحي لسيارة ${titleAr} - منظر أمامي`,
      angle: 'FRONT',
      sortOrder: 0,
      isPrimary: true,
      isIllustrative: true,
    },
    {
      url: `/images/cars/${slug}/02-side.webp`,
      altEn: `Illustration of ${titleEn} - Side Profile`,
      altAr: `رسم توضيحي لسيارة ${titleAr} - منظر جانبي`,
      angle: 'SIDE',
      sortOrder: 1,
      isPrimary: false,
      isIllustrative: true,
    },
    {
      url: `/images/cars/${slug}/03-rear.webp`,
      altEn: `Illustration of ${titleEn} - Rear View`,
      altAr: `رسم توضيحي لسيارة ${titleAr} - منظر خلفي`,
      angle: 'REAR',
      sortOrder: 2,
      isPrimary: false,
      isIllustrative: true,
    },
  ];
}

export const SEED_CATEGORIES: readonly SeedCategoryRecord[] = [
  {
    slug: 'economy',
    nameAr: 'اقتصادية',
    nameEn: 'Economy',
    descriptionAr: 'سيارات اقتصادية موفرة للوقود ومناسبة للميزانية',
    descriptionEn: 'Fuel-efficient and budget-friendly vehicles',
    icon: 'Fuel',
  },
  {
    slug: 'sedan',
    nameAr: 'سيدان',
    nameEn: 'Sedan',
    descriptionAr: 'سيارات سيدان مريحة وعملية للاستخدام اليومي',
    descriptionEn: 'Comfortable and practical sedans for daily use',
    icon: 'Car',
  },
  {
    slug: 'suv',
    nameAr: 'دفع رباعي',
    nameEn: 'SUV',
    descriptionAr: 'سيارات دفع رباعي واسعة ومناسبة للعائلات والمغامرات',
    descriptionEn: 'Spacious SUVs perfect for families and adventures',
    icon: 'Mountain',
  },
  {
    slug: 'mpv',
    nameAr: 'عائلية (MPV)',
    nameEn: 'MPV / Family',
    descriptionAr: 'سيارات عائلية واسعة بسبعة مقاعد للرحلات الجماعية والمطارات',
    descriptionEn: 'Spacious 7-seater MPVs ideal for families, groups, and airport transfers',
    icon: 'Users',
  },
  {
    slug: 'pickup',
    nameAr: 'بيك أب',
    nameEn: 'Pickup',
    descriptionAr: 'شاحنات بيك أب متينة للرحلات البرية والأعمال والمهام الثقيلة',
    descriptionEn: 'Durable 4x4 pickup trucks for outstation trips and utility needs',
    icon: 'Truck',
  },
  {
    slug: 'luxury',
    nameAr: 'فاخرة',
    nameEn: 'Luxury',
    descriptionAr: 'سيارات فاخرة للتجربة المتميزة',
    descriptionEn: 'Premium luxury vehicles for an exceptional experience',
    icon: 'Crown',
  },
  {
    slug: 'sports',
    nameAr: 'رياضية',
    nameEn: 'Sports',
    descriptionAr: 'سيارات رياضية عالية الأداء',
    descriptionEn: 'High-performance sports cars',
    icon: 'Zap',
  },
];

/**
 * Existing 10 base cars — categories and pricing preserved verbatim.
 * Illustrative studio renders are linked strictly to each car's own `/images/cars/<slug>/` directory.
 */
export const SEED_BASE_CARS: readonly SeedCarRecord[] = [
  {
    brand: 'Toyota',
    model: 'Vios',
    year: 2024,
    slug: 'toyota-vios-2024',
    categorySlug: 'economy',
    bodyStyle: 'sedan',
    paintHex: '#c9d1d9', // Metallic Silver
    isDemo: false,
    descriptionAr:
      'تويوتا فيوس 2024 - سيارة اقتصادية موثوقة ومثالية للتنقل اليومي في المدينة. تتميز بكفاءة عالية في استهلاك الوقود وصيانة منخفضة التكلفة.',
    descriptionEn:
      'Toyota Vios 2024 - A reliable economy car ideal for daily city commuting. Features excellent fuel efficiency and low maintenance costs.',
    transmission: 'AUTOMATIC',
    fuelType: 'PETROL',
    seats: 5,
    doors: 4,
    engine: '1.5L 4-Cylinder',
    luggageCapacity: 2,
    features: ['Bluetooth', 'Backup Camera', 'USB Charging', 'ABS', 'Airbags', 'Air Conditioning'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 120, weeklyRate: 750, monthlyRate: 2800, securityDeposit: 500 },
    images: createIllustrativeCarImages('toyota-vios-2024', 'Toyota', 'Vios', 2024),
  },
  {
    brand: 'Honda',
    model: 'City',
    year: 2024,
    slug: 'honda-city-2024',
    categorySlug: 'sedan',
    bodyStyle: 'sedan',
    paintHex: '#a91d2d', // Ignite Red Metallic
    isDemo: false,
    descriptionAr:
      'هوندا سيتي 2024 - سيدان أنيقة وعملية بتصميم حديث ومحرك فعال. خيار مثالي لمن يبحث عن التوازن بين الراحة والاقتصاد.',
    descriptionEn:
      'Honda City 2024 - An elegant and practical sedan with modern design and efficient engine. Perfect for those seeking a balance between comfort and economy.',
    transmission: 'AUTOMATIC',
    fuelType: 'PETROL',
    seats: 5,
    doors: 4,
    engine: '1.5L i-VTEC',
    luggageCapacity: 3,
    features: ['Honda SENSING', 'Apple CarPlay', 'Android Auto', 'Lane Keep Assist', 'LED Headlights', 'Cruise Control'],
    isFeatured: true,
    isAvailable: true,
    pricing: { dailyRate: 150, weeklyRate: 900, monthlyRate: 3200, securityDeposit: 600 },
    images: createIllustrativeCarImages('honda-city-2024', 'Honda', 'City', 2024),
  },
  {
    brand: 'Toyota',
    model: 'Camry',
    year: 2024,
    slug: 'toyota-camry-2024',
    categorySlug: 'sedan',
    bodyStyle: 'sedan',
    paintHex: '#1d3557', // Attitude Deep Navy
    isDemo: false,
    descriptionAr:
      'تويوتا كامري 2024 - سيدان متوسطة الحجم بأداء متميز وراحة فائقة. تصميم أنيق مع تقنيات أمان متقدمة ومحرك هايبرد اختياري.',
    descriptionEn:
      'Toyota Camry 2024 - A mid-size sedan with outstanding performance and superior comfort. Elegant design with advanced safety features and optional hybrid engine.',
    transmission: 'AUTOMATIC',
    fuelType: 'HYBRID',
    seats: 5,
    doors: 4,
    engine: '2.5L Hybrid',
    luggageCapacity: 3,
    features: ['Toyota Safety Sense', 'Wireless Charging', 'JBL Audio', 'Sunroof', 'Leather Seats', 'Navigation', 'Blind Spot Monitor'],
    isFeatured: true,
    isAvailable: true,
    pricing: { dailyRate: 220, weeklyRate: 1400, monthlyRate: 5000, securityDeposit: 1000 },
    images: createIllustrativeCarImages('toyota-camry-2024', 'Toyota', 'Camry', 2024),
  },
  {
    brand: 'Proton',
    model: 'X50',
    year: 2024,
    slug: 'proton-x50-2024',
    categorySlug: 'suv',
    bodyStyle: 'suv',
    paintHex: '#c84b31', // Passion Orange-Red
    isDemo: false,
    descriptionAr:
      'بروتون X50 2024 - كروس أوفر عصرية بتقنيات متقدمة من جيلي. توفر تجربة قيادة ممتعة مع مميزات ذكية وتصميم جذاب.',
    descriptionEn:
      'Proton X50 2024 - A modern crossover with advanced Geely technology. Offers an enjoyable driving experience with smart features and attractive design.',
    transmission: 'AUTOMATIC',
    fuelType: 'PETROL',
    seats: 5,
    doors: 4,
    engine: '1.5L Turbo',
    luggageCapacity: 3,
    features: ['GKUI Smart System', 'Level 2 ADAS', 'Panoramic Sunroof', '360° Camera', 'Power Tailgate', 'LED Matrix Headlights'],
    isFeatured: true,
    isAvailable: true,
    pricing: { dailyRate: 180, weeklyRate: 1100, monthlyRate: 4000, securityDeposit: 800 },
    images: createIllustrativeCarImages('proton-x50-2024', 'Proton', 'X50', 2024),
  },
  {
    brand: 'Toyota',
    model: 'Fortuner',
    year: 2024,
    slug: 'toyota-fortuner-2024',
    categorySlug: 'suv',
    bodyStyle: 'suv',
    paintHex: '#4f5d6b', // Phantom Bronze-Grey
    isDemo: false,
    descriptionAr:
      'تويوتا فورتشنر 2024 - سيارة SUV قوية ومتعددة الاستخدامات مع دفع رباعي. مثالية للعائلات الكبيرة والرحلات الطويلة.',
    descriptionEn:
      'Toyota Fortuner 2024 - A powerful and versatile SUV with 4WD capability. Perfect for large families and long trips.',
    transmission: 'AUTOMATIC',
    fuelType: 'DIESEL',
    seats: 7,
    doors: 4,
    engine: '2.8L Turbo Diesel',
    luggageCapacity: 5,
    features: ['4WD', 'Hill Descent Control', '3rd Row Seats', 'Traction Control', 'Rear AC', 'Power Seats', 'Terrain Management'],
    isFeatured: true,
    isAvailable: true,
    pricing: { dailyRate: 300, weeklyRate: 1900, monthlyRate: 7000, securityDeposit: 1500 },
    images: createIllustrativeCarImages('toyota-fortuner-2024', 'Toyota', 'Fortuner', 2024),
  },
  {
    brand: 'Mercedes-Benz',
    model: 'C-Class',
    year: 2024,
    slug: 'mercedes-c-class-2024',
    categorySlug: 'luxury',
    bodyStyle: 'sedan',
    paintHex: '#1f2937', // Obsidian Charcoal
    isDemo: false,
    descriptionAr:
      'مرسيدس بنز الفئة C 2024 - سيدان فاخرة بتصميم ألماني راقٍ ومحرك قوي. تجربة قيادة استثنائية مع أحدث التقنيات.',
    descriptionEn:
      'Mercedes-Benz C-Class 2024 - A luxury sedan with refined German design and powerful engine. An exceptional driving experience with the latest technology.',
    transmission: 'AUTOMATIC',
    fuelType: 'PETROL',
    seats: 5,
    doors: 4,
    engine: '2.0L Turbo',
    luggageCapacity: 3,
    features: ['MBUX System', 'Burmester Audio', 'Ambient Lighting', 'Digital Cockpit', 'Heated Seats', 'Parking Assist', 'Head-Up Display'],
    isFeatured: true,
    isAvailable: true,
    pricing: { dailyRate: 450, weeklyRate: 2800, monthlyRate: 10000, securityDeposit: 3000 },
    images: createIllustrativeCarImages('mercedes-c-class-2024', 'Mercedes-Benz', 'C-Class', 2024),
  },
  {
    brand: 'BMW',
    model: '3 Series',
    year: 2024,
    slug: 'bmw-3-series-2024',
    categorySlug: 'luxury',
    bodyStyle: 'sedan',
    paintHex: '#1b4965', // Portimao Steel Blue
    isDemo: false,
    descriptionAr:
      'بي إم دبليو الفئة 3 2024 - سيدان رياضية فاخرة تجمع بين الأداء العالي والراحة. تصميم ديناميكي مع تقنيات القيادة المتقدمة.',
    descriptionEn:
      'BMW 3 Series 2024 - A sporty luxury sedan that combines high performance with comfort. Dynamic design with advanced driving technologies.',
    transmission: 'AUTOMATIC',
    fuelType: 'PETROL',
    seats: 5,
    doors: 4,
    engine: '2.0L TwinPower Turbo',
    luggageCapacity: 3,
    features: ['iDrive 8', 'Harman Kardon Audio', 'Sport Mode', 'Adaptive Suspension', 'Wireless CarPlay', 'Gesture Control', 'M Sport Package'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 480, weeklyRate: 3000, monthlyRate: 11000, securityDeposit: 3000 },
    images: createIllustrativeCarImages('bmw-3-series-2024', 'BMW', '3 Series', 2024),
  },
  {
    brand: 'Perodua',
    model: 'Myvi',
    year: 2024,
    slug: 'perodua-myvi-2024',
    categorySlug: 'economy',
    bodyStyle: 'hatchback',
    paintHex: '#2563eb', // Electric Blue
    isDemo: false,
    descriptionAr:
      'بيرودوا مايفي 2024 - السيارة الأكثر شعبية في ماليزيا. اقتصادية في استهلاك الوقود وسهلة القيادة ومثالية للمدينة.',
    descriptionEn:
      "Perodua Myvi 2024 - Malaysia's most popular car. Fuel-efficient, easy to drive, and perfect for city use.",
    transmission: 'AUTOMATIC',
    fuelType: 'PETROL',
    seats: 5,
    doors: 4,
    engine: '1.5L Dual VVT-i',
    luggageCapacity: 2,
    features: ['ASA 3.0 Safety', 'Smart Key', 'Push Start', 'Touchscreen Infotainment', 'Rear Camera', 'VSC'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 100, weeklyRate: 600, monthlyRate: 2200, securityDeposit: 400 },
    images: createIllustrativeCarImages('perodua-myvi-2024', 'Perodua', 'Myvi', 2024),
  },
  {
    brand: 'Mazda',
    model: 'MX-5',
    year: 2024,
    slug: 'mazda-mx5-2024',
    categorySlug: 'sports',
    bodyStyle: 'roadster',
    paintHex: '#b91c1c', // Soul Crystal Red
    isDemo: false,
    descriptionAr:
      'مازدا MX-5 2024 - سيارة رياضية مكشوفة أيقونية. متعة القيادة في أنقى صورها مع محرك قوي وتصميم أنيق.',
    descriptionEn:
      'Mazda MX-5 2024 - An iconic convertible sports car. Pure driving pleasure with a powerful engine and elegant design.',
    transmission: 'MANUAL',
    fuelType: 'PETROL',
    seats: 2,
    doors: 2,
    engine: '2.0L SKYACTIV-G',
    luggageCapacity: 1,
    features: ['Bose Audio', 'Convertible Top', 'Sport Suspension', 'Limited Slip Diff', 'Bilstein Dampers', 'Recaro Seats'],
    isFeatured: true,
    isAvailable: true,
    pricing: { dailyRate: 350, weeklyRate: 2200, monthlyRate: 8000, securityDeposit: 2000 },
    images: createIllustrativeCarImages('mazda-mx5-2024', 'Mazda', 'MX-5', 2024),
  },
  {
    brand: 'Honda',
    model: 'CR-V',
    year: 2024,
    slug: 'honda-crv-2024',
    categorySlug: 'suv',
    bodyStyle: 'suv',
    paintHex: '#334155', // Meteoroid Grey
    isDemo: false,
    descriptionAr:
      'هوندا CR-V 2024 - سيارة SUV عائلية واسعة بمحرك هايبرد. تجمع بين الكفاءة والراحة مع مساحة داخلية كبيرة.',
    descriptionEn:
      'Honda CR-V 2024 - A spacious family SUV with hybrid engine. Combines efficiency and comfort with generous interior space.',
    transmission: 'AUTOMATIC',
    fuelType: 'HYBRID',
    seats: 5,
    doors: 4,
    engine: '2.0L e:HEV Hybrid',
    luggageCapacity: 4,
    features: ['Honda SENSING', 'Wireless Apple CarPlay', 'Hands-Free Tailgate', 'Panoramic Sunroof', 'Heated Seats', 'Adaptive Cruise Control'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 250, weeklyRate: 1600, monthlyRate: 5800, securityDeposit: 1200 },
    images: createIllustrativeCarImages('honda-crv-2024', 'Honda', 'CR-V', 2024),
  },
];

/**
 * 22 popular Malaysian rental catalog DEMO cars (isDemo: true).
 * ONLY seeded when SEED_DEMO_CARS=true so they never enter production accidentally.
 * [REVIEW]: All pricing, seats, transmission, fuel, and spec figures below are indicative placeholders for review.
 */
export const SEED_DEMO_CARS: readonly SeedCarRecord[] = [
  // ─── Economy (5) ───────────────────────────────────────
  {
    brand: 'Perodua',
    model: 'Axia',
    year: 2024,
    slug: 'perodua-axia-2024',
    categorySlug: 'economy',
    bodyStyle: 'hatchback',
    paintHex: '#0f766e', // Coral Teal
    isDemo: true,
    descriptionAr:
      'بيرودوا أكسيا 2024 - هاتشباك اقتصادية مدمجة مثالية للتنقل داخل المدينة وتوفير الوقود [REVIEW].',
    descriptionEn:
      'Perodua Axia 2024 - Compact city hatchback with low fuel consumption and easy parking [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 5, // [REVIEW]
    doors: 4,
    engine: '1.0L EEV',
    luggageCapacity: 2,
    features: ['Air Conditioning', 'Bluetooth', 'ABS', 'USB Port', 'Reverse Sensors'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 90, weeklyRate: 540, monthlyRate: 1950, securityDeposit: 350 }, // [REVIEW]
    images: createIllustrativeCarImages('perodua-axia-2024', 'Perodua', 'Axia', 2024),
  },
  {
    brand: 'Perodua',
    model: 'Bezza',
    year: 2024,
    slug: 'perodua-bezza-2024',
    categorySlug: 'economy',
    bodyStyle: 'sedan',
    paintHex: '#64748b', // Granite Grey
    isDemo: true,
    descriptionAr:
      'بيرودوا بيزا 2024 - سيدان اقتصادية بصندوق أمتعة واسع ومناسبة للرحلات اليومية في ماليزيا [REVIEW].',
    descriptionEn:
      'Perodua Bezza 2024 - Practical budget sedan offering generous boot space and fuel economy [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 5, // [REVIEW]
    doors: 4,
    engine: '1.3L Dual VVT-i',
    luggageCapacity: 3,
    features: ['Eco Idle', 'Reverse Camera', 'Bluetooth', 'ABS', 'Keyless Entry'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 105, weeklyRate: 630, monthlyRate: 2300, securityDeposit: 400 }, // [REVIEW]
    images: createIllustrativeCarImages('perodua-bezza-2024', 'Perodua', 'Bezza', 2024),
  },
  {
    brand: 'Proton',
    model: 'Saga',
    year: 2024,
    slug: 'proton-saga-2024',
    categorySlug: 'economy',
    bodyStyle: 'sedan',
    paintHex: '#8c2d3b', // Ruby Red
    isDemo: true,
    descriptionAr:
      'بروتون ساغا 2024 - سيدان ماليزية عملية وموفرة مناسبة للتنقل اليومي والإيجار الاقتصادي [REVIEW].',
    descriptionEn:
      'Proton Saga 2024 - Dependable Malaysian compact sedan tailored for affordable daily hire [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 5, // [REVIEW]
    doors: 4,
    engine: '1.3L VVT',
    luggageCapacity: 3,
    features: ['Touchscreen Display', 'Reverse Camera', 'ESC', 'USB Charging', 'Air Conditioning'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 100, weeklyRate: 600, monthlyRate: 2200, securityDeposit: 400 }, // [REVIEW]
    images: createIllustrativeCarImages('proton-saga-2024', 'Proton', 'Saga', 2024),
  },
  {
    brand: 'Proton',
    model: 'Persona',
    year: 2024,
    slug: 'proton-persona-2024',
    categorySlug: 'economy',
    bodyStyle: 'sedan',
    paintHex: '#7c5a3a', // Space Bronze
    isDemo: true,
    descriptionAr:
      'بروتون بيرسونا 2024 - سيدان عائلية اقتصادية بمقصورة مريحة وصندوق أمتعة رحب [REVIEW].',
    descriptionEn:
      'Proton Persona 2024 - Comfortable B-segment sedan with spacious cabin and large luggage capacity [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 5, // [REVIEW]
    doors: 4,
    engine: '1.6L VVT',
    luggageCapacity: 3,
    features: ['Voice Command', 'Reverse Camera', 'Cruise Control', 'ABS', 'Airbags'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 125, weeklyRate: 750, monthlyRate: 2700, securityDeposit: 500 }, // [REVIEW]
    images: createIllustrativeCarImages('proton-persona-2024', 'Proton', 'Persona', 2024),
  },
  {
    brand: 'Nissan',
    model: 'Almera',
    year: 2024,
    slug: 'nissan-almera-2024',
    categorySlug: 'economy',
    bodyStyle: 'sedan',
    paintHex: '#d97706', // Monarch Amber
    isDemo: true,
    descriptionAr:
      'نيسان ألميرا 2024 - سيدان تيربو اقتصادية بمقصورة رحبة وتجهيزات أمان حديثة [REVIEW].',
    descriptionEn:
      'Nissan Almera 2024 - Turbocharged compact sedan with generous rear legroom and modern safety tech [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 5, // [REVIEW]
    doors: 4,
    engine: '1.0L Turbo',
    luggageCapacity: 3,
    features: ['Apple CarPlay', '360° Monitor', 'Forward Collision Warning', 'Push Start', 'LED Headlights'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 140, weeklyRate: 840, monthlyRate: 3000, securityDeposit: 550 }, // [REVIEW]
    images: createIllustrativeCarImages('nissan-almera-2024', 'Nissan', 'Almera', 2024),
  },

  // ─── SUV / Crossover (5) ───────────────────────────────
  {
    brand: 'Perodua',
    model: 'Ativa',
    year: 2024,
    slug: 'perodua-ativa-2024',
    categorySlug: 'suv',
    bodyStyle: 'suv',
    paintHex: '#e2e8f0', // Pearl White
    isDemo: true,
    descriptionAr:
      'بيرودوا أتيفا 2024 - كروس أوفر مدمجة بمحرك تيربو واقتصادية ومناسبة للمدينة والرحلات [REVIEW].',
    descriptionEn:
      'Perodua Ativa 2024 - Agile compact turbo SUV combining elevated visibility with city efficiency [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 5, // [REVIEW]
    doors: 4,
    engine: '1.0L Turbo',
    luggageCapacity: 3,
    features: ['ASA 3.0', 'Adaptive Cruise Control', 'LED Headlights', 'Reverse Camera', 'Touchscreen'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 155, weeklyRate: 930, monthlyRate: 3400, securityDeposit: 650 }, // [REVIEW]
    images: createIllustrativeCarImages('perodua-ativa-2024', 'Perodua', 'Ativa', 2024),
  },
  {
    brand: 'Proton',
    model: 'X70',
    year: 2024,
    slug: 'proton-x70-2024',
    categorySlug: 'suv',
    bodyStyle: 'suv',
    paintHex: '#2d3a4b', // Jet Slate Grey
    isDemo: true,
    descriptionAr:
      'بروتون X70 2024 - SUV متوسطة الحجم بمقصورة رحبة وتجهيزات فاخرة ومثالية للرحلات العائلية [REVIEW].',
    descriptionEn:
      'Proton X70 2024 - Mid-size family SUV offering refined comfort, panoramic roof, and driver assistance [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 5, // [REVIEW]
    doors: 4,
    engine: '1.5L TGDi Turbo',
    luggageCapacity: 4,
    features: ['360° Camera', 'Power Tailgate', 'Nappa Leather', 'ADAS', 'Dual-Zone Climate'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 230, weeklyRate: 1400, monthlyRate: 5100, securityDeposit: 1000 }, // [REVIEW]
    images: createIllustrativeCarImages('proton-x70-2024', 'Proton', 'X70', 2024),
  },
  {
    brand: 'Honda',
    model: 'HR-V',
    year: 2024,
    slug: 'honda-hrv-2024',
    categorySlug: 'suv',
    bodyStyle: 'suv',
    paintHex: '#94a3b8', // Meteoroid Silver
    isDemo: true,
    descriptionAr:
      'هوندا HR-V 2024 - كروس أوفر أنيقة وعملية بمقاعد مرنة وتقنيات Honda SENSING [REVIEW].',
    descriptionEn:
      'Honda HR-V 2024 - Stylish crossover featuring versatile Ultra Seats and Honda SENSING safety suite [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'HYBRID', // [REVIEW]
    seats: 5, // [REVIEW]
    doors: 4,
    engine: '1.5L e:HEV Hybrid',
    luggageCapacity: 3,
    features: ['Honda SENSING', 'Apple CarPlay', 'LaneWatch', 'Multi-Angle Camera', 'Rear AC Vents'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 210, weeklyRate: 1280, monthlyRate: 4600, securityDeposit: 900 }, // [REVIEW]
    images: createIllustrativeCarImages('honda-hrv-2024', 'Honda', 'HR-V', 2024),
  },
  {
    brand: 'Toyota',
    model: 'Corolla Cross',
    year: 2024,
    slug: 'toyota-corolla-cross-2024',
    categorySlug: 'suv',
    bodyStyle: 'suv',
    paintHex: '#1e3a5f', // Celestite Blue
    isDemo: true,
    descriptionAr:
      'تويوتا كورولا كروس 2024 - SUV هايبرد مريحة وموفرة للوقود ومناسبة للطرق السريعة والمدينة [REVIEW].',
    descriptionEn:
      'Toyota Corolla Cross 2024 - Smooth hybrid SUV balancing fuel savings, reliability, and cabin space [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'HYBRID', // [REVIEW]
    seats: 5, // [REVIEW]
    doors: 4,
    engine: '1.8L Hybrid',
    luggageCapacity: 4,
    features: ['Toyota Safety Sense', '360° Panoramic View', 'Kick-Sensor Tailgate', 'Apple CarPlay', 'Blind Spot Monitor'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 225, weeklyRate: 1380, monthlyRate: 4950, securityDeposit: 1000 }, // [REVIEW]
    images: createIllustrativeCarImages('toyota-corolla-cross-2024', 'Toyota', 'Corolla Cross', 2024),
  },
  {
    brand: 'Mazda',
    model: 'CX-5',
    year: 2024,
    slug: 'mazda-cx5-2024',
    categorySlug: 'suv',
    bodyStyle: 'suv',
    paintHex: '#475569', // Machine Grey
    isDemo: true,
    descriptionAr:
      'مازدا CX-5 2024 - SUV فاخرة اللمسة بأداء قيادة متزن وتصميم داخلي راقٍ [REVIEW].',
    descriptionEn:
      'Mazda CX-5 2024 - Refined mid-size SUV known for engaging handling and upscale interior craftsmanship [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 5, // [REVIEW]
    doors: 4,
    engine: '2.0L SKYACTIV-G',
    luggageCapacity: 4,
    features: ['Wireless CarPlay', 'Power Tailgate', 'Leather Seats', '360° View Monitor', 'LED Adaptive Headlights'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 240, weeklyRate: 1480, monthlyRate: 5400, securityDeposit: 1100 }, // [REVIEW]
    images: createIllustrativeCarImages('mazda-cx5-2024', 'Mazda', 'CX-5', 2024),
  },

  // ─── MPV / Family (7) ──────────────────────────────────
  {
    brand: 'Perodua',
    model: 'Alza',
    year: 2024,
    slug: 'perodua-alza-2024',
    categorySlug: 'mpv',
    bodyStyle: 'mpv',
    paintHex: '#7f1d1d', // Garnet Red
    isDemo: true,
    descriptionAr:
      'بيرودوا ألزّا 2024 - سيارة عائلية بـ 7 مقاعد عملية واقتصادية مثالية للعائلات في ماليزيا [REVIEW].',
    descriptionEn:
      'Perodua Alza 2024 - Practical 7-seater family MPV with flexible seating and low running costs [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 7, // [REVIEW]
    doors: 4,
    engine: '1.5L Dual VVT-i',
    luggageCapacity: 4,
    features: ['7 Seats', 'Rear AC', 'ASA Safety', '360° Camera', 'Apple CarPlay'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 175, weeklyRate: 1050, monthlyRate: 3800, securityDeposit: 700 }, // [REVIEW]
    images: createIllustrativeCarImages('perodua-alza-2024', 'Perodua', 'Alza', 2024),
  },
  {
    brand: 'Proton',
    model: 'Exora',
    year: 2024,
    slug: 'proton-exora-2024',
    categorySlug: 'mpv',
    bodyStyle: 'mpv',
    paintHex: '#3f4e60', // Indiana Grey
    isDemo: true,
    descriptionAr:
      'بروتون إكزورا 2024 - MPV عائلية واسعة بـ 7 مقاعد وتكييف شامل للرحلات الطويلة [REVIEW].',
    descriptionEn:
      'Proton Exora 2024 - Spacious 7-seat MPV designed for comfortable family road trips across Malaysia [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 7, // [REVIEW]
    doors: 4,
    engine: '1.6L Turbo',
    luggageCapacity: 4,
    features: ['7 Seats', 'Rear Blowers', 'Reverse Camera', 'Voice Command', 'ESC'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 185, weeklyRate: 1120, monthlyRate: 4000, securityDeposit: 750 }, // [REVIEW]
    images: createIllustrativeCarImages('proton-exora-2024', 'Proton', 'Exora', 2024),
  },
  {
    brand: 'Toyota',
    model: 'Veloz',
    year: 2024,
    slug: 'toyota-veloz-2024',
    categorySlug: 'mpv',
    bodyStyle: 'mpv',
    paintHex: '#cbd5e1', // Silver Metallic
    isDemo: true,
    descriptionAr:
      'تويوتا فيلوز 2024 - MPV عصرية بـ 7 مقاعد مع أنظمة أمان تويوتا ومساحة مريحة للأمتعة [REVIEW].',
    descriptionEn:
      'Toyota Veloz 2024 - Modern 7-seater MPV with Toyota Safety Sense and versatile cabin layouts [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 7, // [REVIEW]
    doors: 4,
    engine: '1.5L Dual VVT-i',
    luggageCapacity: 4,
    features: ['7 Seats', 'Toyota Safety Sense', 'Wireless Charger', '360° Camera', 'Apple CarPlay'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 195, weeklyRate: 1190, monthlyRate: 4300, securityDeposit: 800 }, // [REVIEW]
    images: createIllustrativeCarImages('toyota-veloz-2024', 'Toyota', 'Veloz', 2024),
  },
  {
    brand: 'Mitsubishi',
    model: 'Xpander',
    year: 2024,
    slug: 'mitsubishi-xpander-2024',
    categorySlug: 'mpv',
    bodyStyle: 'mpv',
    paintHex: '#6b7280', // Titanium Grey
    isDemo: true,
    descriptionAr:
      'ميتسوبيشي إكسباندر 2024 - سيارة عائلية بـ 7 مقاعد بارتفاع مريح عن الأرض وتصميم عصري [REVIEW].',
    descriptionEn:
      'Mitsubishi Xpander 2024 - High-clearance 7-seater MPV combining SUV styling with family versatility [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 7, // [REVIEW]
    doors: 4,
    engine: '1.5L MIVEC',
    luggageCapacity: 4,
    features: ['7 Seats', 'Rear AC', 'Apple CarPlay', '360° Monitor', 'Cruise Control'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 195, weeklyRate: 1190, monthlyRate: 4300, securityDeposit: 800 }, // [REVIEW]
    images: createIllustrativeCarImages('mitsubishi-xpander-2024', 'Mitsubishi', 'Xpander', 2024),
  },
  {
    brand: 'Toyota',
    model: 'Innova',
    year: 2024,
    slug: 'toyota-innova-2024',
    categorySlug: 'mpv',
    bodyStyle: 'mpv',
    paintHex: '#5c5346', // Avant Garde Bronze
    isDemo: true,
    descriptionAr:
      'تويوتا إنوفا 2024 - MPV واسعة وموثوقة للرحلات الطويلة والمجموعات مع راحة عالية [REVIEW].',
    descriptionEn:
      'Toyota Innova 2024 - Proven 7-seater touring MPV built for highway comfort and generous luggage room [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 7, // [REVIEW]
    doors: 4,
    engine: '2.0L VVT-i',
    luggageCapacity: 5,
    features: ['7 Seats', 'Captain Seats Option', 'Rear Climate Control', 'Reverse Camera', 'ABS'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 260, weeklyRate: 1620, monthlyRate: 5800, securityDeposit: 1200 }, // [REVIEW]
    images: createIllustrativeCarImages('toyota-innova-2024', 'Toyota', 'Innova', 2024),
  },
  {
    brand: 'Toyota',
    model: 'Alphard',
    year: 2024,
    slug: 'toyota-alphard-2024',
    categorySlug: 'mpv',
    bodyStyle: 'mpv',
    paintHex: '#e5e7eb', // Luxury Pearl White
    isDemo: true,
    descriptionAr:
      'تويوتا ألفارد 2024 - MPV فاخرة لكبار الشخصيات بمقاعد كابتن مريحة وأبواب منزلقة كهربائية [REVIEW].',
    descriptionEn:
      'Toyota Alphard 2024 - Executive VIP 7-seat MPV with Ottoman captain chairs and dual power sliding doors [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 7, // [REVIEW]
    doors: 4,
    engine: '2.4L Turbo',
    luggageCapacity: 5,
    features: ['VIP Captain Seats', 'Dual Power Sliding Doors', 'Ambient Lighting', 'Tri-Zone Climate', 'Sunroof'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 650, weeklyRate: 4100, monthlyRate: 14500, securityDeposit: 3500 }, // [REVIEW]
    images: createIllustrativeCarImages('toyota-alphard-2024', 'Toyota', 'Alphard', 2024),
  },
  {
    brand: 'Toyota',
    model: 'Vellfire',
    year: 2024,
    slug: 'toyota-vellfire-2024',
    categorySlug: 'mpv',
    bodyStyle: 'mpv',
    paintHex: '#111827', // Burning Black
    isDemo: true,
    descriptionAr:
      'تويوتا فيلفاير 2024 - MPV تنفيذية فاخرة بحضور مميز ومقصورة مجهزة لرحلات الأعمال والعائلات [REVIEW].',
    descriptionEn:
      'Toyota Vellfire 2024 - Flagship executive MPV delivering lounge-grade rear comfort for corporate and VIP travel [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 7, // [REVIEW]
    doors: 4,
    engine: '2.5L Dual VVT-i',
    luggageCapacity: 5,
    features: ['Executive Lounge Seats', 'Power Sliding Doors', 'JBL Audio', '360° Camera', 'Toyota Safety Sense'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 650, weeklyRate: 4100, monthlyRate: 14500, securityDeposit: 3500 }, // [REVIEW]
    images: createIllustrativeCarImages('toyota-vellfire-2024', 'Toyota', 'Vellfire', 2024),
  },

  // ─── Mid-Size Sedan (2) ────────────────────────────────
  {
    brand: 'Honda',
    model: 'Civic',
    year: 2024,
    slug: 'honda-civic-2024',
    categorySlug: 'sedan',
    bodyStyle: 'sedan',
    paintHex: '#dbeafe', // Sonic Pearl Mist
    isDemo: true,
    descriptionAr:
      'هوندا سيفيك 2024 - سيدان رياضية أنيقة بمحرك تيربو وتقنيات قيادة متقدمة [REVIEW].',
    descriptionEn:
      'Honda Civic 2024 - Dynamic turbocharged C-segment sedan with refined ride and Honda SENSING [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 5, // [REVIEW]
    doors: 4,
    engine: '1.5L VTEC Turbo',
    luggageCapacity: 3,
    features: ['Honda SENSING', 'Wireless Apple CarPlay', 'Remote Engine Start', 'LED Headlights', 'Digital Cluster'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 210, weeklyRate: 1300, monthlyRate: 4700, securityDeposit: 950 }, // [REVIEW]
    images: createIllustrativeCarImages('honda-civic-2024', 'Honda', 'Civic', 2024),
  },
  {
    brand: 'Mazda',
    model: '3',
    year: 2024,
    slug: 'mazda-3-2024',
    categorySlug: 'sedan',
    bodyStyle: 'sedan',
    paintHex: '#4b5563', // Polymetal Grey
    isDemo: true,
    descriptionAr:
      'مازدا 3 2024 - سيدان بتصميم انسيابي ومقصورة هادئة وتجربة قيادة دقيقة [REVIEW].',
    descriptionEn:
      'Mazda 3 2024 - Sculpted premium compact sedan offering quiet cabin refinement and responsive steering [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'PETROL', // [REVIEW]
    seats: 5, // [REVIEW]
    doors: 4,
    engine: '2.0L SKYACTIV-G',
    luggageCapacity: 3,
    features: ['Head-Up Display', 'Apple CarPlay', 'Blind Spot Monitor', 'LED Headlights', 'Leather Interior'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 215, weeklyRate: 1320, monthlyRate: 4800, securityDeposit: 950 }, // [REVIEW]
    images: createIllustrativeCarImages('mazda-3-2024', 'Mazda', '3', 2024),
  },

  // ─── Pickup (3) ────────────────────────────────────────
  {
    brand: 'Toyota',
    model: 'Hilux',
    year: 2024,
    slug: 'toyota-hilux-2024',
    categorySlug: 'pickup',
    bodyStyle: 'pickup',
    paintHex: '#991b1b', // Crimson Spark Red
    isDemo: true,
    descriptionAr:
      'تويوتا هايلكس 2024 - بيك أب دفع رباعي عالية الاعتمادية للرحلات والمهام الشاقة [REVIEW].',
    descriptionEn:
      'Toyota Hilux 2024 - Proven 4x4 double-cab pickup built for tough terrains and outstation utility [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'DIESEL', // [REVIEW]
    seats: 5, // [REVIEW]
    doors: 4,
    engine: '2.8L Turbo Diesel',
    luggageCapacity: 5,
    features: ['4x4 Drivetrain', 'Rear Differential Lock', '360° Camera', 'Apple CarPlay', 'Side Steps'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 270, weeklyRate: 1680, monthlyRate: 6100, securityDeposit: 1400 }, // [REVIEW]
    images: createIllustrativeCarImages('toyota-hilux-2024', 'Toyota', 'Hilux', 2024),
  },
  {
    brand: 'Isuzu',
    model: 'D-Max',
    year: 2024,
    slug: 'isuzu-d-max-2024',
    categorySlug: 'pickup',
    bodyStyle: 'pickup',
    paintHex: '#1d4ed8', // Valencia Sapphire Blue
    isDemo: true,
    descriptionAr:
      'إيسوزو دي-ماكس 2024 - بيك أب ديزل موفرة للوقود ومتينة للرحلات الطويلة والأعمال [REVIEW].',
    descriptionEn:
      'Isuzu D-Max 2024 - Fuel-efficient 4x4 diesel pickup combining rugged durability with modern cabin comfort [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'DIESEL', // [REVIEW]
    seats: 5, // [REVIEW]
    doors: 4,
    engine: '1.9L / 3.0L BluePower Diesel',
    luggageCapacity: 5,
    features: ['4x4 Terrain Command', 'ADAS Safety', 'Wireless CarPlay', 'Reverse Camera', 'Hill Descent Control'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 255, weeklyRate: 1580, monthlyRate: 5700, securityDeposit: 1300 }, // [REVIEW]
    images: createIllustrativeCarImages('isuzu-d-max-2024', 'Isuzu', 'D-Max', 2024),
  },
  {
    brand: 'Ford',
    model: 'Ranger',
    year: 2024,
    slug: 'ford-ranger-2024',
    categorySlug: 'pickup',
    bodyStyle: 'pickup',
    paintHex: '#ca8a04', // Luxe Amber Gold
    isDemo: true,
    descriptionAr:
      'فورد رينجر 2024 - بيك أب حديثة بشاشة كبيرة وأداء قوي للطرق المعبدة والوعرة [REVIEW].',
    descriptionEn:
      'Ford Ranger 2024 - Next-gen 4x4 pickup offering refined highway ride, large infotainment, and strong towing [REVIEW].',
    transmission: 'AUTOMATIC', // [REVIEW]
    fuelType: 'DIESEL', // [REVIEW]
    seats: 5, // [REVIEW]
    doors: 4,
    engine: '2.0L Bi-Turbo Diesel',
    luggageCapacity: 5,
    features: ['4x4 Selectable Drive Modes', '10-inch Touchscreen', '360° Camera', 'Apple CarPlay', 'Bed Liner'],
    isFeatured: false,
    isAvailable: true,
    pricing: { dailyRate: 285, weeklyRate: 1760, monthlyRate: 6400, securityDeposit: 1500 }, // [REVIEW]
    images: createIllustrativeCarImages('ford-ranger-2024', 'Ford', 'Ranger', 2024),
  },
];

export const SEED_ALL_CARS: readonly SeedCarRecord[] = [
  ...SEED_BASE_CARS,
  ...SEED_DEMO_CARS,
];

/** Default export kept for backward compatibility (base 10 cars only) */
export const SEED_CARS: readonly SeedCarRecord[] = SEED_BASE_CARS;
