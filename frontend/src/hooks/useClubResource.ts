import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import api from '../api/axios';

export function useClubResource<T>(url: string, delay = 0) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(() => {
      api.get<T>(url, { signal }).then(response => {
        if (!signal.aborted) setData(response.data);
      }).catch(reason => {
        if (signal.aborted) return;
        const status = isAxiosError(reason) && reason.response?.status;
        setError(status === 404 ? 'Страница не найдена.' :
          status === 429 ? 'Слишком много запросов. Попробуй через минуту.' :
          'Не удалось загрузить данные.');
      }).finally(() => {
        if (!signal.aborted) setLoading(false);
      });
    }, delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, delay, attempt]);

  function reload() {
    setError('');
    setLoading(true);
    setAttempt(value => value + 1);
  }

  return { data, setData, error, loading, reload };
}
