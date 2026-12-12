import { useState, type FormEvent } from 'react';
import type { ClubFields } from '../../types';
import ClubDialog from './ClubDialog';

interface Props {
  club?: ClubFields;
  onSave: (fields: ClubFields) => Promise<void>;
  onClose: () => void;
}

export default function ClubForm({ club, onSave, onClose }: Props) {
  const [name, setName] = useState(club?.name ?? '');
  const [description, setDescription] = useState(club?.description ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const title = club ? 'Редактировать клуб' : 'Создать клуб';

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      await onSave({ name: name.trim(), description: description.trim() || null });
    } catch {
      setError('Не удалось сохранить клуб. Попробуй ещё раз.');
      setSaving(false);
    }
  }

  return <ClubDialog label={title} busy={saving} onClose={onClose}>
    <h2>{title}</h2>
    <form onSubmit={submit}>
      <label className="input-group">
        <span className="input-label">Название</span>
        <input className="input" required maxLength={50} value={name} autoFocus disabled={saving}
          onChange={e => setName(e.target.value)} />
      </label>
      <label className="input-group">
        <span className="input-label">Описание (необязательно)</span>
        <textarea className="input" rows={4} value={description} disabled={saving}
          onChange={e => setDescription(e.target.value)} />
      </label>
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      <button className="btn btn-primary w-full" disabled={saving || !name.trim()}>
        {saving ? 'Сохраняю…' : club ? 'Сохранить' : 'Создать клуб'}
      </button>
    </form>
  </ClubDialog>;
}
