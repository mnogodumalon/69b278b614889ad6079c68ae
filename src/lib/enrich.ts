import type { EnrichedSchnellkonfiguration, EnrichedTastenbelegung } from '@/types/enriched';
import type { Funktionen, Schnellkonfiguration, Tasten, Tastenbelegung } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface TastenbelegungMaps {
  tastenMap: Map<string, Tasten>;
  funktionenMap: Map<string, Funktionen>;
}

export function enrichTastenbelegung(
  tastenbelegung: Tastenbelegung[],
  maps: TastenbelegungMaps
): EnrichedTastenbelegung[] {
  return tastenbelegung.map(r => ({
    ...r,
    taste_refName: resolveDisplay(r.fields.taste_ref, maps.tastenMap, 'tasten_id'),
    funktion_refName: resolveDisplay(r.fields.funktion_ref, maps.funktionenMap, 'funktionsname'),
  }));
}

interface SchnellkonfigurationMaps {
  tastenMap: Map<string, Tasten>;
  funktionenMap: Map<string, Funktionen>;
}

export function enrichSchnellkonfiguration(
  schnellkonfiguration: Schnellkonfiguration[],
  maps: SchnellkonfigurationMaps
): EnrichedSchnellkonfiguration[] {
  return schnellkonfiguration.map(r => ({
    ...r,
    taste_auswaehlenName: resolveDisplay(r.fields.taste_auswaehlen, maps.tastenMap, 'tasten_id'),
    neue_funktionName: resolveDisplay(r.fields.neue_funktion, maps.funktionenMap, 'funktionsname'),
  }));
}
