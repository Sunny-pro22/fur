import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export function useWorks() {
  const [works, setWorks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error: err } = await supabase
      .from('works')
      .select('*')
      .order('created_at', { ascending: false });

    if (err) {
      // eslint-disable-next-line no-console
      console.error('[useWorks] fetch failed:', err);
      setError(err);
      setWorks([]);
    } else {
      // eslint-disable-next-line no-console
      console.info(`[useWorks] loaded ${data?.length ?? 0} works`);
      setWorks(data ?? []);
    }

    setLoading(false);
  }, []);

  useEffect(() => { reload(); }, [reload]);

  return { works, loading, error, reload };
}