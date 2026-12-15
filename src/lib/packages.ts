export type PackageFrequency = "daily" | "weekly";

export interface KittyPackage {
  id: string;
  name: string;
  frequency: PackageFrequency;
  badge?: string;
  rateKobo: number; // e.g., 35000 = ₦350.00
  durationUnits: number; // 365 days or 52 weeks
  totalTargetKobo: number; // rateKobo * durationUnits
  unitLabel: string; // "day" | "week"
  cycleLabel: string; // "2027 Annual (365 Days)" | "52 Weeks"
  items: string[];
  whatsappText: string;
}

export const GOODLUCK_CONTACT = {
  brandName: "Goodluck's Kitty",
  tagline: "Save Now, Shop Later",
  location: "Umuahia, Abia State, Nigeria",
  locationNote: "Location is not a barrier",
  phoneDisplay: "09075752917",
  phoneIntl: "2349075752917",
  whatsappBase: "https://wa.me/2349075752917",
  whatsappGroupUrl:
    "https://chat.whatsapp.com/CwSqH0twKTh8mNmHs0K8wS?s=cl&p=a&iam=2",
  email: "support@goodluckskitty.ng",
};

export const KITTY_PACKAGES: KittyPackage[] = [
  // DAILY PACKAGES - 2027 ANNUAL (365 DAYS)
  {
    id: "pkg-daily-small",
    name: "Small",
    frequency: "daily",
    badge: "STARTER",
    rateKobo: 35000, // ₦350/day
    durationUnits: 365,
    totalTargetKobo: 12775000, // ₦127,750.00
    unitLabel: "day",
    cycleLabel: "2027 Annual (365 Days)",
    items: [
      "½ bag Rice",
      "½ carton Spaghetti",
      "1 carton Indomie",
      "3L Veg Oil, 2L Palm Oil",
      "Milo, Milk, Seasoning, Salt",
    ],
    whatsappText: "I want Small Daily N350",
  },
  {
    id: "pkg-daily-standard",
    name: "Standard",
    frequency: "daily",
    badge: "MOST POPULAR",
    rateKobo: 55000, // ₦550/day
    durationUnits: 365,
    totalTargetKobo: 20075000, // ₦200,750.00
    unitLabel: "day",
    cycleLabel: "2027 Annual (365 Days)",
    items: [
      "1 bag Rice",
      "1 carton Spaghetti",
      "1 big carton Indomie",
      "5L Veg Oil, 5L Palm Oil",
      "Milo, Milk, Seasoning, Sugar",
    ],
    whatsappText: "I want Standard Daily N550",
  },
  {
    id: "pkg-daily-premium",
    name: "Premium",
    frequency: "daily",
    badge: "BEST VALUE",
    rateKobo: 75000, // ₦750/day
    durationUnits: 365,
    totalTargetKobo: 27375000, // ₦273,750.00
    unitLabel: "day",
    cycleLabel: "2027 Annual (365 Days)",
    items: [
      "1 bag Rice",
      "1 carton Spaghetti, 1 carton Tomatoes",
      "1 carton Indomie",
      "4L Groundnut Oil, 2L Palm Oil",
      "Live Fowl, Maggi, Salt, Milo, Milk",
    ],
    whatsappText: "I want Premium Daily N750",
  },
  {
    id: "pkg-daily-vip",
    name: "VIP",
    frequency: "daily",
    badge: "VIP",
    rateKobo: 125000, // ₦1,250/day
    durationUnits: 365,
    totalTargetKobo: 45625000, // ₦456,250.00
    unitLabel: "day",
    cycleLabel: "2027 Annual (365 Days)",
    items: [
      "1 full bag Rice",
      "5L Groundnut Oil, 3L Palm Oil",
      "1 carton Tomatoes, Spaghetti, Indomie",
      "Live Fowl, Eggs, Bama, Milk & Milo",
      "Onions 10kg, Detergent, Maggi, Salt",
    ],
    whatsappText: "I want VIP Daily N1250",
  },

  // WEEKLY PACKAGES - 52 WEEKS
  {
    id: "pkg-weekly-friendly",
    name: "Friendly Pack",
    frequency: "weekly",
    rateKobo: 220000, // ₦2,200/week
    durationUnits: 52,
    totalTargetKobo: 11440000, // ₦114,400.00
    unitLabel: "week",
    cycleLabel: "52 Weeks",
    items: [
      "½ bag Rice, Indomie, Spaghetti",
      "Tomatoes, Crayfish, Oils",
      "Milk, Milo, Sugar, Spices",
    ],
    whatsappText: "I want Friendly Weekly N2200",
  },
  {
    id: "pkg-weekly-foodstuff",
    name: "Foodstuff Package",
    frequency: "weekly",
    badge: "POPULAR",
    rateKobo: 350000, // ₦3,500/week
    durationUnits: 52,
    totalTargetKobo: 18200000, // ₦182,000.00
    unitLabel: "week",
    cycleLabel: "52 Weeks",
    items: [
      "1 bag Rice, Spaghetti, Indomie",
      "Tomatoes, Oils, Crayfish",
      "Milk, Milo, Cornflakes, Custard",
      "Maggi, Sugar, Salt, Yam, Stockfish",
    ],
    whatsappText: "I want Foodstuff Weekly N3500",
  },
  {
    id: "pkg-weekly-family",
    name: "Family Pack",
    frequency: "weekly",
    badge: "FAMILY CHOICE",
    rateKobo: 500000, // ₦5,000/week
    durationUnits: 52,
    totalTargetKobo: 26000000, // ₦260,000.00
    unitLabel: "week",
    cycleLabel: "52 Weeks",
    items: [
      "1 bag Rice, Spaghetti, Indomie",
      "Tomatoes, Garri, Beans, Oils",
      "Custard, Milk, Milo, Golden Morn",
      "Egusi, Stockfish, Maggi, Sugar, Yam, Detergent",
    ],
    whatsappText: "I want Family Weekly N5000",
  },
];

export const REWARD_TIERS = [
  {
    referralsRequired: 5,
    reward: "Extra 5kg Bag of Rice",
    description: "Refer 5 active savers to Goodluck's Kitty and earn a free 5kg bag of rice added to your foodstuff pack.",
  },
  {
    referralsRequired: 10,
    reward: "Extra 10kg Bag of Rice",
    description: "Refer 10 active savers and receive a full 10kg bag of rice bonus on distribution day.",
  },
];
