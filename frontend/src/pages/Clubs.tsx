import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { IconArrowLeft, IconArrowRight, IconArrowUpRight, IconChevronDown, IconPlus, IconSearch, IconUsers } from '@tabler/icons-react';
import api from '../api/axios';
import ClubForm from '../components/clubs/ClubForm';
import ClubMark from '../components/clubs/ClubMark';
import ClubState from '../components/clubs/ClubState';
import PageHeading from '../components/ui/PageHeading';
import { useClubResource } from '../hooks/useClubResource';
import { clubDirectory, clubOrders, memberLabel, pageSize } from '../lib/clubDirectory';
import type { ClubFields, ClubSummary } from '../types';

interface ClubPage {
  count: number;
  results: ClubSummary[];
}

function changeFilter(params: URLSearchParams, field: 'page' | 'search' | 'ordering', value: string) {
  const next = new URLSearchParams(params);
  if (field !== 'page') next.delete('page');
  if (value) next.set(field, value);
  else next.delete(field);
  return next;
}

function ClubResults({ url, page, search }: ReturnType<typeof clubDirectory>) {
  const { data, error, reload } = useClubResource<ClubPage>(url, search ? 350 : 0);
  const location = useLocation();
  const [params, setParams] = useSearchParams();

  function changePage(page: number) {
    setParams(changeFilter(params, 'page', page > 1 ? String(page) : ''));
    window.scrollTo(0, 0);
  }

  if (!data) return <ClubState error={error} reload={reload} />;
  if (!data.results.length) return <div className="page-state" role="status">
    <IconUsers size={44} stroke={1.3} aria-hidden="true" />
    {page > 1 ? <>
      <h2>На этой странице нет клубов</h2>
      <button className="btn btn-ghost" onClick={() => changePage(1)}>На первую страницу</button>
    </> : search ? <>
      <h2>Клубов не нашлось</h2>
      <p>Попробуй другое название или очисти поиск.</p>
      <button className="btn btn-ghost" onClick={() => setParams(changeFilter(params, 'search', ''))}>Очистить поиск</button>
    </> : <>
      <h2>Клубов пока нет</h2>
      <p>Создай первый клуб и собери подборку аниме для друзей.</p>
    </>}
  </div>;

  const pages = Math.ceil(data.count / pageSize);
  return <>
    <div className="club-columns eyebrow">
      <span role="status">Клубы ({data.count})</span><span>Владелец</span><span>Участники</span>
    </div>
    <ul className="club-list">
      {data.results.map(club => <li key={club.id}>
        <Link className="club-row" to={`/clubs/${club.id}${location.search}`}>
          <ClubMark id={club.id} />
          <div className="club-row__text">
            <h2>{club.name}</h2>
            {club.description && <p>{club.description}</p>}
          </div>
          <span className="club-owner">@{club.owner.username}</span>
          <span className="club-members"><IconUsers size={16} aria-hidden="true" />
            {club.member_count} {memberLabel(club.member_count)}
          </span>
          <span className="circle-arrow"><IconArrowUpRight size={20} aria-hidden="true" /></span>
        </Link>
      </li>)}
    </ul>
    {pages > 1 && <nav className="club-pager" aria-label="Страницы клубов">
      <button className="btn btn-ghost btn-sm" aria-label="Предыдущая страница" disabled={page === 1}
        onClick={() => changePage(page - 1)}><IconArrowLeft size={18} aria-hidden="true" /></button>
      <span>{page} из {pages}</span>
      <button className="btn btn-ghost btn-sm" aria-label="Следующая страница" disabled={page >= pages}
        onClick={() => changePage(page + 1)}><IconArrowRight size={18} aria-hidden="true" /></button>
    </nav>}
  </>;
}

export default function Clubs() {
  const [params, setParams] = useSearchParams();
  const directory = clubDirectory(params);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  async function create(fields: ClubFields) {
    const { data } = await api.post<ClubSummary>('/anime/clubs/', fields);
    navigate(`/clubs/${data.id}`);
  }

  return <section>
    <PageHeading index="03" label="По интересам" title="Клубы">
      <button className="btn btn-primary" onClick={() => setCreating(true)}>
        <IconPlus size={18} aria-hidden="true" /> Создать клуб
      </button>
    </PageHeading>
    <div className="library-tools club-tools">
      <label className="library-search"><IconSearch size={18} aria-hidden="true" />
        <input type="search" aria-label="Поиск клубов" placeholder="Найти клуб по названию"
          value={params.get('search') ?? ''} onChange={e =>
            setParams(changeFilter(params, 'search', e.target.value), { replace: true })} />
      </label>
      <div className="library-sort">
        <select aria-label="Сортировка клубов" value={directory.ordering} onChange={e =>
          setParams(changeFilter(params, 'ordering', e.target.value))}>
          {clubOrders.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <IconChevronDown size={16} aria-hidden="true" />
      </div>
    </div>
    <ClubResults key={directory.url} {...directory} />
    {creating && <ClubForm onSave={create} onClose={() => setCreating(false)} />}
  </section>;
}
