import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Funktionen, Tasten, Tastengruppen, Tastenbelegung, Schnellkonfiguration } from '@/types/app';
import { LivingAppsService, extractRecordId, cleanFieldsForApi } from '@/services/livingAppsService';
import { FunktionenDialog } from '@/components/dialogs/FunktionenDialog';
import { FunktionenViewDialog } from '@/components/dialogs/FunktionenViewDialog';
import { TastenDialog } from '@/components/dialogs/TastenDialog';
import { TastenViewDialog } from '@/components/dialogs/TastenViewDialog';
import { TastengruppenDialog } from '@/components/dialogs/TastengruppenDialog';
import { TastengruppenViewDialog } from '@/components/dialogs/TastengruppenViewDialog';
import { TastenbelegungDialog } from '@/components/dialogs/TastenbelegungDialog';
import { TastenbelegungViewDialog } from '@/components/dialogs/TastenbelegungViewDialog';
import { SchnellkonfigurationDialog } from '@/components/dialogs/SchnellkonfigurationDialog';
import { SchnellkonfigurationViewDialog } from '@/components/dialogs/SchnellkonfigurationViewDialog';
import { BulkEditDialog } from '@/components/dialogs/BulkEditDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Pencil, Trash2, Plus, Filter, X, ArrowUpDown, ArrowUp, ArrowDown, Search, Copy } from 'lucide-react';

// Field metadata per entity for bulk edit and column filters
const FUNKTIONEN_FIELDS = [
  { key: 'funktionsname', label: 'Funktionsname', type: 'string/text' },
  { key: 'kategorie', label: 'Kategorie', type: 'lookup/select', options: [{ key: 'tv', label: 'TV' }, { key: 'stb', label: 'STB (Set-Top-Box)' }, { key: 'video', label: 'Video' }, { key: 'audio', label: 'Audio' }, { key: 'navigation', label: 'Navigation' }, { key: 'numerisch', label: 'Numerisch' }, { key: 'wiedergabe', label: 'Wiedergabe' }, { key: 'system', label: 'System' }, { key: 'sonstige', label: 'Sonstige' }] },
  { key: 'beschreibung', label: 'Beschreibung', type: 'string/textarea' },
  { key: 'befehlscode', label: 'Befehlscode', type: 'string/text' },
];
const TASTEN_FIELDS = [
  { key: 'tasten_id', label: 'Tasten-ID', type: 'string/text' },
  { key: 'tastenbeschriftung', label: 'Tastenbeschriftung', type: 'string/text' },
  { key: 'tastentyp', label: 'Tastentyp', type: 'lookup/select', options: [{ key: 'numerisch', label: 'Numerische Taste (0-9)' }, { key: 'navigation', label: 'Navigationstaste' }, { key: 'funktion', label: 'Funktionstaste' }, { key: 'medien', label: 'Mediensteuerung' }, { key: 'system', label: 'Systemtaste' }, { key: 'modus', label: 'Modustaste' }] },
  { key: 'position_zeile', label: 'Position (Zeile)', type: 'number' },
  { key: 'position_spalte', label: 'Position (Spalte)', type: 'number' },
  { key: 'farbe', label: 'Tastenfarbe', type: 'string/text' },
  { key: 'zusatzinfo', label: 'Zusatzinformationen', type: 'string/textarea' },
];
const TASTENGRUPPEN_FIELDS = [
  { key: 'gruppenname', label: 'Gruppenname', type: 'string/text' },
  { key: 'gruppenbeschreibung', label: 'Beschreibung', type: 'string/textarea' },
  { key: 'tasten_in_gruppe', label: 'Tasten in dieser Gruppe', type: 'multiplelookup/checkbox', options: [{ key: 'placeholder', label: 'Hinweis: Bitte zuerst Tasten im Tasten-Bereich anlegen' }] },
  { key: 'farbe_gruppe', label: 'Gruppenfarbe (optional)', type: 'string/text' },
];
const TASTENBELEGUNG_FIELDS = [
  { key: 'taste_ref', label: 'Taste', type: 'applookup/select', targetEntity: 'tasten', targetAppId: 'TASTEN', displayField: 'tasten_id' },
  { key: 'funktion_ref', label: 'Zugewiesene Funktion', type: 'applookup/select', targetEntity: 'funktionen', targetAppId: 'FUNKTIONEN', displayField: 'funktionsname' },
  { key: 'modus_kontext', label: 'Modus/Kontext', type: 'string/text' },
  { key: 'prioritaet', label: 'Priorität', type: 'number' },
  { key: 'notizen', label: 'Notizen', type: 'string/textarea' },
];
const SCHNELLKONFIGURATION_FIELDS = [
  { key: 'taste_auswaehlen', label: 'Welche Taste möchtest Du konfigurieren?', type: 'applookup/select', targetEntity: 'tasten', targetAppId: 'TASTEN', displayField: 'tasten_id' },
  { key: 'neue_funktion', label: 'Welche Funktion soll zugewiesen werden?', type: 'applookup/select', targetEntity: 'funktionen', targetAppId: 'FUNKTIONEN', displayField: 'funktionsname' },
  { key: 'konfiguration_modus', label: 'Für welchen Modus?', type: 'lookup/select', options: [{ key: 'standard', label: 'Standard' }, { key: 'tv_modus', label: 'TV-Modus' }, { key: 'stb_modus', label: 'STB-Modus' }, { key: 'video_modus', label: 'Video-Modus' }, { key: 'audio_modus', label: 'Audio-Modus' }] },
  { key: 'konfiguration_notiz', label: 'Notiz (optional)', type: 'string/textarea' },
];

const ENTITY_TABS = [
  { key: 'funktionen', label: 'Funktionen', pascal: 'Funktionen' },
  { key: 'tasten', label: 'Tasten', pascal: 'Tasten' },
  { key: 'tastengruppen', label: 'Tastengruppen', pascal: 'Tastengruppen' },
  { key: 'tastenbelegung', label: 'Tastenbelegung', pascal: 'Tastenbelegung' },
  { key: 'schnellkonfiguration', label: 'Schnellkonfiguration', pascal: 'Schnellkonfiguration' },
] as const;

type EntityKey = typeof ENTITY_TABS[number]['key'];

export default function AdminPage() {
  const data = useDashboardData();
  const { loading, error, fetchAll } = data;

  const [activeTab, setActiveTab] = useState<EntityKey>('funktionen');
  const [selectedIds, setSelectedIds] = useState<Record<EntityKey, Set<string>>>(() => ({
    funktionen: new Set(),
    tasten: new Set(),
    tastengruppen: new Set(),
    tastenbelegung: new Set(),
    schnellkonfiguration: new Set(),
  }));
  const [filters, setFilters] = useState<Record<EntityKey, Record<string, string>>>(() => ({
    funktionen: {},
    tasten: {},
    tastengruppen: {},
    tastenbelegung: {},
    schnellkonfiguration: {},
  }));
  const [showFilters, setShowFilters] = useState(false);
  const [dialogState, setDialogState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [createEntity, setCreateEntity] = useState<EntityKey | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<{ entity: EntityKey; ids: string[] } | null>(null);
  const [bulkEditOpen, setBulkEditOpen] = useState<EntityKey | null>(null);
  const [viewState, setViewState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [search, setSearch] = useState('');

  const getRecords = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'funktionen': return (data as any).funktionen as Funktionen[] ?? [];
      case 'tasten': return (data as any).tasten as Tasten[] ?? [];
      case 'tastengruppen': return (data as any).tastengruppen as Tastengruppen[] ?? [];
      case 'tastenbelegung': return (data as any).tastenbelegung as Tastenbelegung[] ?? [];
      case 'schnellkonfiguration': return (data as any).schnellkonfiguration as Schnellkonfiguration[] ?? [];
      default: return [];
    }
  }, [data]);

  const getLookupLists = useCallback((entity: EntityKey) => {
    const lists: Record<string, any[]> = {};
    switch (entity) {
      case 'tastenbelegung':
        lists.tastenList = (data as any).tasten ?? [];
        lists.funktionenList = (data as any).funktionen ?? [];
        break;
      case 'schnellkonfiguration':
        lists.tastenList = (data as any).tasten ?? [];
        lists.funktionenList = (data as any).funktionen ?? [];
        break;
    }
    return lists;
  }, [data]);

  const getApplookupDisplay = useCallback((entity: EntityKey, fieldKey: string, url?: unknown) => {
    if (!url) return '—';
    const id = extractRecordId(url);
    if (!id) return '—';
    const lists = getLookupLists(entity);
    void fieldKey; // ensure used for noUnusedParameters
    if (entity === 'tastenbelegung' && fieldKey === 'taste_ref') {
      const match = (lists.tastenList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.tasten_id ?? '—';
    }
    if (entity === 'tastenbelegung' && fieldKey === 'funktion_ref') {
      const match = (lists.funktionenList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.funktionsname ?? '—';
    }
    if (entity === 'schnellkonfiguration' && fieldKey === 'taste_auswaehlen') {
      const match = (lists.tastenList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.tasten_id ?? '—';
    }
    if (entity === 'schnellkonfiguration' && fieldKey === 'neue_funktion') {
      const match = (lists.funktionenList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.funktionsname ?? '—';
    }
    return String(url);
  }, [getLookupLists]);

  const getFieldMeta = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'funktionen': return FUNKTIONEN_FIELDS;
      case 'tasten': return TASTEN_FIELDS;
      case 'tastengruppen': return TASTENGRUPPEN_FIELDS;
      case 'tastenbelegung': return TASTENBELEGUNG_FIELDS;
      case 'schnellkonfiguration': return SCHNELLKONFIGURATION_FIELDS;
      default: return [];
    }
  }, []);

  const getFilteredRecords = useCallback((entity: EntityKey) => {
    const records = getRecords(entity);
    const s = search.toLowerCase();
    const searched = !s ? records : records.filter((r: any) => {
      return Object.values(r.fields).some((v: any) => {
        if (v == null) return false;
        if (Array.isArray(v)) return v.some((item: any) => typeof item === 'object' && item !== null && 'label' in item ? String((item as any).label).toLowerCase().includes(s) : String(item).toLowerCase().includes(s));
        if (typeof v === 'object' && 'label' in (v as any)) return String((v as any).label).toLowerCase().includes(s);
        return String(v).toLowerCase().includes(s);
      });
    });
    const entityFilters = filters[entity] ?? {};
    const fieldMeta = getFieldMeta(entity);
    return searched.filter((r: any) => {
      return fieldMeta.every((fm: any) => {
        const fv = entityFilters[fm.key];
        if (!fv || fv === '') return true;
        const val = r.fields?.[fm.key];
        if (fm.type === 'bool') {
          if (fv === 'true') return val === true;
          if (fv === 'false') return val !== true;
          return true;
        }
        if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
          const label = val && typeof val === 'object' && 'label' in val ? val.label : '';
          return String(label).toLowerCase().includes(fv.toLowerCase());
        }
        if (fm.type.includes('multiplelookup')) {
          if (!Array.isArray(val)) return false;
          return val.some((item: any) => String(item?.label ?? '').toLowerCase().includes(fv.toLowerCase()));
        }
        if (fm.type.includes('applookup')) {
          const display = getApplookupDisplay(entity, fm.key, val);
          return String(display).toLowerCase().includes(fv.toLowerCase());
        }
        return String(val ?? '').toLowerCase().includes(fv.toLowerCase());
      });
    });
  }, [getRecords, filters, getFieldMeta, getApplookupDisplay, search]);

  function toggleSort(key: string) {
    if (sortKey === key) {
      if (sortDir === 'asc') setSortDir('desc');
      else { setSortKey(''); setSortDir('asc'); }
    } else { setSortKey(key); setSortDir('asc'); }
  }

  function sortRecords<T extends { fields: Record<string, any> }>(recs: T[]): T[] {
    if (!sortKey) return recs;
    return [...recs].sort((a, b) => {
      let va: any = a.fields[sortKey], vb: any = b.fields[sortKey];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'object' && 'label' in va) va = va.label;
      if (typeof vb === 'object' && 'label' in vb) vb = vb.label;
      if (typeof va === 'number' && typeof vb === 'number') return sortDir === 'asc' ? va - vb : vb - va;
      return sortDir === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
  }

  const toggleSelect = useCallback((entity: EntityKey, id: string) => {
    setSelectedIds(prev => {
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (next[entity].has(id)) next[entity].delete(id);
      else next[entity].add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback((entity: EntityKey) => {
    const filtered = getFilteredRecords(entity);
    setSelectedIds(prev => {
      const allSelected = filtered.every((r: any) => prev[entity].has(r.record_id));
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (allSelected) {
        filtered.forEach((r: any) => next[entity].delete(r.record_id));
      } else {
        filtered.forEach((r: any) => next[entity].add(r.record_id));
      }
      return next;
    });
  }, [getFilteredRecords]);

  const clearSelection = useCallback((entity: EntityKey) => {
    setSelectedIds(prev => ({ ...prev, [entity]: new Set() }));
  }, []);

  const getServiceMethods = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'funktionen': return {
        create: (fields: any) => LivingAppsService.createFunktionenEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateFunktionenEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteFunktionenEntry(id),
      };
      case 'tasten': return {
        create: (fields: any) => LivingAppsService.createTastenEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateTastenEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteTastenEntry(id),
      };
      case 'tastengruppen': return {
        create: (fields: any) => LivingAppsService.createTastengruppenEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateTastengruppenEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteTastengruppenEntry(id),
      };
      case 'tastenbelegung': return {
        create: (fields: any) => LivingAppsService.createTastenbelegungEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateTastenbelegungEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteTastenbelegungEntry(id),
      };
      case 'schnellkonfiguration': return {
        create: (fields: any) => LivingAppsService.createSchnellkonfigurationEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateSchnellkonfigurationEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteSchnellkonfigurationEntry(id),
      };
      default: return null;
    }
  }, []);

  async function handleCreate(entity: EntityKey, fields: any) {
    const svc = getServiceMethods(entity);
    if (!svc) return;
    await svc.create(fields);
    fetchAll();
    setCreateEntity(null);
  }

  async function handleUpdate(fields: any) {
    if (!dialogState) return;
    const svc = getServiceMethods(dialogState.entity);
    if (!svc) return;
    await svc.update(dialogState.record.record_id, fields);
    fetchAll();
    setDialogState(null);
  }

  async function handleBulkDelete() {
    if (!deleteTargets) return;
    const svc = getServiceMethods(deleteTargets.entity);
    if (!svc) return;
    setBulkLoading(true);
    try {
      for (const id of deleteTargets.ids) {
        await svc.remove(id);
      }
      clearSelection(deleteTargets.entity);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setDeleteTargets(null);
    }
  }

  async function handleBulkClone() {
    const svc = getServiceMethods(activeTab);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const records = getRecords(activeTab);
      const ids = Array.from(selectedIds[activeTab]);
      for (const id of ids) {
        const rec = records.find((r: any) => r.record_id === id);
        if (!rec) continue;
        const clean = cleanFieldsForApi(rec.fields, activeTab);
        await svc.create(clean as any);
      }
      clearSelection(activeTab);
      fetchAll();
    } finally {
      setBulkLoading(false);
    }
  }

  async function handleBulkEdit(fieldKey: string, value: any) {
    if (!bulkEditOpen) return;
    const svc = getServiceMethods(bulkEditOpen);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const ids = Array.from(selectedIds[bulkEditOpen]);
      for (const id of ids) {
        await svc.update(id, { [fieldKey]: value });
      }
      clearSelection(bulkEditOpen);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setBulkEditOpen(null);
    }
  }

  function updateFilter(entity: EntityKey, fieldKey: string, value: string) {
    setFilters(prev => ({
      ...prev,
      [entity]: { ...prev[entity], [fieldKey]: value },
    }));
  }

  function clearEntityFilters(entity: EntityKey) {
    setFilters(prev => ({ ...prev, [entity]: {} }));
  }

  const activeFilterCount = useMemo(() => {
    const f = filters[activeTab] ?? {};
    return Object.values(f).filter(v => v && v !== '').length;
  }, [filters, activeTab]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <p className="text-destructive">{error.message}</p>
        <Button onClick={fetchAll}>Erneut versuchen</Button>
      </div>
    );
  }

  const filtered = getFilteredRecords(activeTab);
  const sel = selectedIds[activeTab];
  const allFiltered = filtered.every((r: any) => sel.has(r.record_id)) && filtered.length > 0;
  const fieldMeta = getFieldMeta(activeTab);

  return (
    <PageShell
      title="Verwaltung"
      subtitle="Alle Daten verwalten"
      action={
        <Button onClick={() => setCreateEntity(activeTab)} className="shrink-0">
          <Plus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="flex gap-2 flex-wrap">
        {ENTITY_TABS.map(tab => {
          const count = getRecords(tab.key).length;
          return (
            <button
              key={tab.key}
              onClick={() => { setActiveTab(tab.key); setSearch(''); setSortKey(''); setSortDir('asc'); fetchAll(); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                activeTab === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {tab.label}
              <Badge variant="secondary" className="ml-1 text-xs">{count}</Badge>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Suchen..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowFilters(f => !f)} className="gap-2">
            <Filter className="h-4 w-4" />
            Filtern
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-1">{activeFilterCount}</Badge>
            )}
          </Button>
          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" onClick={() => clearEntityFilters(activeTab)}>
              Filter zurücksetzen
            </Button>
          )}
        </div>
        {sel.size > 0 && (
          <div className="flex items-center gap-2 bg-muted/60 rounded-lg px-3 py-1.5">
            <span className="text-sm font-medium">{sel.size} ausgewählt</span>
            <Button variant="outline" size="sm" onClick={() => setBulkEditOpen(activeTab)}>
              <Pencil className="h-3.5 w-3.5 mr-1" /> Feld bearbeiten
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkClone()}>
              <Copy className="h-3.5 w-3.5 mr-1" /> Kopieren
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setDeleteTargets({ entity: activeTab, ids: Array.from(sel) })}>
              <Trash2 className="h-3.5 w-3.5 mr-1" /> Ausgewählte löschen
            </Button>
            <Button variant="ghost" size="sm" onClick={() => clearSelection(activeTab)}>
              <X className="h-3.5 w-3.5 mr-1" /> Auswahl aufheben
            </Button>
          </div>
        )}
      </div>

      {showFilters && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 p-4 rounded-lg border bg-muted/30">
          {fieldMeta.map((fm: any) => (
            <div key={fm.key} className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">{fm.label}</label>
              {fm.type === 'bool' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    <SelectItem value="true">Ja</SelectItem>
                    <SelectItem value="false">Nein</SelectItem>
                  </SelectContent>
                </Select>
              ) : fm.type === 'lookup/select' || fm.type === 'lookup/radio' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    {fm.options?.map((o: any) => (
                      <SelectItem key={o.key} value={o.label}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  className="h-8 text-xs"
                  placeholder="Filtern..."
                  value={filters[activeTab]?.[fm.key] ?? ''}
                  onChange={e => updateFilter(activeTab, fm.key, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
      )}

      <div className="rounded-lg border bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={allFiltered}
                  onCheckedChange={() => toggleSelectAll(activeTab)}
                />
              </TableHead>
              {fieldMeta.map((fm: any) => (
                <TableHead key={fm.key} className="cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort(fm.key)}>
                  <span className="inline-flex items-center gap-1">
                    {fm.label}
                    {sortKey === fm.key ? (sortDir === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />) : <ArrowUpDown size={14} className="opacity-30" />}
                  </span>
                </TableHead>
              ))}
              <TableHead className="w-24">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortRecords(filtered).map((record: any) => (
              <TableRow key={record.record_id} className={`transition-colors cursor-pointer ${sel.has(record.record_id) ? "bg-primary/5" : "hover:bg-muted/50"}`} onClick={(e) => { if ((e.target as HTMLElement).closest('button, [role="checkbox"]')) return; setViewState({ entity: activeTab, record }); }}>
                <TableCell>
                  <Checkbox
                    checked={sel.has(record.record_id)}
                    onCheckedChange={() => toggleSelect(activeTab, record.record_id)}
                  />
                </TableCell>
                {fieldMeta.map((fm: any) => {
                  const val = record.fields?.[fm.key];
                  if (fm.type === 'bool') {
                    return (
                      <TableCell key={fm.key}>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                          val ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                        }`}>
                          {val ? 'Ja' : 'Nein'}
                        </span>
                      </TableCell>
                    );
                  }
                  if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
                    return <TableCell key={fm.key}><Badge variant="secondary">{val?.label ?? '—'}</Badge></TableCell>;
                  }
                  if (fm.type.includes('multiplelookup')) {
                    return <TableCell key={fm.key}>{Array.isArray(val) ? val.map((v: any) => v?.label ?? v).join(', ') : '—'}</TableCell>;
                  }
                  if (fm.type.includes('applookup')) {
                    return <TableCell key={fm.key}>{getApplookupDisplay(activeTab, fm.key, val)}</TableCell>;
                  }
                  if (fm.type.includes('date')) {
                    return <TableCell key={fm.key}>{val ?? '—'}</TableCell>;
                  }
                  if (fm.type.startsWith('file')) {
                    return (
                      <TableCell key={fm.key}>
                        {val ? (
                          <div className="relative h-8 w-8 rounded bg-muted overflow-hidden">
                            <img src={val} alt="" className="h-full w-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                          </div>
                        ) : '—'}
                      </TableCell>
                    );
                  }
                  if (fm.type === 'string/textarea') {
                    return <TableCell key={fm.key} className="max-w-xs"><span className="truncate block">{val ?? '—'}</span></TableCell>;
                  }
                  if (fm.type === 'geo') {
                    return (
                      <TableCell key={fm.key} className="max-w-[200px]">
                        <span className="truncate block" title={val ? `${val.lat}, ${val.long}` : undefined}>
                          {val?.info ?? (val ? `${val.lat?.toFixed(4)}, ${val.long?.toFixed(4)}` : '—')}
                        </span>
                      </TableCell>
                    );
                  }
                  return <TableCell key={fm.key}>{val ?? '—'}</TableCell>;
                })}
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setDialogState({ entity: activeTab, record })}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTargets({ entity: activeTab, ids: [record.record_id] })}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={fieldMeta.length + 2} className="text-center py-16 text-muted-foreground">
                  Keine Ergebnisse gefunden.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {(createEntity === 'funktionen' || dialogState?.entity === 'funktionen') && (
        <FunktionenDialog
          open={createEntity === 'funktionen' || dialogState?.entity === 'funktionen'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'funktionen' ? handleUpdate : (fields: any) => handleCreate('funktionen', fields)}
          defaultValues={dialogState?.entity === 'funktionen' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['Funktionen']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Funktionen']}
        />
      )}
      {(createEntity === 'tasten' || dialogState?.entity === 'tasten') && (
        <TastenDialog
          open={createEntity === 'tasten' || dialogState?.entity === 'tasten'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'tasten' ? handleUpdate : (fields: any) => handleCreate('tasten', fields)}
          defaultValues={dialogState?.entity === 'tasten' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['Tasten']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Tasten']}
        />
      )}
      {(createEntity === 'tastengruppen' || dialogState?.entity === 'tastengruppen') && (
        <TastengruppenDialog
          open={createEntity === 'tastengruppen' || dialogState?.entity === 'tastengruppen'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'tastengruppen' ? handleUpdate : (fields: any) => handleCreate('tastengruppen', fields)}
          defaultValues={dialogState?.entity === 'tastengruppen' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['Tastengruppen']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Tastengruppen']}
        />
      )}
      {(createEntity === 'tastenbelegung' || dialogState?.entity === 'tastenbelegung') && (
        <TastenbelegungDialog
          open={createEntity === 'tastenbelegung' || dialogState?.entity === 'tastenbelegung'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'tastenbelegung' ? handleUpdate : (fields: any) => handleCreate('tastenbelegung', fields)}
          defaultValues={dialogState?.entity === 'tastenbelegung' ? dialogState.record?.fields : undefined}
          tastenList={(data as any).tasten ?? []}
          funktionenList={(data as any).funktionen ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['Tastenbelegung']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Tastenbelegung']}
        />
      )}
      {(createEntity === 'schnellkonfiguration' || dialogState?.entity === 'schnellkonfiguration') && (
        <SchnellkonfigurationDialog
          open={createEntity === 'schnellkonfiguration' || dialogState?.entity === 'schnellkonfiguration'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'schnellkonfiguration' ? handleUpdate : (fields: any) => handleCreate('schnellkonfiguration', fields)}
          defaultValues={dialogState?.entity === 'schnellkonfiguration' ? dialogState.record?.fields : undefined}
          tastenList={(data as any).tasten ?? []}
          funktionenList={(data as any).funktionen ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['Schnellkonfiguration']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Schnellkonfiguration']}
        />
      )}
      {viewState?.entity === 'funktionen' && (
        <FunktionenViewDialog
          open={viewState?.entity === 'funktionen'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'funktionen', record: r }); }}
        />
      )}
      {viewState?.entity === 'tasten' && (
        <TastenViewDialog
          open={viewState?.entity === 'tasten'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'tasten', record: r }); }}
        />
      )}
      {viewState?.entity === 'tastengruppen' && (
        <TastengruppenViewDialog
          open={viewState?.entity === 'tastengruppen'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'tastengruppen', record: r }); }}
        />
      )}
      {viewState?.entity === 'tastenbelegung' && (
        <TastenbelegungViewDialog
          open={viewState?.entity === 'tastenbelegung'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'tastenbelegung', record: r }); }}
          tastenList={(data as any).tasten ?? []}
          funktionenList={(data as any).funktionen ?? []}
        />
      )}
      {viewState?.entity === 'schnellkonfiguration' && (
        <SchnellkonfigurationViewDialog
          open={viewState?.entity === 'schnellkonfiguration'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'schnellkonfiguration', record: r }); }}
          tastenList={(data as any).tasten ?? []}
          funktionenList={(data as any).funktionen ?? []}
        />
      )}

      <BulkEditDialog
        open={!!bulkEditOpen}
        onClose={() => setBulkEditOpen(null)}
        onApply={handleBulkEdit}
        fields={bulkEditOpen ? getFieldMeta(bulkEditOpen) : []}
        selectedCount={bulkEditOpen ? selectedIds[bulkEditOpen].size : 0}
        loading={bulkLoading}
        lookupLists={bulkEditOpen ? getLookupLists(bulkEditOpen) : {}}
      />

      <ConfirmDialog
        open={!!deleteTargets}
        onClose={() => setDeleteTargets(null)}
        onConfirm={handleBulkDelete}
        title="Ausgewählte löschen"
        description={`Sollen ${deleteTargets?.ids.length ?? 0} Einträge wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden.`}
      />
    </PageShell>
  );
}