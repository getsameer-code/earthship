// Shared by the browser and the server: the question shapes and our plain-language wording.

export type Cond = { in?: Record<string, string[]>; notIn?: Record<string, string[]>; equals?: Record<string, string> };

export type Field = {
  path: string; // "answers.commute.mode"
  type: "select" | "number" | "integer" | "boolean" | "object";
  label?: string;
  unit?: string;
  min?: number;
  max?: number;
  optional?: boolean;
  options?: { value: string; label: string }[];
  when?: Cond;
};

export type Question = {
  id: string;
  prompt: string;
  optional?: boolean;
  ifSkipped?: string;
  when?: Cond;
  fields: Field[];
};

/** What the form holds: field path -> typed text. Blank means skipped. */
export type Values = Record<string, string>;

// Not shown: the API says these don't change the result (or, for the bill in rupees, aren't converted).
export const HIDDEN = new Set([
  "answers.eatOut",
  "answers.riceType",
  "answers.water.source",
  "answers.electricity.billInrPerMonth",
  "answers.protein.fishSource",
]);

export const INTL = "answers.flights.internationalReturnTrips";

export function isVisible(when: Cond | undefined, v: Values) {
  if (!when) return true;
  const is = (path: string, list: string[]) => list.includes(v[path] ?? "");
  return (
    Object.entries(when.in ?? {}).every(([p, l]) => is(p, l)) &&
    Object.entries(when.notIn ?? {}).every(([p, l]) => !is(p, l)) &&
    Object.entries(when.equals ?? {}).every(([p, x]) => is(p, [x]))
  );
}

const LABELS: Record<string, string> = {
  "answers.state": "State or union territory",
  "answers.context": "City or village",
  "answers.people": "People in the household",
  "answers.diet": "Diet",
  "answers.protein.dairy": "Dairy (times a week)",
  "answers.protein.eggs": "Eggs (times a week)",
  "answers.protein.chicken": "Chicken (times a week)",
  "answers.protein.fish": "Fish (times a week)",
  "answers.protein.mutton": "Mutton (times a week)",
  "answers.electricity.kWhPerMonth": "Units (kWh) a month, from your bill",
  "answers.electricity.includesEvCharging": "Does this include charging an electric vehicle?",
  "answers.cooking.fuel": "Fuel",
  "answers.cooking.lpgCylindersPerYear": "LPG cylinders a year",
  "answers.cooking.cylinderKg": "Cylinder size (kg)",
  "answers.cooking.amountPerMonth": "Amount a month (PNG in SCM, kerosene in litres, others in kg)",
  "answers.cooking.woodKgPerMonth": "Firewood (kg a month)",
  "answers.cooking.dungKgPerMonth": "Dung cakes (kg a month)",
  "answers.cooking.cropResidueKgPerMonth": "Crop waste (kg a month)",
  "answers.commute.mode": "How you travel",
  "answers.commute.oneWayKm": "Distance one way (km)",
  "answers.commute.daysPerWeek": "Days a week",
  "answers.commute.occupancy": "People in the vehicle, including you",
  "answers.flights.domesticReturnTrips": "Return flights within India",
  "answers.flights.domesticOneWayKm": "Typical distance one way (km)",
  "answers.water.kLPerMonth": "Kilolitres a month, from your bill or meter",
  "answers.home.type": "Type of home",
  "answers.home.areaSqFt": "Area (square feet)",
  "answers.home.floors": "Floors in the house or block",
  "answers.vehicles.twoWheelers": "Two-wheelers",
  "answers.vehicles.cars": "Cars",
  "answers.cooling.airConditioners": "Air conditioners",
  "answers.otherTravel.twoWheelerKm": "Two-wheeler (km a year)",
  "answers.otherTravel.carKm": "Car or cab (km a year)",
  "answers.otherTravel.busKm": "Bus (km a year)",
  "answers.otherTravel.trainKm": "Train (km a year)",
  "answers.otherTravel.peopleInCar": "People in the car, including you",
  "answers.otherTravel.electricCar": "Is the car electric?",
  "answers.spending.clothesPerYear": "Clothes, shoes, bags and bedding (₹ a year)",
  "answers.spending.essentialsPerMonth": "Medicines, toiletries, books, household items (₹ a month)",
  "answers.spending.servicesPerMonth": "Fees, doctors, phone, home help, outings (₹ a month)",
  "answers.waste.kitchenWaste": "Kitchen waste",
  "answers.waste.burnsPlastic": "Is plastic burned at or near your home?",
  "answers.toilet": "Toilet drains to",
};

const OPTIONS: Record<string, string> = {
  lpg: "LPG cylinder", png: "Piped gas (PNG)", electric: "Electric or induction", firewood: "Firewood",
  dung: "Dung cakes", crop_residue: "Crop waste", kerosene: "Kerosene", coal: "Coal", biogas: "Biogas",
  none: "None", mixed: "More than one fuel",
};
const MODES: Record<string, string> = {
  none: "I don't commute", walk: "Walk", cycle: "Cycle", bus: "Bus", train: "Train", metro: "Metro",
  suburban_rail: "Suburban / local train", two_wheeler: "Two-wheeler", car_petrol: "Petrol car",
  car_diesel: "Diesel car", auto_cng: "Auto (CNG)", shared_auto: "Shared auto", taxi: "Taxi",
  electric_vehicle: "Electric vehicle",
};

export const fieldLabel = (f: Field) => LABELS[f.path] ?? f.label ?? f.path.split(".").pop()!;

export function optionLabel(f: Field, o: { value: string; label: string }) {
  const map = f.path === "answers.commute.mode" ? MODES : f.path === "answers.cooking.fuel" ? OPTIONS : null;
  return map?.[o.value] ?? o.label;
}

/** Names for the parts the reply says rest on an average. */
export const PART_NAMES: Record<string, string> = {
  home: "your home", waste: "waste", toilet: "sewage", spending: "spending", otherTravel: "other travel",
  vehicles: "vehicles owned", cooling: "air conditioning",
};

/** "What if" changes offered after a result. The server only accepts these. */
type WhatIf = { id: string; label: string; changes: Record<string, string | number>; show: (v: Values) => boolean };

export const WHAT_IFS: WhatIf[] = (() => {
  const motor = ["two_wheeler", "car_petrol", "car_diesel", "auto_cng", "taxi", "electric_vehicle"];
  const mode = (v: Values) => v["answers.commute.mode"] ?? "";
  const num = (v: Values, p: string) => Number(v[p] ?? 0);
  const list: WhatIf[] = [
    { id: "metro", label: "Commute by metro", changes: { "commute.mode": "metro" }, show: (v) => motor.includes(mode(v)) },
    { id: "bus", label: "Commute by bus", changes: { "commute.mode": "bus" }, show: (v) => motor.includes(mode(v)) },
    { id: "cycle", label: "Cycle to work", changes: { "commute.mode": "cycle" },
      show: (v) => motor.includes(mode(v)) && num(v, "answers.commute.oneWayKm") <= 10 },
    { id: "noflights", label: "No flights within India", changes: { "flights.domesticReturnTrips": 0 },
      show: (v) => num(v, "answers.flights.domesticReturnTrips") > 0 },
    { id: "vegetarian", label: "Eat vegetarian", changes: { diet: "vegetarian" },
      show: (v) => ["mixed", "pescatarian", "eggetarian"].includes(v["answers.diet"] ?? "") },
    { id: "vegan", label: "Eat vegan", changes: { diet: "vegan" },
      show: (v) => ["vegetarian", "jain"].includes(v["answers.diet"] ?? "") },
    { id: "compost", label: "Compost kitchen waste", changes: { "waste.kitchenWaste": "composted" },
      show: (v) => ["mixed", "unknown"].includes(v["answers.waste.kitchenWaste"] ?? "") },
  ];
  return list;
})();
