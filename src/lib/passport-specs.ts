export interface PhotoSpec {
  id: string;
  country: string;
  type: "passport" | "visa" | "id";
  label: string;
  // physical size in mm
  widthMM: number;
  heightMM: number;
  // output pixels at 300 DPI
  widthPx: number;
  heightPx: number;
  // head height as fraction of photo height (target)
  headHeightRatio: number;
  // eyeline from top as fraction (where eyes should sit)
  eyeLineRatio: number;
  notes: string;
}

const mmToPx = (mm: number, dpi = 300) => Math.round((mm / 25.4) * dpi);

const make = (
  country: string,
  type: PhotoSpec["type"],
  widthMM: number,
  heightMM: number,
  headHeightRatio: number,
  eyeLineRatio: number,
  notes: string,
): PhotoSpec => ({
  id: `${country.toLowerCase()}-${type}`,
  country,
  type,
  label: `${country} ${type.toUpperCase()} ${widthMM}×${heightMM}mm`,
  widthMM,
  heightMM,
  widthPx: mmToPx(widthMM),
  heightPx: mmToPx(heightMM),
  headHeightRatio,
  eyeLineRatio,
  notes,
});

export const PHOTO_SPECS: PhotoSpec[] = [
  make("USA", "passport", 51, 51, 0.65, 0.42, "2×2 inch, head 1–1 3/8 in"),
  make("USA", "visa", 51, 51, 0.65, 0.42, "2×2 inch US visa"),
  make("UK", "passport", 35, 45, 0.72, 0.45, "Head 29–34mm from chin to crown"),
  make("UK", "visa", 35, 45, 0.72, 0.45, "UK visa biometric"),
  make("Canada", "passport", 50, 70, 0.5, 0.45, "Face 31–36mm chin to crown"),
  make("Canada", "visa", 35, 45, 0.72, 0.45, "Canada visa"),
  make("India", "passport", 35, 45, 0.72, 0.45, "Indian passport biometric"),
  make("India", "visa", 51, 51, 0.65, 0.42, "Indian visa 2×2 inch"),
  make("India", "id", 35, 35, 0.7, 0.45, "Aadhaar / ID style"),
  make("Sri Lanka", "passport", 35, 45, 0.72, 0.45, "Sri Lanka passport"),
  make("Sri Lanka", "visa", 35, 45, 0.72, 0.45, "Sri Lanka visa"),
  make("Australia", "passport", 35, 45, 0.72, 0.45, "Australian passport"),
  make("Australia", "visa", 35, 45, 0.72, 0.45, "Australian visa"),
];

export const COUNTRIES = Array.from(new Set(PHOTO_SPECS.map((s) => s.country)));

export function getSpecsFor(country: string) {
  return PHOTO_SPECS.filter((s) => s.country === country);
}
