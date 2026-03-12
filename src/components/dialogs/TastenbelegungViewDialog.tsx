import type { Tastenbelegung, Tasten, Funktionen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Pencil } from 'lucide-react';

interface TastenbelegungViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: Tastenbelegung | null;
  onEdit: (record: Tastenbelegung) => void;
  tastenList: Tasten[];
  funktionenList: Funktionen[];
}

export function TastenbelegungViewDialog({ open, onClose, record, onEdit, tastenList, funktionenList }: TastenbelegungViewDialogProps) {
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
          <DialogTitle>Tastenbelegung anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <Pencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Taste</Label>
            <p className="text-sm">{getTastenDisplayName(record.fields.taste_ref)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zugewiesene Funktion</Label>
            <p className="text-sm">{getFunktionenDisplayName(record.fields.funktion_ref)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Modus/Kontext</Label>
            <p className="text-sm">{record.fields.modus_kontext ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Priorität</Label>
            <p className="text-sm">{record.fields.prioritaet ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Notizen</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.notizen ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}