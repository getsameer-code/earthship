// Average domestic electricity rates, paise per unit including duty, at 100, 200, 400, 600, 800 and 1000 units a month.
// u: urban (or the single published rate); r: rural where it differs.
// Source: Central Electricity Authority, "Electricity Tariff & Duty and Average Rates of Electricity Supply in India",
// March 2026, tables 1(a) to 1(f). State subsidies and free units are not reflected.
const RATES: Record<string, { u: number[]; r?: number[] }> = {
  AN: { u: [400, 565, 823, 958, 1026] },
  AP: { u: [321, 450, 653, 766, 822] },
  AR: { u: [440, 440, 440, 440, 440] },
  AS: { u: [702, 757, 836, 886, 886] },
  BR: { u: [871, 952, 993, 1006, 1013], r: [829, 829, 829, 829, 829] },
  CH: { u: [319, 367, 448, 492, 513] },
  CG: { u: [485, 491, 571, 637, 718] },
  DH: { u: [180, 220, 273, 310, 329] },
  DL: { u: [335, 335, 444, 590, 638] },
  GA: { u: [240, 288, 393, 483, 529] },
  GJ: { u: [394, 436, 505, 540, 558], r: [325, 364, 433, 468, 486] },
  HR: { u: [260, 370, 539, 761, 774] },
  HP: { u: [656, 631, 624, 622, 621] },
  JK: { u: [238, 238, 323, 363, 383] },
  JH: { u: [826, 776, 751, 743, 739], r: [785, 748, 729, 723, 720] },
  KA: { u: [777, 777, 777, 777, 777] },
  KL: { u: [503, 624, 940, 1064, 1051] },
  LA: { u: [265, 265, 357, 403, 426] },
  LD: { u: [355, 438, 644, 843, 942] },
  MP: { u: [678, 919, 1001, 1032, 1048], r: [653, 897, 979, 1010, 1026] },
  MH: { u: [815, 1137, 1422, 1644, 1788] },
  MN: { u: [575, 618, 679, 699, 709] },
  MZ: { u: [540, 650, 760, 797, 815] },
  ML: { u: [605, 607, 611, 612, 613] },
  NL: { u: [625, 670, 717, 738, 748] },
  OD: { u: [415, 462, 537, 576, 596] },
  PY: { u: [325, 390, 560, 648, 693] },
  PB: { u: [667, 667, 788, 846, 945] },
  RJ: { u: [728, 799, 827, 861, 847] },
  SK: { u: [210, 285, 348, 385, 404] },
  TN: { u: [495, 495, 689, 846, 938] },
  TS: { u: [339, 471, 719, 804, 845] },
  TR: { u: [593, 656, 742, 931, 931] },
  UK: { u: [455, 545, 680, 762, 795] },
  UP: { u: [693, 706, 739, 759, 768], r: [446, 503, 574, 607, 623] },
  WB: { u: [654, 720, 879, 936, 965], r: [641, 709, 871, 931, 961] },
};

const UNITS = [100, 200, 400, 600, 800, 1000];

/** Rough units a month from a monthly bill in rupees. Undefined if we can't say. */
export function unitsFromBill(rupees: number, state: string, rural: boolean): number | undefined {
  const s = RATES[state];
  if (!s || !(rupees >= 100)) return undefined;
  const rates = (rural && s.r) || s.u;
  // the bill at each published consumption level, then read back between them
  let [u0, b0] = [0, 0];
  for (let i = 0; i < UNITS.length; i++) {
    const [u1, b1] = [UNITS[i], (UNITS[i] * rates[i]) / 100];
    if (rupees <= b1) return Math.round(u0 + ((rupees - b0) / (b1 - b0)) * (u1 - u0));
    [u0, b0] = [u1, b1];
  }
  return Math.round(rupees / (rates[rates.length - 1] / 100));
}
