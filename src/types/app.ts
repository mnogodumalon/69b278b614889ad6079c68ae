// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Funktionen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    funktionsname?: string;
    kategorie?: LookupValue;
    beschreibung?: string;
    befehlscode?: string;
  };
}

export interface Tasten {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    tasten_id?: string;
    tastenbeschriftung?: string;
    tastentyp?: LookupValue;
    position_zeile?: number;
    position_spalte?: number;
    farbe?: string;
    zusatzinfo?: string;
  };
}

export interface Tastengruppen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    gruppenname?: string;
    gruppenbeschreibung?: string;
    tasten_in_gruppe?: LookupValue[];
    farbe_gruppe?: string;
  };
}

export interface Tastenbelegung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    taste_ref?: string; // applookup -> URL zu 'Tasten' Record
    funktion_ref?: string; // applookup -> URL zu 'Funktionen' Record
    modus_kontext?: string;
    prioritaet?: number;
    notizen?: string;
  };
}

export interface Schnellkonfiguration {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    taste_auswaehlen?: string; // applookup -> URL zu 'Tasten' Record
    neue_funktion?: string; // applookup -> URL zu 'Funktionen' Record
    konfiguration_modus?: LookupValue;
    konfiguration_notiz?: string;
  };
}

export const APP_IDS = {
  FUNKTIONEN: '69b2788f35ace238a39571ae',
  TASTEN: '69b2789673b82a2352cfa81d',
  TASTENGRUPPEN: '69b27896f1e8c8afdc04abb0',
  TASTENBELEGUNG: '69b27897ddbaad58ee876897',
  SCHNELLKONFIGURATION: '69b27898c0e4a1cfecec2cb4',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  funktionen: {
    kategorie: [{ key: "tv", label: "TV" }, { key: "stb", label: "STB (Set-Top-Box)" }, { key: "video", label: "Video" }, { key: "audio", label: "Audio" }, { key: "navigation", label: "Navigation" }, { key: "numerisch", label: "Numerisch" }, { key: "wiedergabe", label: "Wiedergabe" }, { key: "system", label: "System" }, { key: "sonstige", label: "Sonstige" }],
  },
  tasten: {
    tastentyp: [{ key: "numerisch", label: "Numerische Taste (0-9)" }, { key: "navigation", label: "Navigationstaste" }, { key: "funktion", label: "Funktionstaste" }, { key: "medien", label: "Mediensteuerung" }, { key: "system", label: "Systemtaste" }, { key: "modus", label: "Modustaste" }],
  },
  tastengruppen: {
    tasten_in_gruppe: [{ key: "placeholder", label: "Hinweis: Bitte zuerst Tasten im Tasten-Bereich anlegen" }],
  },
  schnellkonfiguration: {
    konfiguration_modus: [{ key: "standard", label: "Standard" }, { key: "tv_modus", label: "TV-Modus" }, { key: "stb_modus", label: "STB-Modus" }, { key: "video_modus", label: "Video-Modus" }, { key: "audio_modus", label: "Audio-Modus" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'funktionen': {
    'funktionsname': 'string/text',
    'kategorie': 'lookup/select',
    'beschreibung': 'string/textarea',
    'befehlscode': 'string/text',
  },
  'tasten': {
    'tasten_id': 'string/text',
    'tastenbeschriftung': 'string/text',
    'tastentyp': 'lookup/select',
    'position_zeile': 'number',
    'position_spalte': 'number',
    'farbe': 'string/text',
    'zusatzinfo': 'string/textarea',
  },
  'tastengruppen': {
    'gruppenname': 'string/text',
    'gruppenbeschreibung': 'string/textarea',
    'tasten_in_gruppe': 'multiplelookup/checkbox',
    'farbe_gruppe': 'string/text',
  },
  'tastenbelegung': {
    'taste_ref': 'applookup/select',
    'funktion_ref': 'applookup/select',
    'modus_kontext': 'string/text',
    'prioritaet': 'number',
    'notizen': 'string/textarea',
  },
  'schnellkonfiguration': {
    'taste_auswaehlen': 'applookup/select',
    'neue_funktion': 'applookup/select',
    'konfiguration_modus': 'lookup/select',
    'konfiguration_notiz': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateFunktionen = StripLookup<Funktionen['fields']>;
export type CreateTasten = StripLookup<Tasten['fields']>;
export type CreateTastengruppen = StripLookup<Tastengruppen['fields']>;
export type CreateTastenbelegung = StripLookup<Tastenbelegung['fields']>;
export type CreateSchnellkonfiguration = StripLookup<Schnellkonfiguration['fields']>;