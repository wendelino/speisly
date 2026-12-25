/**
 * Standort, Adresse und Öffnungszeiten der Mensen. Die API (Meine Mensa)
 * liefert davon nichts, daher von Hand gepflegt.
 *
 * Quelle: die Seiten der Mensen beim Studentenwerk Halle (`url`), Stand
 * 30.11.2026. Die Seiten nennen nur einen Zeitplan, keinen eigenen für die
 * vorlesungsfreie Zeit; Schließungen im Sommer kündigt das Studentenwerk
 * jedes Jahr gesondert an.
 *
 * Schlüssel ist `mensa.slug` (aus dem API-Namen, `toSlug` in
 * src/server/sync/utils.ts). Benennt die API eine Mensa um, ändert sich der
 * Slug und der Eintrag greift nicht mehr.
 *
 * Eigene Anzeigenamen: `name` im Eintrag (z. B. `name: "Mensa Harz"`), siehe
 * `mensaDisplayName`.
 */

/** Wochentag nach ISO: 1 = Montag … 7 = Sonntag */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** Uhrzeit „HH:MM“ */
export type Time = `${number}${number}:${number}${number}`;

/** Öffnungszeit an den genannten Wochentagen */
export type OpeningHours = { days: Weekday[]; from: Time; to: Time };

export type CafebarLocation = "groundFloor" | "merseburg";

export type MensaInfo = {
  /**
   * Eigener Anzeigename statt des Namens aus der API (Speiseplan, Filter,
   * Detailseite, Favoriten, Push …; der Admin zeigt weiter den API-Namen).
   * Ohne Angabe gilt der API-Name.
   */
  name?: string;
  address: { street: string; zip: string; city: string };
  /** Öffnungszeiten der Mensa */
  hours: OpeningHours[];
  /** warme Mittagsgerichte, falls enger als die Öffnungszeit */
  hotFood?: { from: Time; to?: Time };
  /** Cafebar im selben Haus */
  /** `location`: Text in messages/<sprache>/mensa.ts (`drawer.cafebarLocation`) */
  cafebar?: { location?: CafebarLocation; hours: OpeningHours[] };
  /** Seite der Mensa beim Studentenwerk */
  url: string;
};

const MO_FR: Weekday[] = [1, 2, 3, 4, 5];
const MO_DO: Weekday[] = [1, 2, 3, 4];
const FR: Weekday[] = [5];

const HALLE = "Halle (Saale)";
const BASE_URL = "https://www.studentenwerk-halle.de/mensen-cafebars";

export const MENSA_INFO = {
  harzmensa: {
    address: { street: "Harz 41", zip: "06108", city: HALLE },
    hours: [{ days: MO_FR, from: "11:15", to: "14:00" }],
    url: `${BASE_URL}/mensen-in-halle/harzmensa`,
  },
  heidemensa: {
    address: { street: "Theodor-Lieser-Straße 7", zip: "06120", city: HALLE },
    hours: [{ days: MO_FR, from: "11:30", to: "14:00" }],
    cafebar: {
      hours: [
        { days: MO_DO, from: "09:00", to: "14:30" },
        { days: FR, from: "09:00", to: "14:00" },
      ],
    },
    url: `${BASE_URL}/mensen-in-halle/heidemensa-mit-cafebar`,
  },
  "mensa-burg": {
    address: { street: "Seebener Straße 1", zip: "06114", city: HALLE },
    hours: [{ days: MO_FR, from: "11:00", to: "13:30" }],
    hotFood: { from: "11:30" },
    url: `${BASE_URL}/mensen-in-halle/mensa-burg`,
  },
  "mensa-franckesche-stiftungen": {
    name: "Mensa Francke",
    address: {
      street: "Franckeplatz 1, Haus 26/27",
      zip: "06110",
      city: HALLE,
    },
    hours: [{ days: MO_FR, from: "11:15", to: "14:00" }],
    url: `${BASE_URL}/mensen-in-halle/mensa-franckesche-stiftungen`,
  },
  "mensa-merseburg": {
    address: {
      street: "Eberhard-Leibnitz-Straße 2",
      zip: "06217",
      city: "Merseburg",
    },
    hours: [{ days: MO_FR, from: "11:15", to: "13:30" }],
    cafebar: {
      location: "merseburg",
      hours: [
        { days: MO_DO, from: "08:30", to: "16:00" },
        { days: FR, from: "08:30", to: "12:00" },
      ],
    },
    url: `${BASE_URL}/mensa-merseburg-mit-cafebar`,
  },
  "mensa-neuwerk": {
    address: { street: "Neuwerk 7", zip: "06108", city: HALLE },
    hours: [
      { days: MO_DO, from: "10:00", to: "14:00" },
      { days: FR, from: "10:00", to: "13:30" },
    ],
    hotFood: { from: "11:30" },
    url: `${BASE_URL}/mensen-in-halle/mensa-neuwerk`,
  },
  "mensa-tulpe": {
    address: { street: "Universitätsring 5", zip: "06108", city: HALLE },
    hours: [
      { days: MO_DO, from: "09:00", to: "16:00" },
      { days: FR, from: "09:00", to: "14:30" },
    ],
    hotFood: { from: "11:30", to: "14:30" },
    url: `${BASE_URL}/mensen-in-halle/mensa-tulpe`,
  },
  weinbergmensa: {
    address: {
      street: "Wolfgang-Langenbeck-Straße 3",
      zip: "06120",
      city: HALLE,
    },
    hours: [{ days: MO_FR, from: "11:30", to: "14:00" }],
    cafebar: {
      location: "groundFloor",
      hours: [{ days: MO_FR, from: "08:00", to: "14:30" }],
    },
    url: `${BASE_URL}/mensen-in-halle/weinbergmensa-mit-cafebar`,
  },
} satisfies Record<string, MensaInfo>;

/** Infos zur Mensa mit diesem Slug, falls gepflegt */
export function getMensaInfo(slug: string): MensaInfo | undefined {
  return (MENSA_INFO as Record<string, MensaInfo>)[slug];
}

/**
 * Anzeigename einer Mensa: `name` aus MENSA_INFO, sonst der aus der API.
 * Überall verwenden, wo Besucher den Namen sehen.
 */
export function mensaDisplayName(slug: string, apiName: string): string {
  return getMensaInfo(slug)?.name ?? apiName;
}

/** Adresse in einer Zeile: „Harz 41, 06108 Halle (Saale)“ */
export function addressLine({ address }: MensaInfo): string {
  return `${address.street}, ${address.zip} ${address.city}`;
}

/**
 * Google-Maps-Suche nach Name und Adresse (ohne Koordinaten). Der Name
 * hilft, das Gebäude statt nur der Hausnummer zu treffen.
 */
export function googleMapsUrl(name: string, info: MensaInfo): string {
  const query = `${name}, ${addressLine(info)}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
