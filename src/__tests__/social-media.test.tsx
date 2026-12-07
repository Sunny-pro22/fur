import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { createInitialMockState, createMockSupabase, type MockDbState } from './mockSupabase';

let mockState: MockDbState;
let mockClient: ReturnType<typeof createMockSupabase>;

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: true,
  get supabase() {
    return mockClient;
  },
  requireSupabase: () => mockClient,
}));

import { AppProviders, AppRoutes } from '../App';

const SAMPLE_PROFILES = [
  {
    platform: 'instagram',
    label: 'Instagram',
    username: '@kjl_furniture',
    url: 'https://www.instagram.com/kjl_furniture?cnvx=MWEyNHJjMmV6N2FwbQ==',
  },
  {
    platform: 'facebook',
    label: 'Facebook',
    username: 'KJL Furniture',
    url: 'https://www.facebook.com/share/1DCT9mPkXK/',
  },
  {
    platform: 'pinterest',
    label: 'Pinterest',
    username: 'KJL Furniture',
    url: 'https://pin.it/1H6MfSnUd',
  },
  {
    platform: 'linkedin',
    label: 'LinkedIn',
    username: 'Kajal Furniture',
    url: 'https://www.linkedin.com/in/kajal-furniture-undefined-bb8637454?utm_source=share_via&utm_content=profile&utm_medium=member_android',
  },
  {
    platform: 'x',
    label: 'X (Twitter)',
    username: '@KajalFurniture7',
    url: 'https://x.com/KajalFurniture7',
  },
  {
    platform: 'youtube',
    label: 'YouTube',
    username: '@KajalFurniture',
    url: 'https://www.youtube.com/@KajalFurniture',
  },
] as const;

function renderAt(initialRoute: string) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialRoute]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>
  );
}

describe('KJL Furniture — Social Media Integration & RLS Security', () => {
  beforeEach(() => {
    mockState = createInitialMockState();
    mockClient = createMockSupabase(mockState);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('configures all 6 social profiles in Admin, displays SVG links with secure attributes in Header/Drawer/Footer/Contact, toggles visibility, updates URL, reorders, and removes', async () => {
    const user = userEvent.setup();
    mockState.currentUser = { id: 'admin-uuid-1', email: 'owner@kjlfurnitures.com' };
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    // 1. Open Admin Social Media Settings & populate all 6 platforms
    renderAt('/admin/social');
    await screen.findByRole('heading', { level: 1, name: /Social Media Settings/i });

    for (const profile of SAMPLE_PROFILES) {
      const urlInput = await screen.findByLabelText(`${profile.label} Profile URL`);
      const handleInput = await screen.findByLabelText(`${profile.label} Username / Handle`);
      const enableCheckbox = await screen.findByLabelText(`Enable ${profile.label}`);

      fireEvent.change(urlInput, { target: { value: profile.url } });
      fireEvent.change(handleInput, { target: { value: profile.username } });
      if (!(enableCheckbox as HTMLInputElement).checked) {
        await user.click(enableCheckbox);
      }
    }

    await user.click(screen.getByRole('button', { name: /Save Social Media Settings/i }));
    await screen.findByText(/Social media profiles saved and updated across the public website\./i);

    expect(mockState.social_media_links).toHaveLength(6);
    expect(mockState.social_media_links.map((r) => r.platform)).toEqual([
      'instagram',
      'facebook',
      'pinterest',
      'linkedin',
      'x',
      'youtube',
    ]);

    // 2. Verify public homepage Header, Mobile Drawer & Footer render all 6 SVG icons with secure external link attributes
    cleanup();
    mockState.currentUser = null;
    renderAt('/');

    const headerSocialNav = await screen.findByRole('navigation', {
      name: 'Header social media links',
    });
    const footerSocialNav = await screen.findByRole('navigation', {
      name: 'Footer social media links',
    });

    for (const nav of [headerSocialNav, footerSocialNav]) {
      const links = within(nav).getAllByRole('link');
      expect(links).toHaveLength(6);
      links.forEach((anchor, idx) => {
        expect(anchor.getAttribute('href')).toBe(SAMPLE_PROFILES[idx].url);
        expect(anchor.getAttribute('target')).toBe('_blank');
        expect(anchor.getAttribute('rel')).toBe('noopener noreferrer');
        expect(anchor.querySelector('svg')).not.toBeNull();
      });
    }

    // Also open mobile navigation drawer and verify social icons inside drawer
    const openMenuBtn = screen.getByRole('button', { name: /Open navigation menu/i });
    await user.click(openMenuBtn);
    const drawerNav = await screen.findByRole('navigation', {
      name: 'Mobile social media links',
    });
    expect(within(drawerNav).getAllByRole('link')).toHaveLength(6);

    // 3. Verify Contact page renders all 6 handles & links
    cleanup();
    renderAt('/contact');
    const contactSocialNav = await screen.findByRole('navigation', {
      name: 'Contact social media profiles',
    });
    const contactLinks = within(contactSocialNav).getAllByRole('link');
    expect(contactLinks).toHaveLength(6);
    expect(within(contactSocialNav).getByText('@kjl_furniture')).toBeInTheDocument();
    expect(within(contactSocialNav).getByText('@KajalFurniture')).toBeInTheDocument();

    // 4. Re-enter Admin: disable Pinterest, update Instagram URL, move LinkedIn up before Pinterest (or up 1 slot), remove X
    cleanup();
    mockState.currentUser = { id: 'admin-uuid-1', email: 'owner@kjlfurnitures.com' };
    renderAt('/admin/social');
    await screen.findByRole('heading', { level: 1, name: /Social Media Settings/i });

    // Disable Pinterest
    const pinterestToggle = await screen.findByLabelText('Enable Pinterest');
    await user.click(pinterestToggle);
    expect((pinterestToggle as HTMLInputElement).checked).toBe(false);

    // Update Instagram URL
    const updatedIgUrl = 'https://www.instagram.com/kjl_furniture/';
    const igUrlInput = await screen.findByLabelText('Instagram Profile URL');
    fireEvent.change(igUrlInput, { target: { value: updatedIgUrl } });

    // Move LinkedIn up twice (from index 3 -> 2 -> 1, placing it second right after Instagram)
    await user.click(screen.getByRole('button', { name: 'Move LinkedIn up' }));
    await user.click(screen.getByRole('button', { name: 'Move LinkedIn up' }));

    // Save changes
    await user.click(screen.getByRole('button', { name: /Save Social Media Settings/i }));
    await screen.findByText(/Social media profiles saved and updated across the public website\./i);

    // Remove X (Twitter)
    await user.click(screen.getByRole('button', { name: 'Remove X (Twitter)' }));
    await screen.findByText(/Removed X \(Twitter\) link\./i);

    await waitFor(() => {
      expect(mockState.social_media_links.some((r) => r.platform === 'x')).toBe(false);
    });

    // 5. Verify public Contact page reflects disabled Pinterest, updated Instagram URL, removed X, and new LinkedIn order
    cleanup();
    mockState.currentUser = null;
    renderAt('/contact');

    const updatedContactNav = await screen.findByRole('navigation', {
      name: 'Contact social media profiles',
    });
    const visibleAnchors = within(updatedContactNav).getAllByRole('link');
    // 6 initially - 1 disabled (pinterest) - 1 removed (x) = 4 active visible
    expect(visibleAnchors).toHaveLength(4);
    expect(visibleAnchors.map((a) => a.getAttribute('data-platform'))).toEqual([
      'instagram',
      'linkedin',
      'facebook',
      'youtube',
    ]);
    expect(visibleAnchors[0].getAttribute('href')).toBe(updatedIgUrl);
  }, 15000);

  it('rejects invalid non-http profile URLs cleanly without saving corrupt state', async () => {
    const user = userEvent.setup();
    mockState.currentUser = { id: 'admin-uuid-1', email: 'owner@kjlfurnitures.com' };

    renderAt('/admin/social');
    await screen.findByRole('heading', { level: 1, name: /Social Media Settings/i });

    const igInput = await screen.findByLabelText('Instagram Profile URL');
    await user.type(igInput, 'javascript:alert(1)');
    await user.click(screen.getByRole('button', { name: /Save Social Media Settings/i }));

    await screen.findByText(
      /Please enter a valid http:\/\/ or https:\/\/ profile URL for Instagram\./i
    );
    expect(mockState.social_media_links).toHaveLength(0);
  });

  it('enforces RLS: anonymous and non-admin authenticated users can only read active links and cannot modify or delete social_media_links', async () => {
    mockState.social_media_links.push(
      {
        id: 'sm-1',
        platform: 'instagram',
        username: '@kjl_furniture',
        profile_url: 'https://www.instagram.com/kjl_furniture?cnvx=MWEyNHJjMmV6N2FwbQ==',
        is_active: true,
        display_order: 1,
      },
      {
        id: 'sm-2',
        platform: 'x',
        username: '@KajalFurniture7',
        profile_url: 'https://x.com/KajalFurniture7',
        is_active: false,
        display_order: 2,
      }
    );

    // Anonymous user: sees only active link
    mockState.currentUser = null;
    const anonSelect = await mockClient
      .from('social_media_links')
      .select('*')
      .order('display_order', { ascending: true });
    expect((anonSelect.data as Array<{ platform: string }>).map((r) => r.platform)).toEqual([
      'instagram',
    ]);

    const anonUpsert = await mockClient.from('social_media_links').upsert(
      {
        platform: 'youtube',
        username: '@hack',
        profile_url: 'https://youtube.com/@hack',
        is_active: true,
        display_order: 3,
      },
      { onConflict: 'platform' }
    );
    expect(anonUpsert.error).not.toBeNull();

    // Signed-in regular (non-admin) customer: still denied write access
    mockState.authUsers.push({ id: 'customer-uuid-1', email: 'visitor@example.com' });
    mockState.currentUser = { id: 'customer-uuid-1', email: 'visitor@example.com' };

    const userUpdate = await mockClient
      .from('social_media_links')
      .update({ profile_url: 'https://evil.example.com' })
      .eq('platform', 'instagram');
    expect(userUpdate.error).not.toBeNull();

    const userDelete = await mockClient
      .from('social_media_links')
      .delete()
      .eq('platform', 'instagram');
    expect(userDelete.error).not.toBeNull();

    expect(mockState.social_media_links[0].profile_url).toBe(
      'https://www.instagram.com/kjl_furniture?cnvx=MWEyNHJjMmV6N2FwbQ=='
    );
  });
});
