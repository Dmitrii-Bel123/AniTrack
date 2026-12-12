import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { IconArrowLeft, IconArrowUpRight, IconEdit, IconPlus, IconTrash } from '@tabler/icons-react';
import { isAxiosError } from 'axios';
import api from '../api/axios';
import ClubDialog from '../components/clubs/ClubDialog';
import ClubForm from '../components/clubs/ClubForm';
import ClubMark from '../components/clubs/ClubMark';
import ClubState from '../components/clubs/ClubState';
import Poster from '../components/ui/Poster';
import { useClubResource } from '../hooks/useClubResource';
import type { Anime, Club, ClubFields } from '../types';
import Search from './Search';

function ClubPage({ id }: { id: number }) {
  const url = `/anime/clubs/${id}/`;
  const { data: club, setData, loading, error, reload } = useClubResource<Club>(url);
  const navigate = useNavigate();
  const { search } = useLocation();
  const [dialog, setDialog] = useState<'edit' | 'add' | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const busy = pending || loading;

  function openDialog(name: 'edit' | 'add') {
    setMessage('');
    setDialog(name);
  }

  async function update(fields: ClubFields) {
    const response = await api.patch<Club>(url, fields);
    setData(response.data);
    setDialog(null);
  }

  async function run(action: () => Promise<void>, failure: string) {
    if (busy) return;
    setPending(true);
    setMessage('');
    try {
      await action();
    } catch (error) {
      setMessage(failure);
      if (isAxiosError(error) && [400, 403, 404].includes(error.response?.status ?? 0)) reload();
    } finally {
      setPending(false);
    }
  }

  function membership(current: Club) {
    run(async () => {
      if (current.is_member) await api.delete(url + 'membership/');
      else await api.post(url + 'membership/');
      setData({ ...current, is_member: !current.is_member });
    }, 'Не удалось изменить участие в клубе.');
  }

  function removeAnime(anime: Anime) {
    if (!confirm(`Убрать «${anime.title}» из подборки клуба?`)) return;
    run(async () => {
      await api.delete(`${url}anime/${anime.mal_id}/`);
      setData(current => current && {
        ...current, animes: current.animes.filter(item => item.mal_id !== anime.mal_id),
      });
    }, 'Не удалось убрать аниме из клуба.');
  }

  function deleteClub(name: string) {
    if (!confirm(`Удалить клуб «${name}» вместе с подборкой? Это действие нельзя отменить.`)) return;
    run(async () => {
      await api.delete(url);
      navigate('/clubs' + search, { replace: true });
    }, 'Не удалось удалить клуб.');
  }

  if (!club || error) return <ClubState error={error} reload={reload} />;

  return <section className="club-page">
    <header className="club-header">
      <ClubMark id={id} />
      <div>
        <p className="eyebrow">{club.is_owner ? 'Твой клуб' : club.is_member ? 'Ты в клубе' : 'Аниме-клуб'}</p>
        <h1>{club.name}<span className="heading-dot">.</span></h1>
        {club.description && <p className="club-description">{club.description}</p>}
      </div>
      {club.is_owner ?
        <button className="btn btn-ghost" disabled={busy} onClick={() => openDialog('edit')}>
          <IconEdit size={18} aria-hidden="true" /> Редактировать
        </button> :
        <button className={`btn ${club.is_member ? 'btn-ghost' : 'btn-primary'}`} disabled={busy}
          onClick={() => membership(club)}>
          {pending ? 'Обновляю…' : club.is_member ? 'Выйти из клуба' : 'Вступить в клуб'}
        </button>}
    </header>
    {message && <p className="alert alert-error" role="alert">{message}</p>}
    <div className="club-toolbar">
      <h2>Подборка клуба <span>({club.animes.length})</span></h2>
      {club.is_owner && <button className="btn btn-primary" disabled={busy} onClick={() => openDialog('add')}>
        <IconPlus size={18} aria-hidden="true" /> Добавить аниме
      </button>}
    </div>
    {loading ? <ClubState error="" reload={reload} /> : club.animes.length === 0 ?
      <div className="page-state">
        <h2>В подборке пока нет аниме</h2>
        <p>{club.is_owner ? 'Добавь первый тайтл из каталога.' : 'Здесь появятся тайтлы, которые выберет владелец клуба.'}</p>
      </div> :
      <ul className="library-grid">{club.animes.map(anime =>
        <li key={anime.mal_id}>
          <Link className="anime-card club-anime" to={`/clubs/${id}/anime/${anime.mal_id}${search}`}>
            <div className="anime-card__art">
              <Poster src={anime.poster} />
              <span className="anime-card__open"><IconArrowUpRight size={20} aria-hidden="true" /></span>
            </div>
            <h3>{anime.title}</h3>
            <p className="anime-card__genres">
              {[anime.episodes ? `${anime.episodes} эп.` : '', ...anime.genres.slice(0, 2).map(g => g.title)].filter(Boolean).join(' / ')}
            </p>
          </Link>
          {club.is_owner && <button className="club-remove" disabled={busy}
            aria-label={`Убрать «${anime.title}» из клуба`} onClick={() => removeAnime(anime)}>
            <IconTrash size={16} aria-hidden="true" /> Убрать
          </button>}
        </li>)}
      </ul>}
    {club.is_owner && <>
      <footer><button className="club-remove" disabled={busy} onClick={() => deleteClub(club.name)}>
        <IconTrash size={16} aria-hidden="true" /> Удалить клуб
      </button></footer>
      {dialog === 'edit' && <ClubForm club={club} onSave={update} onClose={() => setDialog(null)} />}
      {dialog === 'add' && <ClubDialog label="Добавить аниме в клуб" wide onClose={() => setDialog(null)}>
        <Search club={club} onAdded={reload} />
      </ClubDialog>}
    </>}
  </section>;
}

export default function ClubDetail() {
  const { clubId } = useParams();
  const { search } = useLocation();
  return <>
    <Link className="sheet-back" to={'/clubs' + search}><IconArrowLeft size={17} aria-hidden="true" /> Все клубы</Link>
    {clubId && /^[1-9]\d*$/.test(clubId) ? <ClubPage key={clubId} id={Number(clubId)} /> : <p role="alert">Клуб не найден.</p>}
  </>;
}
