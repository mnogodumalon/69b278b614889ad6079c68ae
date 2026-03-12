import type { Schnellkonfiguration, Tastenbelegung } from './app';

export type EnrichedTastenbelegung = Tastenbelegung & {
  taste_refName: string;
  funktion_refName: string;
};

export type EnrichedSchnellkonfiguration = Schnellkonfiguration & {
  taste_auswaehlenName: string;
  neue_funktionName: string;
};
