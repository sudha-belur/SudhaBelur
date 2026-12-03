import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils.js';

export function ModalDialog({
  open,
  onClose,
  title,
  children,
  className,
  closeOnBackdrop = true,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const handleClose = () => {
      dialog.returnValue = '';
      if (open && onClose) onClose();
    };

    const handleCancel = (e) => {
      if (!closeOnBackdrop) {
        e.preventDefault();
      }
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('cancel', handleCancel);
    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('cancel', handleCancel);
    };
  }, [open, onClose, closeOnBackdrop]);

  // Pointer-position light-dismiss fallback for browsers lacking closedby="any"
  const isOutsideDialog = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  const handlePointerDown = (e) => {
    const dialog = dialogRef.current;
    if (!closeOnBackdrop || !dialog) return;
    pressedOutsideRef.current = isOutsideDialog(e, dialog);
  };

  const handlePointerUp = (e) => {
    const dialog = dialogRef.current;
    if (!closeOnBackdrop || !dialog) return;
    if (pressedOutsideRef.current && isOutsideDialog(e, dialog)) {
      dialog.close();
    }
    pressedOutsideRef.current = false;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      closedby={closeOnBackdrop ? 'any' : 'none'}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={cn(
        'm-auto w-[min(92vw,32rem)] max-h-[88dvh] overflow-y-auto bg-card text-card-foreground border border-border p-6 md:p-8 shadow-none',
        className
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-border pb-4 mb-5">
        <h1 id={titleId} className="font-serif text-2xl md:text-3xl font-light text-foreground">
          {title}
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close dialog"
          className="inline-flex items-center justify-center size-9 text-foreground/70 hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
