import type { ReactNode } from 'react';
import Poster from './Poster';

export interface AnimeDetails {
  mal_id: number | null;
  url: string | null;
  title: string | null;
  title_japanese: string | null;
  synopsis: string | null;
  episodes: number | null;
  status: string | null;
  score: number | null;
  year: number | null;
  poster: string | null;
  genres: string[];
  studios: string[];
  trailer: string | null;
  airing: boolean | null;
  source: string | null;
}

export default function AnimeSheet({ data, children }: { data: AnimeDetails; children: ReactNode }) {
  const facts = [
    ['Год', data.year], ['Количество серий', data.episodes], ['Студия', data.studios.join(', ')],
    ['Статус выпуска', data.status], ['Оценка MyAnimeList', data.score],
  ].filter(([, value]) => value != null && value !== '');

  return (
    <div className="sheet-grid">
      <div className="sheet-rail">
        <div className="sheet-art">
          <Poster src={data.poster} alt={`Постер «${data.title}»`} eager />
        </div>
        <aside className="sheet-facts">
          <h2>О тайтле</h2>
          <dl>{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          {data.trailer && <a href={data.trailer} target="_blank" rel="noreferrer">Смотреть трейлер ↗</a>}
          {data.url && <a href={data.url} target="_blank" rel="noreferrer">MyAnimeList ↗</a>}
          {!facts.length && !data.url && !data.trailer && <p>Пока нет сведений.</p>}
        </aside>
      </div>
      <div className="sheet-main">
        <header className="sheet-heading">
          <h1>{data.title || 'Запись в коллекции'}</h1>
          {data.title_japanese && <p lang="ja">{data.title_japanese}</p>}
          {data.genres.length > 0 && <ul>{data.genres.map(g => <li key={g}>{g}</li>)}</ul>}
        </header>
        {children}
        <section className="sheet-description"><h2>Описание</h2><p>{data.synopsis || 'Описание пока не добавлено.'}</p></section>
      </div>
    </div>
  );
}
