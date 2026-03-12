import type { Tasten } from '@/types/app';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Pencil } from 'lucide-react';

interface TastenViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: Tasten | null;
  onEdit: (record: Tasten) => void;
}

export function TastenViewDialog({ open, onClose, record, onEdit }: TastenViewDialogProps) {
  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tasten anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <Pencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Tasten-ID</Label>
            <p className="text-sm">{record.fields.tasten_id ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Tastenbeschriftung</Label>
            <p className="text-sm">{record.fields.tastenbeschriftung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Tastentyp</Label>
            <Badge variant="secondary">{record.fields.tastentyp?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Position (Zeile)</Label>
            <p className="text-sm">{record.fields.position_zeile ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Position (Spalte)</Label>
            <p className="text-sm">{record.fields.position_spalte ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Tastenfarbe</Label>
            <p className="text-sm">{record.fields.farbe ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zusatzinformationen</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.zusatzinfo ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}