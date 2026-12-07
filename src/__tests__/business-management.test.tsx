import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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

function renderAt(initialRoute: string) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialRoute]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>
  );
}

describe('KJL Furniture — Complete Business Management & Upgrade Tests', () => {
  beforeEach(() => {
    mockState = createInitialMockState();
    mockClient = createMockSupabase(mockState);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('FURNITURE INVENTORY & SAFE DELETE: updates stock quantity, filters out-of-stock, and deletes product without losing customer enquiries', async () => {
    const user = userEvent.setup();
    mockState.currentUser = { id: 'admin-uuid-1', email: 'owner@kjlfurnitures.com' };
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    const targetProduct = mockState.products[0];
    const targetId = String(targetProduct.id);
    const targetName = String(targetProduct.name);

    // Seed a customer enquiry linked to targetProduct
    mockState.enquiries.push({
      id: 'enq-ref-1',
      enquiry_type: 'custom_furniture',
      customer_name: 'Kiran Deshmukh',
      phone: '+91 98111 22334',
      email: 'kiran@example.com',
      room_id: null,
      room_name: 'Bedroom',
      zone_id: null,
      zone_name: null,
      product_id: targetId,
      product_name: targetName,
      project_id: null,
      project_name: null,
      dimensions: '180cm',
      material_preference: 'Teak',
      budget_range: null,
      message: 'Keep this enquiry intact even if SKU is discontinued.',
      reference_image_url: null,
      whatsapp_message: null,
      status: 'new',
      internal_notes: null,
      created_at: new Date().toISOString(),
    });

    renderAt('/admin/inventory');
    await screen.findByRole('heading', { level: 1, name: /Inventory Management/i });

    const qtyInput = await screen.findByLabelText(`Quantity for ${targetName}`);
    await user.clear(qtyInput);
    await user.type(qtyInput, '0');

    const saveButtons = screen.getAllByRole('button', { name: /Save Stock/i });
    await user.click(saveButtons[0]);

    await screen.findByText(/Inventory updated in Supabase/i);
    expect(mockState.products[0].stock_quantity).toBe(0);
    expect(mockState.products[0].in_stock).toBe(false);

    // Navigate to Furniture Management and safely delete the product referenced by an enquiry
    cleanup();
    renderAt('/admin/products');
    await screen.findByRole('heading', { level: 1, name: /Furniture Management/i });

    const deleteBtn = await screen.findByRole('button', { name: `Delete ${targetName}` });
    await user.click(deleteBtn);

    await waitFor(() => {
      expect(mockState.products.some((p) => p.id === targetId)).toBe(false);
    });
    expect(mockState.enquiries).toHaveLength(1);
    expect(mockState.enquiries[0].product_id).toBeNull();
    expect(mockState.enquiries[0].customer_name).toBe('Kiran Deshmukh');
  });

  it('PRICE MANAGEMENT: blocks negative prices, computes discount %, logs history, enforces RLS, and reflects MRP on public details', async () => {
    const user = userEvent.setup();
    mockState.currentUser = { id: 'admin-uuid-1', email: 'owner@kjlfurnitures.com' };

    const targetProduct = mockState.products[0];
    const targetName = String(targetProduct.name);
    const targetSlug = String(targetProduct.slug);

    renderAt('/admin/pricing');
    await screen.findByRole('heading', { level: 1, name: /Price Management/i });

    const mrpInput = await screen.findByLabelText(`Original MRP for ${targetName}`);
    const modeSelect = screen.getByLabelText(`Pricing mode for ${targetName}`);
    const sellInput = screen.getByLabelText(`Selling price for ${targetName}`);

    await user.selectOptions(modeSelect, 'fixed');

    // 1. Attempt negative price -> prevented
    fireEvent.change(mrpInput, { target: { value: '60000' } });
    fireEvent.change(sellInput, { target: { value: '-500' } });
    const updateButtons = screen.getAllByRole('button', { name: /^Update$/i });
    await user.click(updateButtons[0]);

    expect(
      await screen.findByText(new RegExp(`Negative prices are not allowed for "${targetName}"`, 'i'))
    ).toBeInTheDocument();

    // 2. Valid MRP (60000) & discounted selling price (48000 -> 20% off) + reason
    fireEvent.change(sellInput, { target: { value: '48000' } });
    const reasonInputs = screen.getAllByPlaceholderText(/Reason \(optional\)/i);
    await user.type(reasonInputs[0], 'Festive Atelier Offer');
    await user.click(updateButtons[0]);

    await screen.findByText(/recorded change history/i);
    expect(mockState.products[0].original_price_inr).toBe(60000);
    expect(mockState.products[0].price_inr).toBe(48000);
    expect(mockState.products[0].discount_percent).toBe(20);
    expect(mockState.product_price_history).toHaveLength(1);
    expect(mockState.product_price_history[0].change_reason).toBe('Festive Atelier Offer');
    expect(await screen.findByText('Festive Atelier Offer')).toBeInTheDocument();

    // 3. Switch to anonymous visitor: verify RLS blocks public price history SELECT & public page shows discount
    mockState.currentUser = null;
    const { data: anonHist } = await mockClient.from('product_price_history').select('*');
    expect(anonHist).toEqual([]);

    cleanup();
    renderAt(`/furniture/${targetSlug}`);
    expect(await screen.findByRole('heading', { level: 1, name: targetName })).toBeInTheDocument();
    expect(await screen.findByText('Save 20%')).toBeInTheDocument();
    expect(screen.getByText(/₹60,000/)).toBeInTheDocument();
    expect(screen.getByText(/₹48,000/)).toBeInTheDocument();
  });

  it('PROJECT PORTFOLIO LIFECYCLE: separates Recent, Ongoing, Completed & Past projects, shows Related Projects, and submits linked project enquiry', async () => {
    const user = userEvent.setup();
    const recentIso = new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    mockState.projects.push(
      {
        id: 'proj-ongoing-1',
        title: 'Bandra Ongoing Teak Library',
        slug: 'bandra-ongoing-teak-library',
        room_category: 'Living Room Interiors',
        category_id: null,
        room_id: 'room-living',
        client_label: 'Residence Study',
        location: 'Bandra West, Mumbai',
        short_description: 'Floor-to-ceiling bookwall under joinery.',
        description: 'Workshop assembly in progress.',
        furniture_used: ['Solid Teak Bookwall'],
        highlights: [],
        cover_image_url: '/images/placeholders/room-living.jpg',
        before_image_url: null,
        after_image_url: null,
        start_date: recentIso,
        completed_on: null,
        project_status: 'ongoing',
        is_featured: false,
        status: 'published',
        sort_order: 1,
        created_at: new Date().toISOString(),
      },
      {
        id: 'proj-recent-1',
        title: 'Malabar Hill Recent Dining',
        slug: 'malabar-hill-recent-dining',
        room_category: 'Residential Furniture',
        category_id: null,
        room_id: 'room-dining',
        client_label: 'Private Home',
        location: 'South Mumbai',
        short_description: 'Eight-seater Burmateak dining table.',
        description: 'Recently delivered dining suite.',
        furniture_used: ['8-Seater Dining Table'],
        highlights: ['Hand-rubbed wax polish'],
        cover_image_url: '/images/placeholders/room-dining.jpg',
        before_image_url: null,
        after_image_url: null,
        start_date: null,
        completed_on: recentIso,
        project_status: 'completed',
        is_featured: true,
        status: 'published',
        sort_order: 2,
        created_at: new Date().toISOString(),
      },
      {
        id: 'proj-past-1',
        title: 'Juhu Heritage Past Residence',
        slug: 'juhu-heritage-past-residence',
        room_category: 'Residential Furniture',
        category_id: null,
        room_id: 'room-bedroom',
        client_label: 'Villa Joinery',
        location: 'Juhu, Mumbai',
        short_description: 'Archive 2023 installation.',
        description: 'Completed in 2023.',
        furniture_used: ['Teak Wardrobe'],
        highlights: [],
        cover_image_url: '/images/placeholders/room-bedroom.jpg',
        before_image_url: null,
        after_image_url: null,
        start_date: null,
        completed_on: '2023-05-10',
        project_status: 'completed',
        is_featured: false,
        status: 'published',
        sort_order: 3,
        created_at: '2023-05-10T10:00:00.000Z',
      },
      {
        id: 'proj-draft-hidden',
        title: 'Hidden Workshop Draft',
        slug: 'hidden-workshop-draft',
        room_category: 'Residential Furniture',
        category_id: null,
        room_id: null,
        client_label: null,
        location: 'Thane',
        short_description: 'Draft',
        description: 'Draft',
        furniture_used: [],
        highlights: [],
        cover_image_url: '/images/placeholders/room-bedroom.jpg',
        before_image_url: null,
        after_image_url: null,
        start_date: null,
        completed_on: null,
        project_status: 'ongoing',
        is_featured: false,
        status: 'draft',
        sort_order: 4,
      }
    );

    renderAt('/projects');
    expect(await screen.findByText('Malabar Hill Recent Dining')).toBeInTheDocument();
    expect(screen.getByText('Bandra Ongoing Teak Library')).toBeInTheDocument();
    expect(screen.getByText('Juhu Heritage Past Residence')).toBeInTheDocument();
    expect(screen.queryByText('Hidden Workshop Draft')).not.toBeInTheDocument();

    // Ongoing tab
    await user.click(screen.getByRole('button', { name: 'Ongoing Projects' }));
    expect(screen.getByText('Bandra Ongoing Teak Library')).toBeInTheDocument();
    expect(screen.queryByText('Malabar Hill Recent Dining')).not.toBeInTheDocument();

    // Recent tab
    await user.click(screen.getByRole('button', { name: 'Recent Projects' }));
    expect(screen.getByText('Malabar Hill Recent Dining')).toBeInTheDocument();
    expect(screen.queryByText('Juhu Heritage Past Residence')).not.toBeInTheDocument();

    // Completed tab
    await user.click(screen.getByRole('button', { name: 'Completed Projects' }));
    expect(screen.getByText('Malabar Hill Recent Dining')).toBeInTheDocument();
    expect(screen.getByText('Juhu Heritage Past Residence')).toBeInTheDocument();
    expect(screen.queryByText('Bandra Ongoing Teak Library')).not.toBeInTheDocument();

    // Past tab
    await user.click(screen.getByRole('button', { name: 'Past Projects' }));
    expect(screen.getByText('Juhu Heritage Past Residence')).toBeInTheDocument();
    expect(screen.queryByText('Malabar Hill Recent Dining')).not.toBeInTheDocument();

    // Visit Project detail -> Related Projects + Custom Enquiry link
    cleanup();
    renderAt('/projects/malabar-hill-recent-dining');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Malabar Hill Recent Dining' })
    ).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Related Projects' })).toBeInTheDocument();
    expect(screen.getByText('Juhu Heritage Past Residence')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /Enquire About a Similar Project/i }));
    await screen.findByText(/Project inspiration attached:/i);

    await user.type(screen.getByLabelText(/Your Name/i), 'Meera Nair');
    await user.type(screen.getByLabelText(/Phone \/ WhatsApp Number/i), '+91 98222 33445');
    await user.click(screen.getByRole('button', { name: /Submit Furniture Enquiry/i }));

    await screen.findByTestId('enquiry-confirmation');
    expect(mockState.enquiries[0].project_id).toBe('proj-recent-1');
    expect(mockState.enquiries[0].project_name).toBe('Malabar Hill Recent Dining');
  });

  it('CATEGORY CRUD: adds Furniture & Project categories from DB admin and reflects in public filters', async () => {
    const user = userEvent.setup();
    mockState.currentUser = { id: 'admin-uuid-1', email: 'owner@kjlfurnitures.com' };

    renderAt('/admin/categories');
    await screen.findByRole('heading', { level: 1, name: /Category Management/i });

    await user.click(screen.getByRole('button', { name: /Add Furniture Category/i }));
    await user.type(screen.getByLabelText(/Category Name/i), 'Study Desks');
    await user.click(screen.getByRole('button', { name: /Save Category/i }));
    await screen.findByText(/Saved furniture category "Study Desks"/i);
    expect(mockState.furniture_categories.some((c) => c.name === 'Study Desks')).toBe(true);

    await user.click(screen.getByRole('button', { name: /Project Categories/i }));
    await user.click(screen.getByRole('button', { name: /Add Project Category/i }));
    await user.type(screen.getByLabelText(/Category Name/i), 'Penthouse Interiors');
    await user.click(screen.getByRole('button', { name: /Save Category/i }));
    await screen.findByText(/Saved project category "Penthouse Interiors"/i);
    expect(mockState.project_categories.some((c) => c.name === 'Penthouse Interiors')).toBe(true);

    // Public Catalogue reflects new Furniture Category dynamically
    cleanup();
    mockState.currentUser = null;
    renderAt('/furniture');
    const catSelect = await screen.findByLabelText(/Filter by furniture category/i);
    expect(catSelect).toHaveTextContent('Study Desks');

    // Public Projects reflects new Project Category dynamically
    cleanup();
    renderAt('/projects');
    const projCatSelect = await screen.findByLabelText(/Filter projects by category/i);
    expect(projCatSelect).toHaveTextContent('Penthouse Interiors');
  });

  it('CUSTOMER ENQUIRIES: searches leads, transitions status to converted, and deletes spam with confirmation', async () => {
    const user = userEvent.setup();
    mockState.currentUser = { id: 'admin-uuid-1', email: 'owner@kjlfurnitures.com' };
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    mockState.enquiries.push(
      {
        id: 'enq-real-1',
        enquiry_type: 'custom_furniture',
        customer_name: 'Ananya Verma',
        phone: '+91 98200 55501',
        email: 'ananya@example.com',
        room_id: null,
        room_name: 'Living Room',
        zone_id: null,
        zone_name: 'TV Wall',
        product_id: null,
        product_name: null,
        project_id: 'proj-worli',
        project_name: 'Worli Seaface Residence',
        dimensions: '300cm',
        material_preference: 'Burma Teak',
        budget_range: null,
        message: 'Need site visit next week',
        reference_image_url: null,
        whatsapp_message: null,
        status: 'new',
        internal_notes: null,
        created_at: new Date().toISOString(),
      },
      {
        id: 'enq-spam-2',
        enquiry_type: 'general_contact',
        customer_name: 'Spam Bot Promo',
        phone: '+91 00000 00000',
        email: null,
        room_id: null,
        room_name: null,
        zone_id: null,
        zone_name: null,
        product_id: null,
        product_name: null,
        project_id: null,
        project_name: null,
        dimensions: null,
        material_preference: null,
        budget_range: null,
        message: 'SEO spam link',
        reference_image_url: null,
        whatsapp_message: null,
        status: 'new',
        internal_notes: null,
        created_at: new Date(Date.now() - 1000).toISOString(),
      }
    );

    renderAt('/admin/enquiries');
    await screen.findByRole('heading', { name: 'Ananya Verma' });

    const searchBox = screen.getByLabelText(/Search customer enquiries/i);
    await user.type(searchBox, 'Worli');
    expect(screen.queryByText('Spam Bot Promo')).not.toBeInTheDocument();

    // Update Ananya Verma to converted
    await user.selectOptions(screen.getByLabelText(/Enquiry Status/i), 'converted');
    await user.type(
      screen.getByLabelText(/Internal Workshop Notes/i),
      'Advance received and workshop drawing approved.'
    );
    await user.click(screen.getByRole('button', { name: /Update Enquiry/i }));
    await screen.findByText(/Enquiry status and internal notes saved/i);

    const updated = mockState.enquiries.find((e) => e.id === 'enq-real-1');
    expect(updated?.status).toBe('converted');
    expect(updated?.internal_notes).toMatch(/Advance received/i);

    // Clear search, select Spam Bot Promo, and delete
    await user.clear(searchBox);
    await user.click(screen.getByRole('button', { name: /Spam Bot Promo/i }));
    await user.click(screen.getByRole('button', { name: /Delete Enquiry/i }));

    await waitFor(() => {
      expect(mockState.enquiries.some((e) => e.id === 'enq-spam-2')).toBe(false);
    });
  });

  it('WEBSITE SETTINGS: toggles Promotional Banner on Homepage and hides Portfolio publicly when disabled', async () => {
    const user = userEvent.setup();
    mockState.currentUser = { id: 'admin-uuid-1', email: 'owner@kjlfurnitures.com' };

    renderAt('/admin/settings');
    await screen.findByRole('heading', { level: 1, name: /Business Information & Website Settings/i });

    await user.click(
      screen.getByRole('checkbox', {
        name: /Show Promotional \/ Seasonal Banner on Public Homepage/i,
      })
    );
    await user.type(
      screen.getByPlaceholderText(/Custom solid-teak orders now open/i),
      'Solid Teak Custom Orders Open for December'
    );
    await user.click(
      screen.getByRole('checkbox', {
        name: /Show Public Project Portfolio/i,
      })
    );
    await user.click(screen.getByRole('button', { name: /^Save Settings$/i }));
    await screen.findByText(/Business settings saved/i);

    cleanup();
    mockState.currentUser = null;
    renderAt('/');
    expect(
      await screen.findByText('Solid Teak Custom Orders Open for December')
    ).toBeInTheDocument();

    cleanup();
    renderAt('/projects');
    expect(
      await screen.findByRole('heading', { name: /Portfolio Temporarily Private/i })
    ).toBeInTheDocument();
  });

  it('ADMIN AUTH DIAGNOSTICS: distinguishes schema-missing vs unregistered user without loop, then permits registered owner', async () => {
    const user = userEvent.setup();

    // 1. Simulate signed-in user when supabase/complete_setup.sql hasn't been executed
    mockState.simulateAdminSchemaMissing = true;
    mockState.currentUser = { id: 'admin-uuid-1', email: 'owner@kjlfurnitures.com' };
    renderAt('/admin');
    const schemaMatches = await screen.findAllByText(/supabase\/complete_setup\.sql/i);
    expect(schemaMatches.length).toBeGreaterThan(0);
    expect(screen.queryByRole('heading', { name: /Owner Business Dashboard/i })).not.toBeInTheDocument();

    // 2. Schema exists, but authenticated user is NOT in admin_users
    cleanup();
    mockState.simulateAdminSchemaMissing = false;
    mockState.currentUser = null;
    mockState.authUsers.push({ id: 'unregistered-user-99', email: 'staff@example.com' });

    renderAt('/admin');
    await screen.findByRole('heading', { name: /KJL Owner Admin/i });
    await user.type(screen.getByLabelText(/Email Address/i), 'staff@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'AnyPassword123!');
    await user.click(screen.getByRole('button', { name: /Sign In to Dashboard/i }));

    expect(
      await screen.findByText(/not registered as an active administrator in public\.admin_users/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/insert into public\.admin_users/i)).toHaveTextContent(
      'staff@example.com'
    );
    expect(screen.queryByRole('heading', { name: /Owner Business Dashboard/i })).not.toBeInTheDocument();

    // 3. Sign out and sign in as registered owner -> enters dashboard
    await user.click(screen.getByRole('button', { name: /Sign out & switch account/i }));
    const emailInput = screen.getByLabelText(/Email Address/i);
    const pwdInput = screen.getByLabelText(/Password/i);
    await user.clear(emailInput);
    await user.clear(pwdInput);
    await user.type(emailInput, 'owner@kjlfurnitures.com');
    await user.type(pwdInput, 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: /Sign In to Dashboard/i }));

    expect(
      await screen.findByRole('heading', { name: /Owner Business Dashboard/i })
    ).toBeInTheDocument();
  });
});
