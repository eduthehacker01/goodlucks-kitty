export type PackageCategory =
  | "daily_annual"
  | "weekly_52"
  | "six_month"
  | "provision"
  | "cash_daily"
  | "cash_weekly"
  | "cash_monthly";

export type PackageFrequency = "daily" | "weekly" | "monthly";

export interface KittyPackage {
  id: string;
  name: string;
  category: PackageCategory;
  frequency: PackageFrequency;
  badge?: string;
  rateKobo: number;
  durationUnits: number;
  totalTargetKobo: number;
  unitLabel: string; // "day" | "week" | "month"
  cycleLabel: string;
  altRatesNote?: string;
  registrationFeeKobo?: number;
  participantsRequired?: number; // 10 for Daily Cash Thrift, 20 for Weekly, 12 for Monthly
  items: string[];
  whatsappText: string;
}

export interface BankAccountInfo {
  bankName: string;
  accountNumber: string;
  accountName: string;
  label: string;
}

export const GOODLUCK_BANK_ACCOUNTS: Record<string, BankAccountInfo[]> = {
  cash_daily: [
    {
      bankName: "Moniepoint",
      accountNumber: "9075752917",
      accountName: "Ihuegbu Goodluck Nnebuihe",
      label: "Daily Cash Thrift Account",
    },
  ],
  cash_weekly: [
    {
      bankName: "PalmPay",
      accountNumber: "9075752917",
      accountName: "Ihuegbu Goodluck Nnebuihe",
      label: "Weekly Cash Thrift Account",
    },
  ],
  cash_monthly: [
    {
      bankName: "OPay",
      accountNumber: "8163731320",
      accountName: "Ihuegbu Goodluck Nnebuihe",
      label: "Monthly Cash Thrift Account",
    },
  ],
  foodstuffs: [
    {
      bankName: "FCMB",
      accountNumber: "1026503695",
      accountName: "Ihuegbu Goodluck Nnebuihe",
      label: "Foodstuffs Account 1",
    },
    {
      bankName: "UBA",
      accountNumber: "2297719144",
      accountName: "Ihuegbu Goodluck Nnebuihe",
      label: "Foodstuffs Account 2",
    },
  ],
};

export function getBankAccountsForCategory(
  category?: PackageCategory
): BankAccountInfo[] {
  if (category === "cash_daily") return GOODLUCK_BANK_ACCOUNTS.cash_daily;
  if (category === "cash_weekly") return GOODLUCK_BANK_ACCOUNTS.cash_weekly;
  if (category === "cash_monthly") return GOODLUCK_BANK_ACCOUNTS.cash_monthly;
  return GOODLUCK_BANK_ACCOUNTS.foodstuffs;
}

export const GOODLUCK_BANK_ACCOUNT = GOODLUCK_BANK_ACCOUNTS.foodstuffs[0];

export interface GoodysCashTier {
  id: string;
  plan: "daily" | "weekly" | "monthly";
  planTitle: string;
  registrationFeeKobo: number;
  contributionLabel: string;
  payoutKobo: number;
  rateKobo: number;
  durationUnits: number;
  unitLabel: string;
}

export const GOODLUCK_CONTACT = {
  brandName: "Goodluck's Kitty",
  tagline: "Save Now, Shop Later",
  location: "Umuahia, Abia State, Nigeria",
  locationNote: "Location is not a barrier",
  phoneDisplay: "09075752917",
  phoneIntl: "2349075752917",
  facebookName: "Go Od Luck",
  whatsappBase: "https://wa.me/2349075752917",
  whatsappGroupUrl:
    "https://chat.whatsapp.com/CwSqH0twKTh8mNmHs0K8wS?s=cl&p=a&iam=2",
  email: "support@goodluckskitty.ng",
  disclaimer:
    "Note: All packages are based on current market prices. Limited slots available. Terms & Conditions apply.",
};

export const KITTY_PACKAGES: KittyPackage[] = [
  // =========================================================================
  // 1. 2027 ANNUAL DAILY FOODSTUFF CONTRIBUTION (350 DAYS) — Flyer 3
  // =========================================================================
  {
    id: "pkg-daily-small",
    name: "Small Package",
    category: "daily_annual",
    frequency: "daily",
    badge: "STARTER",
    rateKobo: 35000, // ₦350/day
    durationUnits: 350,
    totalTargetKobo: 12250000, // ₦122,500.00
    unitLabel: "day",
    cycleLabel: "2027 Annual · 350 Days",
    items: [
      "Rice – ½ bag",
      "Spaghetti – ½ carton (10 pieces)",
      "Indomie – 1 carton",
      "Vegetable oil – 3 litres",
      "Palm oil – 2 litres",
      "Milo – 1 roll",
      "Milk – 1 roll",
      "Seasoning cubes & Salt",
    ],
    whatsappText: "I want Small Package (₦350 Daily for 350 Days)",
  },
  {
    id: "pkg-daily-standard",
    name: "Standard Package",
    category: "daily_annual",
    frequency: "daily",
    badge: "MOST POPULAR",
    rateKobo: 55000, // ₦550/day
    durationUnits: 350,
    totalTargetKobo: 19250000, // ₦192,500.00
    unitLabel: "day",
    cycleLabel: "2027 Annual · 350 Days",
    items: [
      "Rice – 1 bag",
      "Spaghetti – 1 carton",
      "Indomie – 1 big carton",
      "Vegetable oil – 5 litres",
      "Palm oil – 5 litres",
      "Milo – 1 roll",
      "Milk – 1 roll",
      "Seasoning cubes & Sugar",
    ],
    whatsappText: "I want Standard Package (₦550 Daily for 350 Days)",
  },
  {
    id: "pkg-daily-premium",
    name: "Premium Package",
    category: "daily_annual",
    frequency: "daily",
    badge: "BEST VALUE",
    rateKobo: 75000, // ₦750/day
    durationUnits: 350,
    totalTargetKobo: 26250000, // ₦262,500.00
    unitLabel: "day",
    cycleLabel: "2027 Annual · 350 Days",
    items: [
      "Rice – 1 bag",
      "Spaghetti – 1 carton & Tomatoes – 1 carton",
      "Indomie table – 1 carton",
      "Groundnut oil – 4 litres & Palm oil – 2 litres",
      "Live fowl – 1",
      "Maggi/Knorr – 1 bag (packs) & Big salt – 1 bag (packs)",
      "Milo – 1 pack & Milk – 1 pack",
    ],
    whatsappText: "I want Premium Package (₦750 Daily for 350 Days)",
  },
  {
    id: "pkg-daily-vip",
    name: "VIP Package",
    category: "daily_annual",
    frequency: "daily",
    badge: "VIP",
    rateKobo: 125000, // ₦1,250/day
    durationUnits: 350,
    totalTargetKobo: 43750000, // ₦437,500.00
    unitLabel: "day",
    cycleLabel: "2027 Annual · 350 Days",
    items: [
      "Rice – 1 full bag",
      "Groundnut oil – 5 litres & Palm oil – 3 litres",
      "Tomatoes – 1 carton, Spaghetti – 1 carton & Indomie – 1 carton",
      "Live fowl – 1 & Eggs – 1 crate",
      "Big Bama – 1 & Big milk and Milo – 1",
      "Maggi – 2 packets & Salt – 2 packets",
      "Onions – 10kg & Detergent soap – 1 pack",
    ],
    whatsappText: "I want VIP Package (₦1,250 Daily for 350 Days)",
  },

  // =========================================================================
  // 2. WEEKLY FOODSTUFF CONTRIBUTION (52 WEEKS) — Flyer 4
  // =========================================================================
  {
    id: "pkg-weekly-friendly",
    name: "Friendly Pack",
    category: "weekly_52",
    frequency: "weekly",
    rateKobo: 220000, // ₦2,200/week
    durationUnits: 52,
    totalTargetKobo: 11440000, // ₦114,400.00
    unitLabel: "week",
    cycleLabel: "52 Weeks Plan",
    items: [
      "½ bag of rice",
      "1 carton Indomie table & 5 pieces of spaghetti",
      "1 carton of tomatoes & Half paint of crayfish",
      "1 litre groundnut oil & 1 litre red oil",
      "400g milk, 400g Milo & 1 pack of sugar",
      "2 pieces salt, 1 roll thyme, 1 roll curry & 1 pack Knorr Maggi",
    ],
    whatsappText: "I want Friendly Pack (₦2,200 Weekly for 52 Weeks)",
  },
  {
    id: "pkg-weekly-foodstuff",
    name: "Foodstuff Package",
    category: "weekly_52",
    frequency: "weekly",
    badge: "POPULAR",
    rateKobo: 350000, // ₦3,500/week
    durationUnits: 52,
    totalTargetKobo: 18200000, // ₦182,000.00
    unitLabel: "week",
    cycleLabel: "52 Weeks Plan",
    items: [
      "1 full bag of rice & Half carton of spaghetti",
      "1 carton Indomie table & 1 carton tomatoes",
      "3 litres groundnut oil, 1 litre red oil & 1 paint crayfish",
      "400g milk, 400g Milo, 1 pack cornflakes & 1 pack Checkers custard",
      "3 pieces of yam, Stock fish & 1 pack of sugar",
      "1 pack Knorr Maggi, 3 pieces salt, 1 roll curry & 1 roll thyme",
    ],
    whatsappText: "I want Foodstuff Package (₦3,500 Weekly for 52 Weeks)",
  },
  {
    id: "pkg-weekly-family",
    name: "Family Pack",
    category: "weekly_52",
    frequency: "weekly",
    badge: "FAMILY CHOICE",
    rateKobo: 500000, // ₦5,000/week
    durationUnits: 52,
    totalTargetKobo: 26000000, // ₦260,000.00
    unitLabel: "week",
    cycleLabel: "52 Weeks Plan",
    items: [
      "1 full bag of rice & 1 carton Golden Penny spaghetti",
      "1 carton Super Pack Indomie & 1 carton tomatoes",
      "5 paints of garri & 2 paints of beans",
      "5 litres groundnut oil & 1 litre red oil",
      "800g milk, 800g Milo, 900g Golden Morn, 1 big Checkers custard & 1 big pack cornflakes",
      "1 paint peeled egusi, 1 paint crayfish, 2 big stock fish & 5 pieces yam",
      "1 big Viva detergent, 1 pack Knorr, 1 pack sugar, 5 pieces salt, 1 roll curry & 1 roll thyme",
    ],
    whatsappText: "I want Family Pack (₦5,000 Weekly for 52 Weeks)",
  },

  // =========================================================================
  // 3. 6-MONTH FOODSTUFFS CONTRIBUTION SCHEME (JAN 1 – JUNE 30) — Flyer 2
  // =========================================================================
  {
    id: "pkg-6m-starter",
    name: "6-Month Starter Pack",
    category: "six_month",
    frequency: "daily",
    badge: "6-MONTH PLAN",
    rateKobo: 50000, // ₦500 Daily
    durationUnits: 180,
    totalTargetKobo: 9000000, // ₦90,000 Value Package
    unitLabel: "day",
    cycleLabel: "6-Month Plan · Jan 1 – June 30",
    altRatesNote: "₦500 Daily · ₦4,000 Weekly · ₦16,000 Monthly",
    items: [
      "25kg Half Bag Rice & 5kg Golden Semovita",
      "1 Carton Indomie & 1 Pack Spaghetti (20 pieces)",
      "5kg Garri & 2kg Honey Beans",
      "1 Pack Milo 350g, 1 Pack Dano Milk 350g & 1 Pack Golden Morn 800g",
      "1 Litre Red Oil & 1 Litre Vegetable Oil",
      "1kg Salt & 1 Pack Chicken Flavor",
    ],
    whatsappText: "I want 6-Month Starter Pack (₦90,000 Value)",
  },
  {
    id: "pkg-6m-classic",
    name: "6-Month Classic Pack",
    category: "six_month",
    frequency: "daily",
    badge: "BALANCED",
    rateKobo: 70000, // ₦700 Daily
    durationUnits: 180,
    totalTargetKobo: 12600000, // ₦126,000 Value Package
    unitLabel: "day",
    cycleLabel: "6-Month Plan · Jan 1 – June 30",
    altRatesNote: "₦700 Daily · ₦5,600 Weekly · ₦22,400 Monthly",
    items: [
      "50kg Bag Rice & 5kg Semovita",
      "1 Carton Indomie & 1 Pack Spaghetti (20 pieces)",
      "2 Litres Vegetable Oil & 2 Litres Red Oil",
      "3kg Honey Beans & 3kg Garri",
      "Milo Refill 350g, Dano Milk 350g & 3 Rolls Sachet Tomato",
      "1 Pack Knorr Chicken, 1kg Salt, 1 Roll Detergent 170g, 1 Roll Curry & 1 Roll Thyme",
    ],
    whatsappText: "I want 6-Month Classic Pack (₦126,000 Value)",
  },
  {
    id: "pkg-6m-premium",
    name: "6-Month Premium Family Pack",
    category: "six_month",
    frequency: "daily",
    badge: "FAMILY",
    rateKobo: 100000, // ₦1,000 Daily
    durationUnits: 180,
    totalTargetKobo: 18000000, // ₦180,000 Value Package
    unitLabel: "day",
    cycleLabel: "6-Month Plan · Jan 1 – June 30",
    altRatesNote: "₦1,000 Daily · ₦7,500 Weekly · ₦30,000 Monthly",
    items: [
      "50kg Bag Rice & 10kg Semo",
      "1 Carton Indomie & 1 Pack Spaghetti (20 pieces)",
      "5 Litres Vegetable Oil & 5 Litres Red Oil",
      "5kg Honey Beans, 10kg Garri & 1 Carton Sachet Tomatoes",
      "Milo 350g, Dano Milk 800g, 800g Golden Morn & 1.5kg Custard",
      "800g Viva Detergent, 1 Pack Knorr Chicken & 1kg Salt",
    ],
    whatsappText: "I want 6-Month Premium Family Pack (₦180,000 Value)",
  },

  // =========================================================================
  // 4. END OF THE YEAR PROVISION PLAN (DEC 2026 – NOV 2027) — Flyer 1
  // =========================================================================
  {
    id: "pkg-prov-maxi",
    name: "Provision Pack (Maxi)",
    category: "provision",
    frequency: "monthly",
    badge: "LIMITED SLOTS",
    rateKobo: 1000000, // ₦10,000 / month
    durationUnits: 12,
    totalTargetKobo: 12000000, // ₦120,000
    unitLabel: "month",
    cycleLabel: "Dec 2026 – Nov 2027 · 12 Months",
    items: [
      "Indomie Super pack & 1 crate of Eggs",
      "Big Refill Milk ×2, Big Refill Milo ×2 & Tin milk ×5",
      "Checkers custard ×2, Golden Morn ×2, Cornflakes ×2 & Oats ×2",
      "Sardines ×10, Cabin (s/carton) & Sugar ×2",
      "Mayonnaise, Butter 450g ×2 & Bottle of Groundnut",
      "Soft drink, Viva Detergent & Special Gift",
    ],
    whatsappText: "I want End of Year Provision Pack Maxi (₦10k x 12 Months = ₦120k)",
  },
  {
    id: "pkg-prov-medi",
    name: "Provision Pack (Medi)",
    category: "provision",
    frequency: "monthly",
    badge: "LIMITED SLOTS",
    rateKobo: 600000, // ₦6,000 / month
    durationUnits: 12,
    totalTargetKobo: 7200000, // ₦72,000
    unitLabel: "month",
    cycleLabel: "Dec 2026 – Nov 2027 · 12 Months",
    items: [
      "Indomie Super pack & Half crate of Eggs",
      "Refill Milk ×2, Refill Milo ×2 & Tin milk ×4",
      "Custard ×2, Cornflakes (1), Golden Morn (1) & Oats (1)",
      "Sardines ×4, Cabin packet ×2, Butter & Sugar ×2",
      "Soft drink, Viva Detergent & Special Gift",
    ],
    whatsappText: "I want End of Year Provision Pack Medi (₦6k x 12 Months = ₦72k)",
  },

  // =========================================================================
  // 5. GOODY'S SAVINGS — CASH THRIFT PLANS (DAILY 10 / WEEKLY 20 / MONTHLY 12)
  // =========================================================================
  {
    id: "pkg-cash-daily-30k",
    name: "₦650/day → Pack ₦30,000",
    category: "cash_daily",
    frequency: "daily",
    badge: "10 PARTICIPANTS",
    rateKobo: 65000, // ₦650/day
    durationUnits: 50,
    totalTargetKobo: 3000000,
    unitLabel: "day",
    cycleLabel: "Daily Cash Thrift · 10 People · Reg ₦500",
    registrationFeeKobo: 50000,
    participantsRequired: 10,
    items: [
      "₦650 everyday for 5 days (₦3,250 per round)",
      "10 Participants complete the ₦30,000 payout pot",
      "Registration fee: ₦500",
    ],
    whatsappText: "I want Goody's Savings Daily Plan: ₦650/day to pack ₦30,000",
  },
  {
    id: "pkg-cash-daily-50k",
    name: "₦1,050/day → Pack ₦50,000",
    category: "cash_daily",
    frequency: "daily",
    badge: "10 PARTICIPANTS",
    rateKobo: 105000,
    durationUnits: 50,
    totalTargetKobo: 5000000,
    unitLabel: "day",
    cycleLabel: "Daily Cash Thrift · 10 People · Reg ₦500",
    registrationFeeKobo: 50000,
    participantsRequired: 10,
    items: [
      "₦1,050 everyday for 5 days (₦5,250 per round)",
      "10 Participants complete the ₦50,000 payout pot",
      "Registration fee: ₦500",
    ],
    whatsappText: "I want Goody's Savings Daily Plan: ₦1,050/day to pack ₦50,000",
  },
  {
    id: "pkg-cash-daily-65k",
    name: "₦1,350/day → Pack ₦65,000",
    category: "cash_daily",
    frequency: "daily",
    badge: "10 PARTICIPANTS",
    rateKobo: 135000,
    durationUnits: 50,
    totalTargetKobo: 6500000,
    unitLabel: "day",
    cycleLabel: "Daily Cash Thrift · 10 People · Reg ₦500",
    registrationFeeKobo: 50000,
    participantsRequired: 10,
    items: [
      "₦1,350 everyday for 5 days (₦6,750 per round)",
      "10 Participants complete the ₦65,000 payout pot",
      "Registration fee: ₦500",
    ],
    whatsappText: "I want Goody's Savings Daily Plan: ₦1,350/day to pack ₦65,000",
  },
  {
    id: "pkg-cash-weekly-50k",
    name: "₦2,700/week → Pack ₦50,000",
    category: "cash_weekly",
    frequency: "weekly",
    badge: "20 PARTICIPANTS",
    rateKobo: 270000,
    durationUnits: 20,
    totalTargetKobo: 5000000,
    unitLabel: "week",
    cycleLabel: "Weekly Cash Thrift · 20 People · Every Saturday · Reg ₦1,000",
    registrationFeeKobo: 100000,
    participantsRequired: 20,
    items: [
      "₦2,700 Every Saturday",
      "20 Participants complete the ₦50,000 payout pot",
      "Registration fee: ₦1,000",
    ],
    whatsappText: "I want Goody's Savings Weekly Plan: ₦2,700/Sat to pack ₦50,000",
  },
  {
    id: "pkg-cash-weekly-70k",
    name: "₦3,700/week → Pack ₦70,000",
    category: "cash_weekly",
    frequency: "weekly",
    badge: "20 PARTICIPANTS",
    rateKobo: 370000,
    durationUnits: 20,
    totalTargetKobo: 7000000,
    unitLabel: "week",
    cycleLabel: "Weekly Cash Thrift · 20 People · Every Saturday · Reg ₦1,000",
    registrationFeeKobo: 100000,
    participantsRequired: 20,
    items: [
      "₦3,700 Every Saturday",
      "20 Participants complete the ₦70,000 payout pot",
      "Registration fee: ₦1,000",
    ],
    whatsappText: "I want Goody's Savings Weekly Plan: ₦3,700/Sat to pack ₦70,000",
  },
  {
    id: "pkg-cash-weekly-90k",
    name: "₦4,750/week → Pack ₦90,000",
    category: "cash_weekly",
    frequency: "weekly",
    badge: "20 PARTICIPANTS",
    rateKobo: 475000,
    durationUnits: 20,
    totalTargetKobo: 9000000,
    unitLabel: "week",
    cycleLabel: "Weekly Cash Thrift · 20 People · Every Saturday · Reg ₦1,000",
    registrationFeeKobo: 100000,
    participantsRequired: 20,
    items: [
      "₦4,750 Every Saturday",
      "20 Participants complete the ₦90,000 payout pot",
      "Registration fee: ₦1,000",
    ],
    whatsappText: "I want Goody's Savings Weekly Plan: ₦4,750/Sat to pack ₦90,000",
  },
  {
    id: "pkg-cash-weekly-110k",
    name: "₦6,000/week → Pack ₦110,000",
    category: "cash_weekly",
    frequency: "weekly",
    badge: "20 PARTICIPANTS",
    rateKobo: 600000,
    durationUnits: 20,
    totalTargetKobo: 11000000,
    unitLabel: "week",
    cycleLabel: "Weekly Cash Thrift · 20 People · Every Saturday · Reg ₦1,000",
    registrationFeeKobo: 100000,
    participantsRequired: 20,
    items: [
      "₦6,000 Every Saturday",
      "20 Participants complete the ₦110,000 payout pot",
      "Registration fee: ₦1,000",
    ],
    whatsappText: "I want Goody's Savings Weekly Plan: ₦6,000/Sat to pack ₦110,000",
  },
  {
    id: "pkg-cash-monthly-120k",
    name: "₦10,500/month → Pack ₦120,000",
    category: "cash_monthly",
    frequency: "monthly",
    badge: "12 PARTICIPANTS (JAN–DEC)",
    rateKobo: 1050000,
    durationUnits: 12,
    totalTargetKobo: 12000000,
    unitLabel: "month",
    cycleLabel: "Monthly Cash Thrift · 12 People (Jan–Dec) · Reg ₦2,000",
    registrationFeeKobo: 200000,
    participantsRequired: 12,
    items: [
      "₦10,500 Every 30th of the month (Jan to Dec)",
      "12 Participants complete the ₦120,000 payout pot",
      "Registration fee: ₦2,000",
    ],
    whatsappText: "I want Goody's Savings Monthly Plan: ₦10,500 to pack ₦120,000",
  },
  {
    id: "pkg-cash-monthly-240k",
    name: "₦20,700/month → Pack ₦240,000",
    category: "cash_monthly",
    frequency: "monthly",
    badge: "12 PARTICIPANTS (JAN–DEC)",
    rateKobo: 2070000,
    durationUnits: 12,
    totalTargetKobo: 24000000,
    unitLabel: "month",
    cycleLabel: "Monthly Cash Thrift · 12 People (Jan–Dec) · Reg ₦2,000",
    registrationFeeKobo: 200000,
    participantsRequired: 12,
    items: [
      "₦20,700 Every 30th of the month (Jan to Dec)",
      "12 Participants complete the ₦240,000 payout pot",
      "Registration fee: ₦2,000",
    ],
    whatsappText: "I want Goody's Savings Monthly Plan: ₦20,700 to pack ₦240,000",
  },
  {
    id: "pkg-cash-monthly-360k",
    name: "₦30,700/month → Pack ₦360,000",
    category: "cash_monthly",
    frequency: "monthly",
    badge: "12 PARTICIPANTS (JAN–DEC)",
    rateKobo: 3070000,
    durationUnits: 12,
    totalTargetKobo: 36000000,
    unitLabel: "month",
    cycleLabel: "Monthly Cash Thrift · 12 People (Jan–Dec) · Reg ₦2,000",
    registrationFeeKobo: 200000,
    participantsRequired: 12,
    items: [
      "₦30,700 Every 30th of the month (Jan to Dec)",
      "12 Participants complete the ₦360,000 payout pot",
      "Registration fee: ₦2,000",
    ],
    whatsappText: "I want Goody's Savings Monthly Plan: ₦30,700 to pack ₦360,000",
  },
  {
    id: "pkg-cash-monthly-480k",
    name: "₦40,800/month → Pack ₦480,000",
    category: "cash_monthly",
    frequency: "monthly",
    badge: "12 PARTICIPANTS (JAN–DEC)",
    rateKobo: 4080000,
    durationUnits: 12,
    totalTargetKobo: 48000000,
    unitLabel: "month",
    cycleLabel: "Monthly Cash Thrift · 12 People (Jan–Dec) · Reg ₦2,000",
    registrationFeeKobo: 200000,
    participantsRequired: 12,
    items: [
      "₦40,800 Every 30th of the month (Jan to Dec)",
      "12 Participants complete the ₦480,000 payout pot",
      "Registration fee: ₦2,000",
    ],
    whatsappText: "I want Goody's Savings Monthly Plan: ₦40,800 to pack ₦480,000",
  },
  {
    id: "pkg-cash-monthly-600k",
    name: "₦51,000/month → Pack ₦600,000",
    category: "cash_monthly",
    frequency: "monthly",
    badge: "12 PARTICIPANTS (JAN–DEC)",
    rateKobo: 5100000,
    durationUnits: 12,
    totalTargetKobo: 60000000,
    unitLabel: "month",
    cycleLabel: "Monthly Cash Thrift · 12 People (Jan–Dec) · Reg ₦2,000",
    registrationFeeKobo: 200000,
    participantsRequired: 12,
    items: [
      "₦51,000 Every 30th of the month (Jan to Dec)",
      "12 Participants complete the ₦600,000 payout pot",
      "Registration fee: ₦2,000",
    ],
    whatsappText: "I want Goody's Savings Monthly Plan: ₦51,000 to pack ₦600,000",
  },
];

export const MONTHS_JAN_TO_DEC = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function formatSlotLabel(
  pkg: KittyPackage,
  slotNumber?: number | null
): string {
  if (!slotNumber) return "Slot Pending Admin Assignment";
  if (pkg.category === "cash_monthly" && slotNumber >= 1 && slotNumber <= 12) {
    return `Slot #${slotNumber} of 12 (${MONTHS_JAN_TO_DEC[slotNumber - 1]})`;
  }
  return `Slot #${slotNumber} of ${pkg.participantsRequired || 10}`;
}

// ===========================================================================
// 5. GOODY'S SAVINGS — CASH THRIFT PLANS ("Save Small, Pack Big!") — Flyer 5
// ===========================================================================
export const GOODYS_CASH_PLANS: {
  plan: "daily" | "weekly" | "monthly";
  title: string;
  participants: number;
  regFeeLabel: string;
  scheduleNote: string;
  tiers: { contribution: string; payout: string; whatsappText: string }[];
}[] = [
  {
    plan: "daily",
    title: "Daily Plan",
    participants: 10,
    regFeeLabel: "Reg: ₦500 to participate",
    scheduleNote: "Everyday for 5 days · 10 Participants per circle",
    tiers: [
      {
        contribution: "₦650 everyday for 5 days (₦3,250)",
        payout: "Pack ₦30,000",
        whatsappText: "I want Goody's Savings Daily Plan: ₦650/day to pack ₦30,000",
      },
      {
        contribution: "₦1,050 everyday for 5 days (₦5,250)",
        payout: "Pack ₦50,000",
        whatsappText: "I want Goody's Savings Daily Plan: ₦1,050/day to pack ₦50,000",
      },
      {
        contribution: "₦1,350 everyday for 5 days (₦6,750)",
        payout: "Pack ₦65,000",
        whatsappText: "I want Goody's Savings Daily Plan: ₦1,350/day to pack ₦65,000",
      },
    ],
  },
  {
    plan: "weekly",
    title: "Weekly Plan",
    participants: 20,
    regFeeLabel: "Reg: ₦1,000",
    scheduleNote: "Every Saturday · 20 Participants per circle",
    tiers: [
      {
        contribution: "₦2,700 Every Saturday",
        payout: "Pack ₦50,000",
        whatsappText: "I want Goody's Savings Weekly Plan: ₦2,700/Sat to pack ₦50,000",
      },
      {
        contribution: "₦3,700 Every Saturday",
        payout: "Pack ₦70,000",
        whatsappText: "I want Goody's Savings Weekly Plan: ₦3,700/Sat to pack ₦70,000",
      },
      {
        contribution: "₦4,750 Every Saturday",
        payout: "Pack ₦90,000",
        whatsappText: "I want Goody's Savings Weekly Plan: ₦4,750/Sat to pack ₦90,000",
      },
      {
        contribution: "₦6,000 Every Saturday",
        payout: "Pack ₦110,000",
        whatsappText: "I want Goody's Savings Weekly Plan: ₦6,000/Sat to pack ₦110,000",
      },
    ],
  },
  {
    plan: "monthly",
    title: "Monthly Plan",
    participants: 12,
    regFeeLabel: "Reg: ₦2,000",
    scheduleNote: "Every 30th of the month · 12 Participants per circle",
    tiers: [
      {
        contribution: "₦10,500 Every 30th",
        payout: "Pack ₦120,000",
        whatsappText: "I want Goody's Savings Monthly Plan: ₦10,500 to pack ₦120,000",
      },
      {
        contribution: "₦20,700 Every 30th",
        payout: "Pack ₦240,000",
        whatsappText: "I want Goody's Savings Monthly Plan: ₦20,700 to pack ₦240,000",
      },
      {
        contribution: "₦30,700 Every 30th",
        payout: "Pack ₦360,000",
        whatsappText: "I want Goody's Savings Monthly Plan: ₦30,700 to pack ₦360,000",
      },
      {
        contribution: "₦40,800 Every 30th",
        payout: "Pack ₦480,000",
        whatsappText: "I want Goody's Savings Monthly Plan: ₦40,800 to pack ₦480,000",
      },
      {
        contribution: "₦51,000 Every 30th",
        payout: "Pack ₦600,000",
        whatsappText: "I want Goody's Savings Monthly Plan: ₦51,000 to pack ₦600,000",
      },
    ],
  },
];

export function isFoodstuffPackage(category?: PackageCategory): boolean {
  return (
    category === "daily_annual" ||
    category === "weekly_52" ||
    category === "six_month" ||
    category === "provision"
  );
}

export const REWARD_TIERS = [
  {
    referralsRequired: 5,
    reward: "Extra 5kg Bag of Rice",
    description:
      "Exclusively for Foodstuff savers: refer 5 consistent Foodstuff savers and earn an extra 5kg bag of rice.",
  },
  {
    referralsRequired: 10,
    reward: "Extra 10kg Bag of Rice",
    description:
      "Exclusively for Foodstuff savers: refer 10 consistent Foodstuff savers and earn an extra 10kg bag of rice — because loyalty deserves a reward!",
  },
];
