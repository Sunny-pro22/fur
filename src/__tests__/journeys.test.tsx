import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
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

describe('KJL Furniture — Complete End-to-End Customer & Admin Journeys', () => {
  beforeEach(() => {
    mockState = createInitialMockState();
    mockClient = createMockSupabase(mockState);
  });

  it('CUSTOMER JOURNEY: Homepage -> Bedroom -> Empty Bedroom Corner -> Matching Furniture -> Product Details -> Custom Enquiry -> Confirmation', async () => {
    const user = userEvent.setup();
    renderAt('/');

    // 1. Homepage renders heritage headline & Bedroom card
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /Crafting Furniture\. Creating Legacies\./i,
      })
    ).toBeInTheDocument();
    const bedroomLink = await screen.findByRole('link', { name: /Explore Bedroom/i });
    await user.click(bedroomLink);

    // 2. Bedroom page loads -> navigate to 2D Room & Corner Finder
    const finderBtn = await screen.findByRole('link', {
      name: /Explore Bedroom Corners in 2D Finder/i,
    });
    await user.click(finderBtn);

    // 3. Select Empty Bedroom Corner
    const emptyCornerBtn = await screen.findByRole('button', {
      name: /^Select Empty Bedroom Corner$/i,
    });
    await user.click(emptyCornerBtn);

    expect(
      await screen.findByText(/Suitable Furniture for Empty Bedroom Corner/i)
    ).toBeInTheDocument();

    // 4. Open matching furniture item -> Product Details
    const productLinks = await screen.findAllByRole('link', {
      name: 'Aarav Corner Storage Tower',
    });
    await user.click(productLinks[0]);

    expect(
      await screen.findByRole('heading', { name: 'Aarav Corner Storage Tower' })
    ).toBeInTheDocument();
    const enquireLink = await screen.findByRole('link', {
      name: /Enquire About This Furniture/i,
    });
    await user.click(enquireLink);

    // 5. Fill Custom Furniture Enquiry & submit
    await screen.findByRole('heading', { level: 1, name: /Custom Furniture/i });
    await user.type(screen.getByLabelText(/Your Name/i), 'Ananya Kulkarni');
    await user.type(screen.getByLabelText(/Phone \/ WhatsApp Number/i), '+91 98200 12345');
    await user.type(
      screen.getByLabelText(/Approximate Space \/ Dimensions/i),
      '80 cm x 80 cm corner'
    );
    await user.click(screen.getByRole('button', { name: /Submit Furniture Enquiry/i }));

    // 6. Confirmation + WhatsApp summary + persisted enquiry row
    const confirmBox = await screen.findByTestId('enquiry-confirmation');
    expect(confirmBox).toHaveTextContent(/Ananya Kulkarni/);
    expect(confirmBox).toHaveTextContent(/Bedroom/);
    expect(confirmBox).toHaveTextContent(/Empty Bedroom Corner/);
    expect(confirmBox).toHaveTextContent(/Aarav Corner Storage Tower/);

    const waHref = screen.getByTestId('enquiry-whatsapp-link').getAttribute('href') || '';
    expect(decodeURIComponent(waHref)).toContain('Bedroom');
    expect(decodeURIComponent(waHref)).toContain('Empty Bedroom Corner');
    expect(decodeURIComponent(waHref)).toContain('Aarav Corner Storage Tower');

    expect(mockState.enquiries).toHaveLength(1);
    expect(mockState.enquiries[0].room_name).toBe('Bedroom');
    expect(mockState.enquiries[0].zone_name).toBe('Empty Bedroom Corner');
  });

  it('ADMIN JOURNEY: Protected redirect -> Admin Login -> Add Product + Upload Image + Assign Bedroom & Empty Corner + Price + Publish -> Visible on Public Website', async () => {
    const user = userEvent.setup();

    // Unauthenticated access to /admin/products/new redirects to /admin login
    renderAt('/admin/products/new');
    expect(await screen.findByRole('heading', { name: /KJL Owner Admin/i })).toBeInTheDocument();

    // Sign in as registered owner
    await user.type(screen.getByLabelText(/Email Address/i), 'owner@kjlfurnitures.com');
    await user.type(screen.getByLabelText(/Password/i), 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: /Sign In to Dashboard/i }));

    await screen.findByRole('heading', { name: /Owner Business Dashboard/i });

    // Navigate to Add Furniture
    await user.click(screen.getByRole('link', { name: /\+ Add Furniture/i }));
    await screen.findByRole('heading', { name: /New Furniture Piece/i });

    // Upload image via file input
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const mockFile = new File(['fake-bytes'], 'walnut-corner-cabinet.jpg', {
      type: 'image/jpeg',
    });
    await user.upload(fileInput, mockFile);

    await waitFor(() => {
      expect(mockState.media_assets.length).toBeGreaterThan(0);
    });

    // Fill details & price & assign Bedroom + Empty Bedroom Corner
    await user.type(screen.getByLabelText(/Furniture Name/i), 'Teak Corner Curio Cabinet');
    await user.type(screen.getByLabelText(/Price \(INR\)/i), '49500');

    const cornerCheckbox = screen.getByRole('checkbox', { name: 'Empty Bedroom Corner' });
    await user.click(cornerCheckbox);

    const publishButtons = screen.getAllByRole('button', { name: /Create & Publish/i });
    await user.click(publishButtons[0]);
    await screen.findByRole('heading', { level: 1, name: /Furniture Management/i });

    // Verify public Room Finder shows the newly published product under Bedroom -> Empty Bedroom Corner
    cleanup();
    renderAt('/room-finder?room=bedroom&zone=empty-bedroom-corner');
    expect(await screen.findByText('Teak Corner Curio Cabinet')).toBeInTheDocument();
  });

  it('PORTFOLIO JOURNEY: Admin creates Featured Published Project (and Draft stays hidden) -> Appears on Homepage & Portfolio', async () => {
    const user = userEvent.setup();
    mockState.currentUser = { id: 'admin-uuid-1', email: 'owner@kjlfurnitures.com' };

    // Insert a draft project that must stay hidden publicly
    mockState.projects.push({
      id: '00000000-0000-4000-8000-000000000099',
      title: 'Private Unpublished Draft Residence',
      slug: 'private-draft',
      room_category: 'Bedroom Projects',
      room_id: 'room-bedroom',
      client_label: null,
      location: 'Mumbai',
      short_description: 'Draft only',
      description: 'Draft only',
      furniture_used: [],
      highlights: [],
      cover_image_url: '/images/placeholders/room-bedroom.jpg',
      before_image_url: null,
      after_image_url: null,
      completed_on: null,
      is_featured: true,
      status: 'draft',
      sort_order: 1,
    });

    renderAt('/admin/projects/new');
    await screen.findByRole('heading', { name: /Add New Project/i });

    await user.type(screen.getByLabelText(/Project Title/i), 'Juhu Teak Wardrobe Suite');
    await user.type(
      screen.getByLabelText(/Short Summary/i),
      'Custom floor-to-ceiling bedroom joinery.'
    );

    // Upload cover photo ([0] is Batch Upload Gallery Photos, [1] is Main Cover Photograph)
    const coverInput = document.querySelectorAll('input[type="file"]')[1] as HTMLInputElement;
    await user.upload(
      coverInput,
      new File(['cover'], 'juhu-cover.jpg', { type: 'image/jpeg' })
    );

    await waitFor(() => {
      expect(mockState.media_assets.length).toBeGreaterThan(0);
    });

    // Feature on homepage + Publish
    await user.click(
      screen.getByRole('checkbox', {
        name: /Feature on Homepage/i,
      })
    );
    await user.click(screen.getByRole('button', { name: /Publish Project/i }));
    await screen.findByRole('heading', { level: 1, name: /Project Management/i });

    // Switch to anonymous visitor view and inspect Homepage
    cleanup();
    mockState.currentUser = null;
    renderAt('/');
    expect(await screen.findByText('Juhu Teak Wardrobe Suite')).toBeInTheDocument();
    expect(screen.queryByText('Private Unpublished Draft Residence')).not.toBeInTheDocument();
  });

  it('REVIEW JOURNEY: Admin adds Genuine Review -> Approve -> Feature on Homepage -> Appears on Public Homepage', async () => {
    const user = userEvent.setup();
    mockState.currentUser = { id: 'admin-uuid-1', email: 'owner@kjlfurnitures.com' };

    // Add a pending unapproved review that must NOT show publicly
    mockState.reviews.push({
      id: '00000000-0000-4000-8000-000000000088',
      customer_name: 'Pending Reviewer',
      has_name_consent: true,
      location: 'Thane',
      project_or_category: 'Dining Room',
      review_text: 'Still awaiting moderation.',
      photo_url: null,
      review_date: '2026-10-01',
      status: 'pending',
      is_featured: true,
      show_on_homepage: true,
      sort_order: 1,
    });

    renderAt('/admin/reviews');
    await screen.findByRole('heading', { level: 1, name: /Customer Reviews/i });

    await user.click(screen.getByRole('button', { name: /Add Genuine Review/i }));
    await user.type(screen.getByLabelText(/Customer Name/i), 'Suresh Patil');
    await user.type(screen.getByLabelText(/Location/i), 'Nerul, Navi Mumbai');
    await user.type(screen.getByLabelText(/Project or Furniture Category/i), 'Bedroom Wardrobe');
    await user.type(
      screen.getByLabelText(/Review Text/i),
      'Our custom bedroom wardrobe fit the uneven wall cleanly with quiet brass handles.'
    );
    await user.click(screen.getByRole('checkbox', { name: /Show on Homepage/i }));
    await user.click(screen.getByRole('button', { name: /Save Customer Review/i }));

    await screen.findByText(/Suresh Patil/);

    // Switch to anonymous visitor and check Homepage
    cleanup();
    mockState.currentUser = null;
    renderAt('/');
    expect(await screen.findByText(/Suresh Patil/)).toBeInTheDocument();
    expect(
      screen.getByText(/Our custom bedroom wardrobe fit the uneven wall cleanly/i)
    ).toBeInTheDocument();
    expect(screen.queryByText('Pending Reviewer')).not.toBeInTheDocument();
  });
});
