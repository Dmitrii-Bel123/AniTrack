export default function ClubState({ error, reload }: { error: string; reload: () => void }) {
  return <div className="page-state">
    {error ? <>
      <p role="alert">{error}</p>
      <button className="btn btn-ghost" onClick={reload}>Попробовать снова</button>
    </> : <p role="status"><span className="spinner" /> Загрузка…</p>}
  </div>;
}
