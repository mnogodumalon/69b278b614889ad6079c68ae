import type { Schnellkonfiguration, Tasten, Funktionen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Pencil } from 'lucide-react';

interface SchnellkonfigurationViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: Schnellkonfiguration | null;
  onEdit: (record: Schnellkonfiguration) => void;
  tastenList: Tasten[];
  funktionenList: Funktionen[];
}

export function SchnellkonfigurationViewDialog({ open, onClose, record, onEdit, tastenList, funktionenList }: SchnellkonfigurationViewDialogProps) {
  function getTastenDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return tastenList.find(r => r.record_id === id)?.fields.tasten_id ?? '—';
  }

  function getFunktionenDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return funktionenList.find(r => r.record_id === id)?.fields.funktionsname ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Schnellkonfiguration anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <Pencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Welche Taste möchtest Du konfigurieren?</Label>
            <p className="text-sm">{getTastenDisplayName(record.fields.taste_auswaehlen)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Welche Funktion soll zugewiesen werden?</Label>
            <p className="text-sm">{getFunktionenDisplayName(record.fields.neue_funktion)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Für welchen Modus?</Label>
            <Badge variant="secondary">{record.fields.konfiguration_modus?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Notiz (optional)</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.konfiguration_notiz ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}