import { useState, useRef, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { IconSearch, IconPlus, IconCheck, IconX, IconPlanet } from '@tabler/icons-react';
import api from '../api/axios';
import { addToPlans } from '../api/collection';
import type { Club } from '../types';
import PageHeading from '../components/ui/PageHeading';
import Poster from '../components/ui/Poster';
import type { AxiosResponse } from 'axios';

interface SearchResult {
  mal_id: number;
  title: string;
  poster: string | null;
  episodes: number | null;
  genres: string[];
  synopsis: string;
}

interface AddedMap { [mal_id: number]: 'adding' | 'added' | 'exists'; }

export default function Search({ club, onAdded }: { club?: Club; onAdded?: () => void }) {
  const [params] = useSearchParams();
  const [query,   setQuery]   = useState(club ? '' : params.get('q') ?? '');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [added,   setAdded]   = useState<AddedMap>({});
  const [entryIds, setEntryIds] = useState<Record<number, number>>({});
  const [searched, setSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const searchRequest = useRef<AbortController | null>(null);

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = query.trim();
    if (!q) return;
    searchRequest.current?.abort();
    const controller = new AbortController();
    searchRequest.current = controller;

    setLoading(true);
    setError('');
    setResults([]);

    try {
      const r: AxiosResponse<SearchResult[]> = await api.get('/anime/search/', {
        params: { q }, signal: controller.signal,
      });
      setResults(r.data);
      setSearched(true);
      if (r.data.length === 0) setError('Ничего не найдено. Попробуй другой запрос.');
    } catch {
      if (!controller.signal.aborted) setError('Ошибка поиска. Попробуй позже.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  const handleAdd = async (mal_id: number) => {
    setError('');
    setAdded(prev => ({ ...prev, [mal_id]: 'adding' }));
    try {
      if (club) {
        await api.post(`/anime/clubs/${club.id}/anime/`, { mal_id });
      } else {
        const id = await addToPlans(mal_id);
        if (id === null) {
          setAdded(prev => ({ ...prev, [mal_id]: 'exists' }));
          return;
        }
        setEntryIds(prev => ({ ...prev, [mal_id]: id }));
      }
      setAdded(prev => ({ ...prev, [mal_id]: 'added' }));
      onAdded?.();
    } catch {
      setError('Не удалось добавить тайтл. Попробуй ещё раз.');
      setAdded(prev => {
        const next = { ...prev };
        delete next[mal_id];
        return next;
      });
    }
  };

  // Переход из коллекции: /search?q=... запускает поиск сразу
  useEffect(() => {
    const timer = !club && params.get('q') ? setTimeout(() => handleSearch(), 0) : undefined;
    return () => {
      clearTimeout(timer);
      searchRequest.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="search-page fade-in">

      {/* Заголовок */}
      <div className="search-hero">
        <PageHeading index="+" label={club ? 'Подборка клуба' : 'Новая история'} title="Добавить аниме" />
        <p className="db-sub">{club ? `В клуб «${club.name}»` : 'Ищи по базе MyAnimeList и добавляй в свой список'}</p>
      </div>

      {/* Строка поиска */}
      <form className="search-bar" onSubmit={handleSearch}>
        <div className="search-bar__wrap">
          <IconSearch size={18} stroke={1.75} className="search-bar__icon" />
          <input
            ref={inputRef}
            className="search-bar__input"
            aria-label="Название аниме" placeholder="Название аниме…"
            value={query}
            onChange={e => setQuery(e.target.value)}
            autoFocus
          />
          {query && (
            <button
              type="button"
              className="search-bar__clear" aria-label="Очистить поиск"
              onClick={() => {
                searchRequest.current?.abort();
                setLoading(false);
                setError('');
                setQuery('');
                setResults([]);
                setSearched(false);
                inputRef.current?.focus();
              }}
            >
              <IconX size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading || !query.trim()}
        >
          {loading
            ? <span className="spinner" style={{ width:16, height:16 }} />
            : 'Найти'
          }
        </button>
      </form>

      {/* Ошибка */}
      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {/* Скелетон загрузки */}
      {loading && (
        <div className="search-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="search-card search-card--skeleton">
              <div className="skeleton-poster" />
              <div className="skeleton-body">
                <div className="skeleton-line" style={{ width:'80%' }} />
                <div className="skeleton-line" style={{ width:'50%' }} />
                <div className="skeleton-line" style={{ width:'65%' }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Результаты */}
      {!loading && results.length > 0 && (
        <>
          <p className="search-count">{results.length} результатов</p>
          <div className="search-grid">
            {results.map(item => {
              const inClub = club?.animes.some(anime => anime.mal_id === item.mal_id);
              const state = added[item.mal_id] ?? (inClub ? 'exists' : undefined);
              return (
                <div key={item.mal_id} className="search-card">
                  <div className="search-card__poster">
                    <Poster src={item.poster} />
                  </div>
                  <div className="search-card__body">
                    <p className="search-card__title">{item.title}</p>

                    <div className="search-card__meta">
                      {item.episodes && (
                        <span className="search-card__eps">{item.episodes} эп.</span>
                      )}
                      {item.genres.slice(0, 2).map(g => (
                        <span key={g} className="search-card__genre">{g}</span>
                      ))}
                    </div>

                    {item.synopsis && (
                      <p className="search-card__synopsis">{item.synopsis}</p>
                    )}

                    <button
                      className={`btn btn-sm search-card__add ${
                        state === 'added'  ? 'btn-success' :
                        state === 'exists' ? 'btn-ghost'   : 'btn-primary'
                      }`}
                      onClick={() => handleAdd(item.mal_id)}
                      disabled={!!state}
                    >
                      {state === 'adding' && <span className="spinner" style={{ width:13, height:13 }} />}
                      {state === 'added'  && <><IconCheck size={13} stroke={2} /> Добавлено</>}
                      {state === 'exists' && (club ? 'Уже в клубе' : 'Уже в списке')}
                      {!state            && <><IconPlus  size={13} stroke={2} /> {club ? 'В клуб' : 'В планы'}</>}
                    </button>
                    {entryIds[item.mal_id] && <Link className="col-link" to={`/list/${entryIds[item.mal_id]}`}>О тайтле →</Link>}
                    {!club && state === 'exists' && <Link className="col-link" to="/" onClick={e => e.currentTarget.closest('dialog')?.close()}>Открыть коллекцию →</Link>}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Пустое начальное состояние */}
      {!loading && !searched && (
        <div className="search-empty">
          <IconPlanet size={42} stroke={1} aria-hidden="true" />
          <p className="search-empty__text">Введи название аниме и нажми «Найти»</p>
        </div>
      )}
    </div>
  );
}