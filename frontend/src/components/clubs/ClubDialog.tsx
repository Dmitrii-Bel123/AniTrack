import { useEffect, useRef, type ReactNode } from 'react';
import { IconX } from '@tabler/icons-react';

interface Props {
  label: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
  wide?: boolean;
}

export default function ClubDialog({ label, children, onClose, busy, wide }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    dialog?.querySelector('input')?.focus();
  }, []);

  return <dialog ref={ref} className={wide ? 'library-dialog' : 'library-dialog club-dialog'}
    aria-label={label} onClose={onClose} onCancel={e => { if (busy) e.preventDefault(); }}>
    <button className="dialog-close" aria-label="Закрыть" disabled={busy} onClick={() => ref.current?.close()}>
      <IconX size={22} aria-hidden="true" />
    </button>
    {children}
  </dialog>;
}
