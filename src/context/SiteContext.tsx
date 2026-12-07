import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_BUSINESS_SETTINGS,
  DEFAULT_FURNITURE_CATEGORIES,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_PROJECT_CATEGORIES,
  DEFAULT_ROOMS,
} from '../data/defaults';
import { fetchSiteBootstrap } from '../lib/api';
import { isSupabaseConfigured } from '../lib/supabase';
import type {
  BusinessSettings,
  FurnitureCategory,
  HomepageSection,
  ProjectCategory,
  RoomWithZones,
  SocialMediaLink,
} from '../types/database';

interface SiteContextValue {
  settings: BusinessSettings;
  sections: HomepageSection[];
  rooms: RoomWithZones[];
  furnitureCategories: FurnitureCategory[];
  projectCategories: ProjectCategory[];
  socialLinks: SocialMediaLink[];
  loading: boolean;
  schemaMissing: boolean;
  fromLiveDb: boolean;
  supabaseConfigured: boolean;
  refreshSite: (includeAdminDisabled?: boolean) => Promise<void>;
}

const SiteContext = createContext<SiteContextValue>({
  settings: DEFAULT_BUSINESS_SETTINGS,
  sections: DEFAULT_HOMEPAGE_SECTIONS,
  rooms: DEFAULT_ROOMS,
  furnitureCategories: DEFAULT_FURNITURE_CATEGORIES,
  projectCategories: DEFAULT_PROJECT_CATEGORIES,
  socialLinks: [],
  loading: true,
  schemaMissing: false,
  fromLiveDb: false,
  supabaseConfigured: isSupabaseConfigured,
  refreshSite: async () => {},
});

export function useSite(): SiteContextValue {
  return useContext(SiteContext);
}

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_BUSINESS_SETTINGS);
  const [sections, setSections] = useState<HomepageSection[]>(DEFAULT_HOMEPAGE_SECTIONS);
  const [rooms, setRooms] = useState<RoomWithZones[]>(DEFAULT_ROOMS);
  const [furnitureCategories, setFurnitureCategories] = useState<FurnitureCategory[]>(
    DEFAULT_FURNITURE_CATEGORIES
  );
  const [projectCategories, setProjectCategories] = useState<ProjectCategory[]>(
    DEFAULT_PROJECT_CATEGORIES
  );
  const [socialLinks, setSocialLinks] = useState<SocialMediaLink[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [schemaMissing, setSchemaMissing] = useState<boolean>(false);
  const [fromLiveDb, setFromLiveDb] = useState<boolean>(false);

  const refreshSite = useCallback(async (includeAdminDisabled = false) => {
    setLoading(true);
    try {
      const data = await fetchSiteBootstrap(includeAdminDisabled);
      setSettings(data.settings);
      setSections(data.sections);
      setRooms(data.rooms);
      setFurnitureCategories(data.furnitureCategories);
      setProjectCategories(data.projectCategories);
      setSocialLinks(data.socialLinks);
      setSchemaMissing(data.schemaMissing);
      setFromLiveDb(data.fromLiveDb);
    } catch {
      // Keep structural defaults on unexpected network error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSite(false);
  }, [refreshSite]);

  return (
    <SiteContext.Provider
      value={{
        settings,
        sections,
        rooms,
        furnitureCategories,
        projectCategories,
        socialLinks,
        loading,
        schemaMissing,
        fromLiveDb,
        supabaseConfigured: isSupabaseConfigured,
        refreshSite,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
}
