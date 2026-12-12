// A mirrored dot pattern gives each club a stable mark without an image upload.
export default function ClubMark({ id }: { id: number }) {
  const bits = Math.imul(id, 0x9e3779b1);
  return <svg className="club-mark" viewBox="0 0 44 44" aria-hidden="true">
    {Array.from({ length: 49 }, (_, i) => {
      const x = i % 7;
      const y = Math.floor(i / 7);
      const bit = y * 4 + Math.min(x, 6 - x);
      const active = bits & (1 << bit);
      return <circle key={i} cx={7 + x * 5} cy={7 + y * 5} r={active ? 2 : 0.6} />;
    })}
  </svg>;
}
