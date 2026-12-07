import { useCallback, useEffect, useState } from 'react';
import { fetchProducts, fetchProjects, fetchReviews } from '../lib/api';
import type { ProductWithRelations, Project, Review } from '../types/database';

export function useProducts(includeUnpublished = false) {
  const [products, setProducts] = useState<ProductWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [schemaMissing, setSchemaMissing] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchProducts({ includeUnpublished });
      setProducts(res.products);
      setSchemaMissing(res.schemaMissing);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load furniture catalogue.');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [includeUnpublished]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { products, loading, error, schemaMissing, reload };
}

export function useProjects(includeDrafts = false) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [schemaMissing, setSchemaMissing] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchProjects({ includeDrafts });
      setProjects(res.projects);
      setSchemaMissing(res.schemaMissing);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load projects.');
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, [includeDrafts]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { projects, loading, error, schemaMissing, reload };
}

export function useReviews(includeAll = false) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [schemaMissing, setSchemaMissing] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchReviews({ includeAll });
      setReviews(res.reviews);
      setSchemaMissing(res.schemaMissing);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load customer reviews.');
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [includeAll]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { reviews, loading, error, schemaMissing, reload };
}
