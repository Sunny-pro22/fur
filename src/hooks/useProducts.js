import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export function useProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error: err } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: true });

    if (err) {
      // eslint-disable-next-line no-console
      console.error('[useProducts] fetch failed:', err);
      setError(err);
      setProducts([]);
    } else {
      // eslint-disable-next-line no-console
      console.info(`[useProducts] loaded ${data?.length ?? 0} products`);
      setProducts(data ?? []);
    }

    setLoading(false);
  }, []);

  useEffect(() => { reload(); }, [reload]);

  return { products, loading, error, reload };
}