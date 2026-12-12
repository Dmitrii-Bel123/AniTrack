export const pageSize = 12;

export const clubOrders = [
  ['-member_count', 'По популярности'],
  ['member_count', 'Меньше участников'],
  ['-created_at', 'Сначала новые'],
  ['created_at', 'Сначала старые'],
] as const;

export function clubDirectory(params: URLSearchParams) {
  const search = params.get('search')?.trim() ?? '';
  const order = clubOrders.find(([key]) => key === params.get('ordering')) ?? clubOrders[0];
  const requested = Number(params.get('page'));
  const page = requested > 0 && Number.isSafeInteger(requested * pageSize) && Number.isInteger(requested)
    ? requested : 1;
  const query = new URLSearchParams({ limit: String(pageSize), offset: String((page - 1) * pageSize) });
  if (search) query.set('search', search);
  // The default server ordering also breaks ties by club id.
  if (order !== clubOrders[0]) query.set('ordering', order[0]);
  return { search, ordering: order[0], page, url: '/anime/clubs/?' + query };
}

export function memberLabel(count: number) {
  const n = count % 100;
  if (n >= 11 && n <= 14) return 'участников';
  if (n % 10 === 1) return 'участник';
  if (n % 10 >= 2 && n % 10 <= 4) return 'участника';
  return 'участников';
}
