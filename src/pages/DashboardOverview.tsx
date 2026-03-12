import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichTastenbelegung } from '@/lib/enrich';
import type { Tasten, Tastenbelegung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Plus, Trash2, Zap, Grid3x3, List, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { TastenDialog } from '@/components/dialogs/TastenDialog';
import { TastenbelegungDialog } from '@/components/dialogs/TastenbelegungDialog';
import { AI_PHOTO_SCAN } from '@/config/ai-features';

// Color map for button types
const TASTENTYP_COLORS: Record<string, string> = {
  numerisch: 'bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-400 hover:bg-blue-500/20',
  navigation: 'bg-violet-500/10 border-violet-500/30 text-violet-700 dark:text-violet-400 hover:bg-violet-500/20',
  funktion: 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400 hover:bg-amber-500/20',
  medien: 'bg-green-500/10 border-green-500/30 text-green-700 dark:text-green-400 hover:bg-green-500/20',
  system: 'bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-400 hover:bg-red-500/20',
  modus: 'bg-orange-500/10 border-orange-500/30 text-orange-700 dark:text-orange-400 hover:bg-orange-500/20',
};

const DEFAULT_BTN_COLOR = 'bg-muted/40 border-border text-foreground hover:bg-muted/70';

function getButtonColor(taste: Tasten | undefined): string {
  if (!taste) return DEFAULT_BTN_COLOR;
  if (taste.fields.farbe) {
    // If user set a CSS color, try using it
    return DEFAULT_BTN_COLOR;
  }
  const typ = taste.fields.tastentyp?.key ?? '';
  return TASTENTYP_COLORS[typ] ?? DEFAULT_BTN_COLOR;
}

type ViewMode = 'grid' | 'list';

export default function DashboardOverview() {
  const {
    funktionen, tasten, tastenbelegung, tastengruppen,
    funktionenMap, tastenMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedBelegung = enrichTastenbelegung(tastenbelegung, { tastenMap, funktionenMap });

  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [selectedTaste, setSelectedTaste] = useState<Tasten | null>(null);
  const [deleteTargetTaste, setDeleteTargetTaste] = useState<Tasten | null>(null);
  const [deleteTargetBelegung, setDeleteTargetBelegung] = useState<Tastenbelegung | null>(null);
  const [tastenDialogOpen, setTastenDialogOpen] = useState(false);
  const [editTaste, setEditTaste] = useState<Tasten | null>(null);
  const [belegungDialogOpen, setBelegungDialogOpen] = useState(false);
  const [editBelegung, setEditBelegung] = useState<Tastenbelegung | null>(null);
  const [selectedTasteForBelegung, setSelectedTasteForBelegung] = useState<string | null>(null);

  // Build grid layout from tasten positions
  const gridLayout = useMemo(() => {
    if (!tasten.length) return { grid: [], maxRow: 0, maxCol: 0 };
    const positioned = tasten.filter(t => t.fields.position_zeile != null && t.fields.position_spalte != null);
    if (!positioned.length) return { grid: [], maxRow: 0, maxCol: 0 };
    const maxRow = Math.max(...positioned.map(t => t.fields.position_zeile!));
    const maxCol = Math.max(...positioned.map(t => t.fields.position_spalte!));
    // Build 2D map
    const cellMap = new Map<string, Tasten>();
    positioned.forEach(t => {
      cellMap.set(`${t.fields.position_zeile}-${t.fields.position_spalte}`, t);
    });
    return { cellMap, maxRow, maxCol };
  }, [tasten]);

  // Map taste_id -> assigned belegung entries
  const belegungByTaste = useMemo(() => {
    const m = new Map<string, typeof enrichedBelegung>();
    enrichedBelegung.forEach(b => {
      const id = extractRecordId(b.fields.taste_ref);
      if (!id) return;
      if (!m.has(id)) m.set(id, []);
      m.get(id)!.push(b);
    });
    return m;
  }, [enrichedBelegung]);

  // Stats
  const assignedTastenCount = useMemo(() => {
    const ids = new Set<string>();
    enrichedBelegung.forEach(b => {
      const id = extractRecordId(b.fields.taste_ref);
      if (id) ids.add(id);
    });
    return ids.size;
  }, [enrichedBelegung]);

  const kategorienCount = useMemo(() => {
    const kat = new Set(funktionen.map(f => f.fields.kategorie?.key).filter(Boolean));
    return kat.size;
  }, [funktionen]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const unpositionedTasten = tasten.filter(t => t.fields.position_zeile == null || t.fields.position_spalte == null);
  const hasGrid = gridLayout.maxRow > 0 && gridLayout.maxCol > 0;

  async function handleDeleteTaste() {
    if (!deleteTargetTaste) return;
    await LivingAppsService.deleteTastenEntry(deleteTargetTaste.record_id);
    setDeleteTargetTaste(null);
    setSelectedTaste(null);
    fetchAll();
  }

  async function handleDeleteBelegung() {
    if (!deleteTargetBelegung) return;
    await LivingAppsService.deleteTastenbelegungEntry(deleteTargetBelegung.record_id);
    setDeleteTargetBelegung(null);
    fetchAll();
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Fernbedienung</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Tasten konfigurieren und Funktionen zuweisen</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border bg-muted/30 p-0.5">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-background shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <Grid3x3 size={15} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-background shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            >
              <List size={15} />
            </button>
          </div>
          <Button size="sm" onClick={() => { setEditTaste(null); setTastenDialogOpen(true); }}>
            <Plus size={14} className="mr-1" /> Taste hinzufügen
          </Button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Tasten"
          value={String(tasten.length)}
          description="Konfiguriert"
          icon={<Zap size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Funktionen"
          value={String(funktionen.length)}
          description={`${kategorienCount} Kategorien`}
          icon={<Grid3x3 size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Belegungen"
          value={String(tastenbelegung.length)}
          description={`${assignedTastenCount} Tasten belegt`}
          icon={<List size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Gruppen"
          value={String(tastengruppen.length)}
          description="Tastengruppen"
          icon={<Info size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Main Area */}
      {viewMode === 'grid' ? (
        <div className="space-y-4">
          {/* Visual Remote Grid */}
          {hasGrid ? (
            <div className="rounded-2xl border bg-card p-4 lg:p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-foreground">Tastenlayout</h2>
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {Object.entries(TASTENTYP_COLORS).map(([key, cls]) => (
                    <span key={key} className={`inline-flex items-center px-2 py-0.5 rounded-full border text-xs font-medium ${cls}`}>
                      {key === 'numerisch' ? 'Numerisch' :
                       key === 'navigation' ? 'Navigation' :
                       key === 'funktion' ? 'Funktion' :
                       key === 'medien' ? 'Medien' :
                       key === 'system' ? 'System' :
                       key === 'modus' ? 'Modus' : key}
                    </span>
                  ))}
                </div>
              </div>
              <div
                className="grid gap-2"
                style={{ gridTemplateColumns: `repeat(${gridLayout.maxCol}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: gridLayout.maxRow! }, (_, rowIdx) =>
                  Array.from({ length: gridLayout.maxCol! }, (_, colIdx) => {
                    const taste = gridLayout.cellMap?.get(`${rowIdx + 1}-${colIdx + 1}`);
                    const belegungen = taste ? (belegungByTaste.get(taste.record_id) ?? []) : [];
                    const isSelected = selectedTaste?.record_id === taste?.record_id;
                    return (
                      <div
                        key={`${rowIdx}-${colIdx}`}
                        className={`
                          relative aspect-square min-h-[52px] rounded-xl border-2 transition-all cursor-pointer
                          flex flex-col items-center justify-center p-1 text-center
                          ${taste
                            ? `${getButtonColor(taste)} ${isSelected ? 'ring-2 ring-primary ring-offset-1 scale-95' : 'hover:scale-95'}`
                            : 'border-dashed border-muted/40 hover:border-muted hover:bg-muted/20'
                          }
                        `}
                        onClick={() => {
                          if (taste) {
                            setSelectedTaste(isSelected ? null : taste);
                          } else {
                            setEditTaste(null);
                            setTastenDialogOpen(true);
                          }
                        }}
                        title={taste ? `${taste.fields.tastenbeschriftung || taste.fields.tasten_id || ''}` : 'Leeres Feld'}
                      >
                        {taste ? (
                          <>
                            <span className="text-xs font-bold leading-tight truncate w-full text-center">
                              {taste.fields.tastenbeschriftung || taste.fields.tasten_id || '?'}
                            </span>
                            {belegungen.length > 0 && (
                              <span className="text-[9px] leading-tight text-current opacity-70 truncate w-full text-center mt-0.5">
                                {belegungen[0].funktion_refName || ''}
                              </span>
                            )}
                            {belegungen.length > 1 && (
                              <span className="absolute top-0.5 right-0.5 text-[8px] bg-primary text-primary-foreground rounded-full w-3.5 h-3.5 flex items-center justify-center font-bold">
                                {belegungen.length}
                              </span>
                            )}
                          </>
                        ) : (
                          <Plus size={12} className="text-muted-foreground/40" />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-dashed border-muted/50 p-10 text-center">
              <Grid3x3 size={32} className="mx-auto text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground font-medium">Noch keine positionierten Tasten</p>
              <p className="text-sm text-muted-foreground/70 mt-1 mb-4">Erstelle Tasten mit Position (Zeile/Spalte) für das visuelle Layout</p>
              <Button size="sm" onClick={() => { setEditTaste(null); setTastenDialogOpen(true); }}>
                <Plus size={14} className="mr-1" /> Erste Taste erstellen
              </Button>
            </div>
          )}

          {/* Selected taste detail panel */}
          {selectedTaste && (
            <div className="rounded-2xl border bg-card p-4 lg:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-foreground">
                      {selectedTaste.fields.tastenbeschriftung || selectedTaste.fields.tasten_id || 'Taste'}
                    </h2>
                    {selectedTaste.fields.tastentyp && (
                      <Badge variant="secondary" className="text-xs">
                        {selectedTaste.fields.tastentyp.label}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    ID: {selectedTaste.fields.tasten_id || '—'}
                    {selectedTaste.fields.position_zeile != null && (
                      <span className="ml-3">Pos: Zeile {selectedTaste.fields.position_zeile}, Spalte {selectedTaste.fields.position_spalte}</span>
                    )}
                  </p>
                  {selectedTaste.fields.zusatzinfo && (
                    <p className="text-sm text-muted-foreground mt-1">{selectedTaste.fields.zusatzinfo}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditBelegung(null);
                      setSelectedTasteForBelegung(selectedTaste.record_id);
                      setBelegungDialogOpen(true);
                    }}
                  >
                    <Plus size={14} className="mr-1" /> Belegung
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => { setEditTaste(selectedTaste); setTastenDialogOpen(true); }}
                  >
                    Bearbeiten
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setDeleteTargetTaste(selectedTaste)}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>

              {/* Belegungen für diese Taste */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-2">Zugewiesene Funktionen</h3>
                {(belegungByTaste.get(selectedTaste.record_id) ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">Keine Belegungen vorhanden</p>
                ) : (
                  <div className="space-y-2">
                    {(belegungByTaste.get(selectedTaste.record_id) ?? []).map(b => (
                      <div
                        key={b.record_id}
                        className="flex items-center justify-between p-3 rounded-xl bg-muted/40 hover:bg-muted/60 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-sm text-foreground">{b.funktion_refName || '—'}</div>
                          <div className="text-xs text-muted-foreground">
                            {b.fields.modus_kontext && <span>Modus: {b.fields.modus_kontext}</span>}
                            {b.fields.prioritaet != null && <span className="ml-2">Priorität: {b.fields.prioritaet}</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0 ml-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-xs"
                            onClick={() => {
                              setEditBelegung(b);
                              setSelectedTasteForBelegung(null);
                              setBelegungDialogOpen(true);
                            }}
                          >
                            Bearbeiten
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-destructive hover:text-destructive"
                            onClick={() => setDeleteTargetBelegung(b)}
                          >
                            <Trash2 size={13} />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Unpositioned buttons */}
          {unpositionedTasten.length > 0 && (
            <div className="rounded-2xl border bg-card p-4 lg:p-6">
              <h2 className="font-semibold text-foreground mb-3">Tasten ohne Position ({unpositionedTasten.length})</h2>
              <div className="flex flex-wrap gap-2">
                {unpositionedTasten.map(taste => {
                  const belegungen = belegungByTaste.get(taste.record_id) ?? [];
                  const isSelected = selectedTaste?.record_id === taste.record_id;
                  return (
                    <button
                      key={taste.record_id}
                      onClick={() => setSelectedTaste(isSelected ? null : taste)}
                      className={`
                        inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-sm font-medium transition-all
                        ${getButtonColor(taste)} ${isSelected ? 'ring-2 ring-primary ring-offset-1' : ''}
                      `}
                    >
                      {taste.fields.tastenbeschriftung || taste.fields.tasten_id || '?'}
                      {belegungen.length > 0 && (
                        <span className="text-[10px] bg-primary/20 text-primary rounded-full px-1.5 py-0">{belegungen.length}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* List view */
        <div className="rounded-2xl border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b bg-muted/20 flex items-center justify-between">
            <h2 className="font-semibold text-foreground">Alle Tasten & Belegungen</h2>
            <span className="text-sm text-muted-foreground">{tasten.length} Tasten</span>
          </div>
          {tasten.length === 0 ? (
            <div className="p-10 text-center text-muted-foreground">
              <p>Noch keine Tasten vorhanden</p>
            </div>
          ) : (
            <div className="divide-y">
              {tasten.map(taste => {
                const belegungen = belegungByTaste.get(taste.record_id) ?? [];
                return (
                  <div key={taste.record_id} className="p-4 hover:bg-muted/20 transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center shrink-0 text-xs font-bold ${getButtonColor(taste)}`}
                        >
                          {(taste.fields.tastenbeschriftung || taste.fields.tasten_id || '?').slice(0, 3)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-foreground flex items-center gap-2">
                            {taste.fields.tastenbeschriftung || taste.fields.tasten_id || '—'}
                            {taste.fields.tastentyp && (
                              <Badge variant="outline" className="text-xs hidden sm:inline-flex">
                                {taste.fields.tastentyp.label}
                              </Badge>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {belegungen.length > 0
                              ? belegungen.map(b => b.funktion_refName).filter(Boolean).join(', ')
                              : 'Keine Belegung'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-xs hidden sm:flex"
                          onClick={() => {
                            setEditBelegung(null);
                            setSelectedTasteForBelegung(taste.record_id);
                            setBelegungDialogOpen(true);
                          }}
                        >
                          <Plus size={13} className="mr-1" /> Belegung
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-xs"
                          onClick={() => { setEditTaste(taste); setTastenDialogOpen(true); }}
                        >
                          Bearbeiten
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-destructive hover:text-destructive"
                          onClick={() => setDeleteTargetTaste(taste)}
                        >
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    </div>
                    {belegungen.length > 1 && (
                      <div className="mt-2 ml-13 flex flex-wrap gap-1.5 pl-14">
                        {belegungen.map(b => (
                          <span key={b.record_id} className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground">
                            {b.funktion_refName}{b.fields.modus_kontext ? ` (${b.fields.modus_kontext})` : ''}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Funktionen Overview */}
      {funktionen.length > 0 && (
        <div className="rounded-2xl border bg-card p-4 lg:p-6">
          <h2 className="font-semibold text-foreground mb-3">Funktionen nach Kategorie</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from(new Set(funktionen.map(f => f.fields.kategorie?.label ?? 'Sonstige'))).map(kat => {
              const fns = funktionen.filter(f => (f.fields.kategorie?.label ?? 'Sonstige') === kat);
              return (
                <div key={kat} className="rounded-xl bg-muted/30 p-3">
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{kat}</div>
                  <div className="space-y-1">
                    {fns.slice(0, 5).map(f => (
                      <div key={f.record_id} className="text-sm text-foreground flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary/60 shrink-0" />
                        <span className="truncate">{f.fields.funktionsname}</span>
                        {f.fields.befehlscode && (
                          <code className="text-[10px] bg-muted px-1 rounded text-muted-foreground shrink-0">{f.fields.befehlscode}</code>
                        )}
                      </div>
                    ))}
                    {fns.length > 5 && (
                      <div className="text-xs text-muted-foreground pl-3.5">+{fns.length - 5} weitere</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Dialogs */}
      <TastenDialog
        open={tastenDialogOpen}
        onClose={() => { setTastenDialogOpen(false); setEditTaste(null); }}
        onSubmit={async (fields) => {
          if (editTaste) {
            await LivingAppsService.updateTastenEntry(editTaste.record_id, fields);
          } else {
            await LivingAppsService.createTastenEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editTaste?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Tasten']}
      />

      <TastenbelegungDialog
        open={belegungDialogOpen}
        onClose={() => { setBelegungDialogOpen(false); setEditBelegung(null); setSelectedTasteForBelegung(null); }}
        onSubmit={async (fields) => {
          if (editBelegung) {
            await LivingAppsService.updateTastenbelegungEntry(editBelegung.record_id, fields);
          } else {
            await LivingAppsService.createTastenbelegungEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={
          editBelegung
            ? editBelegung.fields
            : selectedTasteForBelegung
            ? { taste_ref: createRecordUrl(APP_IDS.TASTEN, selectedTasteForBelegung) }
            : undefined
        }
        tastenList={tasten}
        funktionenList={funktionen}
        enablePhotoScan={AI_PHOTO_SCAN['Tastenbelegung']}
      />

      <ConfirmDialog
        open={!!deleteTargetTaste}
        title="Taste löschen"
        description={`Taste "${deleteTargetTaste?.fields.tastenbeschriftung || deleteTargetTaste?.fields.tasten_id}" wirklich löschen? Alle zugehörigen Belegungen bleiben erhalten.`}
        onConfirm={handleDeleteTaste}
        onClose={() => setDeleteTargetTaste(null)}
      />

      <ConfirmDialog
        open={!!deleteTargetBelegung}
        title="Belegung löschen"
        description="Diese Tastenbelegung wirklich löschen?"
        onConfirm={handleDeleteBelegung}
        onClose={() => setDeleteTargetBelegung(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
