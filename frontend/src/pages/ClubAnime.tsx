import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { IconArrowLeft, IconPlus } from '@tabler/icons-react';
import { addToPlans } from '../api/collection';
import ClubState from '../components/clubs/ClubState';
import AnimeSheet, { type AnimeDetails } from '../components/ui/AnimeSheet';
import { useClubResource } from '../hooks/useClubResource';

function Title({ malId }: { malId: string }) {
  const { data, error, reload } = useClubResource<AnimeDetails>(`/anime/${malId}/`);
  const [entryId, setEntryId] = useState<number | null>();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  async function add() {
    setSaving(true);
    setFailed(false);
    try {
      setEntryId(await addToPlans(Number(malId)));
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  if (!data) return <ClubState error={error} reload={reload} />;
  return <AnimeSheet data={data}>
    <div className="club-plans" role="status">
      {entryId === undefined ?
        <button className="sheet-save" onClick={add} disabled={saving}>
          <IconPlus size={18} aria-hidden="true" /> {saving ? 'Добавляю…' : 'В мои планы'}
        </button> :
        <Link className="col-link" to={entryId === null ? '/' : `/list/${entryId}`}>
          {entryId === null ? 'Уже в списке. Открыть коллекцию →' : 'Добавлено. Открыть запись →'}
        </Link>}
      {failed && <p className="alert alert-error" role="alert">Не удалось добавить аниме. Попробуй ещё раз.</p>}
    </div>
  </AnimeSheet>;
}

export default function ClubAnime() {
  const { clubId, malId } = useParams();
  const { search } = useLocation();
  return <article className="title-sheet">
    <Link className="sheet-back" to={`/clubs/${clubId}${search}`}><IconArrowLeft size={17} aria-hidden="true" /> К подборке клуба</Link>
    {malId && /^[1-9]\d*$/.test(malId) ? <Title key={malId} malId={malId} /> : <p role="alert">Аниме не найдено.</p>}
  </article>;
}
