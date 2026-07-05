import useSWR from 'swr';
import { api } from '@/services/api';

const fetcher = (url: string) => api.get(url).then((res) => res.data.data);

export function useApi<T>(url: string | null) {
  const { data, error, isLoading, mutate } = useSWR<T>(url, fetcher, {
    revalidateOnFocus: false,
  });
  return { data, error, isLoading, mutate };
}
