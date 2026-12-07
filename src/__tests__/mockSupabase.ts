import {
  DEFAULT_BUSINESS_SETTINGS,
  DEFAULT_FURNITURE_CATEGORIES,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_PRODUCTS,
  DEFAULT_PROJECT_CATEGORIES,
  DEFAULT_ROOMS,
} from '../data/defaults';

type Row = Record<string, unknown>;

export interface MockDbState {
  currentUser: { id: string; email: string } | null;
  authUsers: Array<{ id: string; email: string }>;
  simulateAdminSchemaMissing?: boolean;
  admin_users: Row[];
  business_settings: Row[];
  homepage_sections: Row[];
  furniture_categories: Row[];
  project_categories: Row[];
  rooms: Row[];
  room_zones: Row[];
  products: Row[];
  product_rooms: Row[];
  product_zones: Row[];
  product_images: Row[];
  product_price_history: Row[];
  projects: Row[];
  project_images: Row[];
  reviews: Row[];
  enquiries: Row[];
  media_assets: Row[];
  social_media_links: Row[];
  storageObjects: Record<string, Record<string, Blob | File>>;
}

let uidCounter = 1;

function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const hex = (uidCounter++).toString(16).padStart(12, '0');
  return `00000000-0000-4000-8000-${hex}`;
}

export function createInitialMockState(): MockDbState {
  const zones: Row[] = [];
  const rooms: Row[] = DEFAULT_ROOMS.map((r) => {
    for (const z of r.zones) {
      zones.push({ ...z });
    }
    const { zones: _ignored, ...roomRow } = r;
    return { ...roomRow };
  });

  const productRooms: Row[] = [];
  const productZones: Row[] = [];
  const products: Row[] = DEFAULT_PRODUCTS.map((p) => {
    for (const rid of p.room_ids) {
      productRooms.push({ product_id: p.id, room_id: rid });
    }
    for (const zid of p.zone_ids) {
      productZones.push({ product_id: p.id, zone_id: zid });
    }
    const { room_ids: _r, zone_ids: _z, rooms: _rs, zones: _zs, images: _im, ...prodRow } = p;
    return { ...prodRow };
  });

  return {
    currentUser: null,
    authUsers: [{ id: 'admin-uuid-1', email: 'owner@kjlfurnitures.com' }],
    simulateAdminSchemaMissing: false,
    admin_users: [
      {
        user_id: 'admin-uuid-1',
        email: 'owner@kjlfurnitures.com',
        full_name: 'KJL Owner',
        role: 'owner',
        is_active: true,
      },
    ],
    business_settings: [{ ...DEFAULT_BUSINESS_SETTINGS }],
    homepage_sections: DEFAULT_HOMEPAGE_SECTIONS.map((s) => ({ ...s })),
    furniture_categories: DEFAULT_FURNITURE_CATEGORIES.map((c) => ({ ...c })),
    project_categories: DEFAULT_PROJECT_CATEGORIES.map((c) => ({ ...c })),
    rooms,
    room_zones: zones,
    products,
    product_rooms: productRooms,
    product_zones: productZones,
    product_images: [],
    product_price_history: [],
    projects: [],
    project_images: [],
    reviews: [],
    enquiries: [],
    media_assets: [],
    social_media_links: [],
    storageObjects: {},
  };
}

export function createMockSupabase(state: MockDbState) {
  const listeners = new Set<(event: string, session: unknown) => void>();

  const isCurrentUserAdmin = (): boolean => {
    if (!state.currentUser) return false;
    return state.admin_users.some(
      (a) => a.user_id === state.currentUser!.id && a.is_active === true
    );
  };

  const applyPublicSelectVisibility = (table: string, rows: Row[]): Row[] => {
    if (isCurrentUserAdmin()) return rows;
    if (table === 'products') return rows.filter((r) => r.is_published === true);
    if (table === 'furniture_categories') return rows.filter((r) => r.is_active === true);
    if (table === 'project_categories') return rows.filter((r) => r.is_active === true);
    if (table === 'projects') return rows.filter((r) => r.status === 'published');
    if (table === 'reviews') return rows.filter((r) => r.status === 'approved');
    if (table === 'homepage_sections') return rows.filter((r) => r.is_enabled === true);
    if (table === 'rooms') return rows.filter((r) => r.is_published === true);
    if (table === 'room_zones') return rows.filter((r) => r.is_published === true);
    if (table === 'social_media_links') {
      return rows.filter(
        (r) =>
          r.is_active === true &&
          typeof r.profile_url === 'string' &&
          r.profile_url.trim().length > 0
      );
    }
    if (table === 'enquiries') return []; // Public cannot SELECT enquiries
    if (table === 'product_price_history') return []; // Public cannot SELECT price history
    if (table === 'admin_users') return []; // Non-admin receives empty profile
    return rows;
  };

  const hydrateSelect = (table: string, selectStr: string, rows: Row[]): Row[] => {
    return rows.map((row) => {
      const cloned = { ...row };
      if (table === 'products') {
        if (selectStr.includes('product_rooms')) {
          cloned.product_rooms = state.product_rooms.filter((pr) => pr.product_id === row.id);
        }
        if (selectStr.includes('product_zones')) {
          cloned.product_zones = state.product_zones.filter((pz) => pz.product_id === row.id);
        }
        if (selectStr.includes('product_images')) {
          cloned.product_images = state.product_images.filter((pi) => pi.product_id === row.id);
        }
      }
      if (table === 'projects' && selectStr.includes('project_images')) {
        cloned.project_images = state.project_images.filter((pi) => pi.project_id === row.id);
      }
      return cloned;
    });
  };

  const getTable = (name: string): Row[] => {
    const tableMap: Record<string, Row[]> = {
      admin_users: state.admin_users,
      business_settings: state.business_settings,
      homepage_sections: state.homepage_sections,
      furniture_categories: state.furniture_categories,
      project_categories: state.project_categories,
      rooms: state.rooms,
      room_zones: state.room_zones,
      products: state.products,
      product_rooms: state.product_rooms,
      product_zones: state.product_zones,
      product_images: state.product_images,
      product_price_history: state.product_price_history,
      projects: state.projects,
      project_images: state.project_images,
      reviews: state.reviews,
      enquiries: state.enquiries,
      media_assets: state.media_assets,
      social_media_links: state.social_media_links,
    };
    return tableMap[name] ?? [];
  };

  const setTable = (name: string, next: Row[]) => {
    (state as unknown as Record<string, Row[]>)[name] = next;
  };

  const validateProductConstraints = (item: Row): string | null => {
    const numericCols = ['price_inr', 'starting_price_inr', 'original_price_inr', 'stock_quantity'];
    for (const col of numericCols) {
      const val = item[col];
      if (typeof val === 'number' && val < 0) {
        return `CHECK constraint violation: ${col} must be >= 0`;
      }
    }
    return null;
  };

  const validateSocialLinkConstraints = (item: Row): string | null => {
    const raw = item.profile_url;
    if (raw !== undefined && raw !== null && raw !== '') {
      if (typeof raw !== 'string' || !/^https?:\/\/\S+$/i.test(raw.trim())) {
        return 'CHECK constraint violation: profile_url must be a valid http(s) URL';
      }
    }
    return null;
  };

  const buildQuery = (table: string) => {
    let op: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
    let selectStr = '*';
    let payload: Row | Row[] | null = null;
    let upsertConflictKey = 'id';
    const filters: Array<{ col: string; val: unknown }> = [];
    const orders: Array<{ col: string; ascending: boolean }> = [];
    let forceSingle: 'single' | 'maybeSingle' | null = null;

    const execute = async (): Promise<{ data: unknown; error: null | { message: string } }> => {
      if (state.simulateAdminSchemaMissing && table === 'admin_users') {
        return {
          data: null,
          error: { message: "Could not find the table 'public.admin_users' in the schema cache" },
        };
      }
      const tableRows = getTable(table);

      if (op === 'select') {
        let rows = applyPublicSelectVisibility(table, [...tableRows]);
        for (const f of filters) {
          rows = rows.filter((r) => r[f.col] === f.val);
        }
        for (const o of [...orders].reverse()) {
          rows.sort((a, b) => {
            const av = a[o.col];
            const bv = b[o.col];
            if (av === bv) return 0;
            if (av === undefined || av === null) return 1;
            if (bv === undefined || bv === null) return -1;
            const cmp = av < bv ? -1 : 1;
            return o.ascending ? cmp : -cmp;
          });
        }
        rows = hydrateSelect(table, selectStr, rows);

        if (forceSingle === 'maybeSingle') {
          return { data: rows[0] ?? null, error: null };
        }
        if (forceSingle === 'single') {
          if (!rows[0]) return { data: null, error: { message: 'Row not found' } };
          return { data: rows[0], error: null };
        }
        return { data: rows, error: null };
      }

      if (op === 'insert') {
        const publicAllowedInsert = table === 'enquiries' || table === 'reviews';
        if (!publicAllowedInsert && !isCurrentUserAdmin()) {
          return { data: null, error: { message: 'RLS denied: admin required' } };
        }

        const items = Array.isArray(payload) ? payload : [payload!];
        if (table === 'products') {
          for (const item of items) {
            const err = validateProductConstraints(item);
            if (err) return { data: null, error: { message: err } };
          }
        }
        if (table === 'social_media_links') {
          for (const item of items) {
            const err = validateSocialLinkConstraints(item);
            if (err) return { data: null, error: { message: err } };
          }
        }
        const inserted: Row[] = items.map((item) => ({
          id: item.id ?? uid(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          ...item,
        }));
        setTable(table, [...tableRows, ...inserted]);
        if (forceSingle) return { data: inserted[0], error: null };
        return { data: inserted, error: null };
      }

      if (op === 'update') {
        if (!isCurrentUserAdmin()) {
          return { data: null, error: { message: 'RLS denied: admin required' } };
        }
        if (table === 'products' && payload) {
          const err = validateProductConstraints(payload as Row);
          if (err) return { data: null, error: { message: err } };
        }
        if (table === 'social_media_links' && payload) {
          const err = validateSocialLinkConstraints(payload as Row);
          if (err) return { data: null, error: { message: err } };
        }
        const updatedRows: Row[] = [];
        const next = tableRows.map((r) => {
          const match = filters.every((f) => r[f.col] === f.val);
          if (!match) return r;
          const upd = { ...r, ...(payload as Row), updated_at: new Date().toISOString() };
          updatedRows.push(upd);
          return upd;
        });
        setTable(table, next);
        if (forceSingle) return { data: updatedRows[0] ?? null, error: null };
        return { data: updatedRows, error: null };
      }

      if (op === 'upsert') {
        if (!isCurrentUserAdmin()) {
          return { data: null, error: { message: 'RLS denied: admin required' } };
        }
        const items = Array.isArray(payload) ? payload : [payload!];
        const next = [...tableRows];
        const upserted: Row[] = [];
        for (const item of items) {
          if (table === 'products') {
            const err = validateProductConstraints(item);
            if (err) return { data: null, error: { message: err } };
          }
          if (table === 'social_media_links') {
            const err = validateSocialLinkConstraints(item);
            if (err) return { data: null, error: { message: err } };
          }
          const keys = upsertConflictKey.split(',').map((k) => k.trim());
          const idx = next.findIndex((existing) =>
            keys.every((k) => existing[k] === item[k])
          );
          if (idx >= 0) {
            next[idx] = { ...next[idx], ...item, updated_at: new Date().toISOString() };
            upserted.push(next[idx]);
          } else {
            const row = {
              id: item.id ?? uid(),
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              ...item,
            };
            next.push(row);
            upserted.push(row);
          }
        }
        setTable(table, next);
        for (const o of [...orders].reverse()) {
          upserted.sort((a, b) => {
            const av = a[o.col];
            const bv = b[o.col];
            if (av === bv) return 0;
            if (av === undefined || av === null) return 1;
            if (bv === undefined || bv === null) return -1;
            const cmp = av < bv ? -1 : 1;
            return o.ascending ? cmp : -cmp;
          });
        }
        if (forceSingle) return { data: upserted[0], error: null };
        return { data: upserted, error: null };
      }

      if (op === 'delete') {
        if (!isCurrentUserAdmin()) {
          return { data: null, error: { message: 'RLS denied: admin required' } };
        }
        const removedIds = tableRows
          .filter((r) => filters.every((f) => r[f.col] === f.val))
          .map((r) => r.id);
        const next = tableRows.filter((r) => !filters.every((f) => r[f.col] === f.val));
        setTable(table, next);
        if (table === 'products' && removedIds.length > 0) {
          state.enquiries = state.enquiries.map((e) =>
            removedIds.includes(e.product_id) ? { ...e, product_id: null } : e
          );
          state.product_rooms = state.product_rooms.filter(
            (pr) => !removedIds.includes(pr.product_id)
          );
          state.product_zones = state.product_zones.filter(
            (pz) => !removedIds.includes(pz.product_id)
          );
          state.product_images = state.product_images.filter(
            (pi) => !removedIds.includes(pi.product_id)
          );
        }
        return { data: null, error: null };
      }

      return { data: [], error: null };
    };

    const builder = {
      select: (str = '*') => {
        if (op === 'select') selectStr = str;
        return builder;
      },
      insert: (data: Row | Row[]) => {
        op = 'insert';
        payload = data;
        return builder;
      },
      update: (data: Row) => {
        op = 'update';
        payload = data;
        return builder;
      },
      upsert: (data: Row | Row[], opts?: { onConflict?: string }) => {
        op = 'upsert';
        payload = data;
        if (opts?.onConflict) upsertConflictKey = opts.onConflict;
        return builder;
      },
      delete: () => {
        op = 'delete';
        return builder;
      },
      eq: (col: string, val: unknown) => {
        filters.push({ col, val });
        return builder;
      },
      order: (col: string, opts?: { ascending?: boolean }) => {
        orders.push({ col, ascending: opts?.ascending !== false });
        return builder;
      },
      single: () => {
        forceSingle = 'single';
        return execute();
      },
      maybeSingle: () => {
        forceSingle = 'maybeSingle';
        return execute();
      },
      then: <TResult1 = { data: unknown; error: null | { message: string } }>(
        onfulfilled?: ((value: { data: unknown; error: null | { message: string } }) => TResult1) | null
      ) => execute().then(onfulfilled ?? undefined),
    };

    return builder;
  };

  return {
    from: (table: string) => buildQuery(table),
    auth: {
      getSession: async () => ({
        data: {
          session: state.currentUser
            ? { user: state.currentUser, access_token: 'mock-token' }
            : null,
        },
        error: null,
      }),
      getUser: async () => ({
        data: { user: state.currentUser },
        error: null,
      }),
      signInWithPassword: async ({ email }: { email: string; password: string }) => {
        const adminMatch = state.admin_users.find(
          (a) => a.email === email && a.is_active === true
        );
        const authMatch = state.authUsers.find((u) => u.email === email);
        const resolved = adminMatch
          ? { id: String(adminMatch.user_id), email: String(adminMatch.email) }
          : authMatch
          ? { id: authMatch.id, email: authMatch.email }
          : null;
        if (!resolved) {
          return { data: { session: null, user: null }, error: { message: 'Invalid credentials' } };
        }
        state.currentUser = resolved;
        const session = { user: state.currentUser, access_token: 'mock-token' };
        listeners.forEach((cb) => cb('SIGNED_IN', session));
        return { data: { session, user: state.currentUser }, error: null };
      },
      signOut: async () => {
        state.currentUser = null;
        listeners.forEach((cb) => cb('SIGNED_OUT', null));
        return { error: null };
      },
      onAuthStateChange: (cb: (event: string, session: unknown) => void) => {
        listeners.add(cb);
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                listeners.delete(cb);
              },
            },
          },
        };
      },
    },
    storage: {
      from: (bucket: string) => ({
        upload: async (path: string, file: Blob | File) => {
          state.storageObjects[bucket] = state.storageObjects[bucket] ?? {};
          state.storageObjects[bucket][path] = file;
          return { data: { path }, error: null };
        },
        getPublicUrl: (path: string) => ({
          data: { publicUrl: `https://mock-storage.local/${bucket}/${path}` },
        }),
        createSignedUrl: async (path: string) => ({
          data: { signedUrl: `https://mock-storage.local/signed/${bucket}/${path}` },
          error: null,
        }),
        remove: async (paths: string[]) => {
          if (state.storageObjects[bucket]) {
            for (const p of paths) delete state.storageObjects[bucket][p];
          }
          return { data: [], error: null };
        },
      }),
    },
  };
}
