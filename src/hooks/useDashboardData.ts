import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Funktionen, Tasten, Tastengruppen, Tastenbelegung, Schnellkonfiguration } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [funktionen, setFunktionen] = useState<Funktionen[]>([]);
  const [tasten, setTasten] = useState<Tasten[]>([]);
  const [tastengruppen, setTastengruppen] = useState<Tastengruppen[]>([]);
  const [tastenbelegung, setTastenbelegung] = useState<Tastenbelegung[]>([]);
  const [schnellkonfiguration, setSchnellkonfiguration] = useState<Schnellkonfiguration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [funktionenData, tastenData, tastengruppenData, tastenbelegungData, schnellkonfigurationData] = await Promise.all([
        LivingAppsService.getFunktionen(),
        LivingAppsService.getTasten(),
        LivingAppsService.getTastengruppen(),
        LivingAppsService.getTastenbelegung(),
        LivingAppsService.getSchnellkonfiguration(),
      ]);
      setFunktionen(funktionenData);
      setTasten(tastenData);
      setTastengruppen(tastengruppenData);
      setTastenbelegung(tastenbelegungData);
      setSchnellkonfiguration(schnellkonfigurationData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const funktionenMap = useMemo(() => {
    const m = new Map<string, Funktionen>();
    funktionen.forEach(r => m.set(r.record_id, r));
    return m;
  }, [funktionen]);

  const tastenMap = useMemo(() => {
    const m = new Map<string, Tasten>();
    tasten.forEach(r => m.set(r.record_id, r));
    return m;
  }, [tasten]);

  return { funktionen, setFunktionen, tasten, setTasten, tastengruppen, setTastengruppen, tastenbelegung, setTastenbelegung, schnellkonfiguration, setSchnellkonfiguration, loading, error, fetchAll, funktionenMap, tastenMap };
}