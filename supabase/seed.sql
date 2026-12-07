-- ============================================================================
-- KJL Furniture — Initial Seed Data (Idempotent)
-- Note: Zero fabricated customer projects and zero fake customer reviews.
-- Starter catalogue items & rooms use visual placeholders (is_placeholder_image = true)
-- that the owner can replace from the Admin Dashboard at any time.
-- ============================================================================

-- 0. Database-Driven Furniture & Project Categories
insert into public.furniture_categories (name, slug, description, image_url, is_active, sort_order) values
  ('Sofas',             'sofas',             'Deep-seated architectural sofas and corner lounge seating.',             '/images/placeholders/room-living.jpg',   true, 1),
  ('Beds',              'beds',              'Solid-wood platform beds and upholstered headboard frames.',             '/images/placeholders/room-bedroom.jpg',  true, 2),
  ('Wardrobes',         'wardrobes',         'Tailored sliding, hinged, and fluted floor-to-ceiling wardrobes.',       '/images/placeholders/room-wardrobe.jpg', true, 3),
  ('Dining Tables',     'dining-tables',     'Hand-planed walnut and teak tables proportioned for family dining.',    '/images/placeholders/room-dining.jpg',   true, 4),
  ('Chairs',            'chairs',            'Sculpted dining chairs, accent armchairs, and reading seating.',         '/images/placeholders/hero-interior.jpg', true, 5),
  ('Office Furniture',  'office-furniture',  'Executive writing desks, study workstations, and library walls.',        '/images/placeholders/room-office.jpg',   true, 6),
  ('TV Units',          'tv-units',          'Architectural media consoles with concealed cable management.',          '/images/placeholders/room-living.jpg',   true, 7),
  ('Coffee Tables',     'coffee-tables',     'Low-profile solid wood centre tables and nesting side tables.',          '/images/placeholders/craft-joinery.jpg', true, 8),
  ('Custom Furniture',  'custom-furniture',  'Made-to-measure corner cabinets, alcoves, and bespoke joinery.',         '/images/placeholders/room-custom.jpg',   true, 9)
on conflict (slug) do nothing;

insert into public.project_categories (name, slug, description, is_active, sort_order) values
  ('Residential Furniture',  'residential-furniture',  'Complete private home furnishing and solid-wood joinery.',          true, 1),
  ('Commercial Furniture',   'commercial-furniture',   'Custom timber cabinetry and seating for studios and showrooms.',    true, 2),
  ('Office Furniture',       'office-furniture',       'Executive workstations, meeting tables, and wall libraries.',       true, 3),
  ('Bedroom Interiors',      'bedroom-interiors',      'Beds, bedside units, dressing corners, and full-wall wardrobes.',   true, 4),
  ('Living Room Interiors',  'living-room-interiors',  'TV console walls, seating, display shelving, and corner units.',   true, 5),
  ('Modular Kitchen',        'modular-kitchen',        'Precision kitchen cabinetry, pantry tall units, and hardware.',     true, 6),
  ('Custom Furniture',       'custom-furniture',       'Bespoke one-of-a-kind commissions tailored to room geometry.',     true, 7),
  ('Hotel Furniture',        'hotel-furniture',        'Boutique hospitality suites, headboards, desks, and dining.',       true, 8),
  ('Other',                  'other',                  'Special architectural carpentry and restoration commissions.',        true, 9)
on conflict (slug) do nothing;

-- 1. Business Settings
insert into public.business_settings (
  id,
  business_name,
  heritage_statement,
  founded_year,
  logo_url,
  tagline,
  about_heading,
  about_body,
  business_history,
  phone,
  whatsapp_number,
  email,
  secondary_email,
  address,
  opening_hours,
  social_links,
  footer_content,
  craftsmanship_pillars,
  legacy_milestones
) values (
  1,
  'KJL Furniture',
  'Since 1986',
  1986,
  '/flogo.png',
  'Crafting Furniture. Creating Legacies.',
  'Four Decades of Craftsmanship. Countless Spaces Made Special.',
  'Since 1986, KJL Furniture has shaped residential interiors with thoughtful design, seasoned timber, and made-to-fit proportions built for real homes.',
  'Every milestone below can be customised directly through the KJL Admin Dashboard with genuine workshop photographs and family history notes.',
  '+91 91529 71707',
  '919152971707',
  'team@kjlfurnitures.com',
  'info@kjlfurnitures.com',
  'Digha Gaon, Navi Mumbai 400708',
  'Monday – Saturday · 10:00 AM – 7:00 PM (Showroom & Workshop Visits by Appointment)',
  '{"instagram": "", "facebook": "", "pinterest": "", "youtube": ""}'::jsonb,
  'Handcrafted since 1986. Thoughtfully built around your rooms, corners, and daily life.',
  '[
    {
      "id": "pillar-timber",
      "title": "Timber Selection",
      "subtitle": "Grain, seasoning & proportion",
      "description": "Every board is inspected for grain continuity, moisture balance, and structural character before it meets the bench.",
      "image_url": "/images/placeholders/craft-workshop.jpg"
    },
    {
      "id": "pillar-joinery",
      "title": "Joinery & Structure",
      "subtitle": "Clean edges & traditional joints",
      "description": "Precision mortise-and-tenon, dovetail drawers, and flush edges engineered for quiet, dependable daily use.",
      "image_url": "/images/placeholders/craft-joinery.jpg"
    },
    {
      "id": "pillar-finishing",
      "title": "Finishing & Installation",
      "subtitle": "Warm hand-rubbed surfaces & tailored fit",
      "description": "Careful sanding, warm matte finishes, and measured installation designed around your walls and room clearances.",
      "image_url": "/images/placeholders/room-wardrobe.jpg"
    }
  ]'::jsonb,
  '[
    {
      "id": "ms-1",
      "phase": "Chapter 01",
      "title": "Where It Began",
      "description": "Our journey began in 1986 with a hands-on workshop grounded in solid carpentry, patience, and honest workmanship.",
      "image_url": "/images/placeholders/craft-workshop.jpg"
    },
    {
      "id": "ms-2",
      "phase": "Chapter 02",
      "title": "Learning the Craft",
      "description": "Years spent refining timber seasoning, joinery precision, and enduring proportions across everyday home pieces.",
      "image_url": "/images/placeholders/craft-joinery.jpg"
    },
    {
      "id": "ms-3",
      "phase": "Chapter 03",
      "title": "Growing Through Experience",
      "description": "Working closely with families and architects taught us how real homes use every wall, alcove, and quiet corner.",
      "image_url": "/images/placeholders/room-living.jpg"
    },
    {
      "id": "ms-4",
      "phase": "Chapter 04",
      "title": "Bringing New Designs to Life",
      "description": "Blending timeless wood warmth with contemporary storage, clean hardware, and custom room-specific layouts.",
      "image_url": "/images/placeholders/room-wardrobe.jpg"
    },
    {
      "id": "ms-5",
      "phase": "Chapter 05",
      "title": "Continuing the Legacy",
      "description": "Today, KJL Furniture crafts made-to-fit furniture tailored to the exact measurements and rhythm of your home.",
      "image_url": "/images/placeholders/hero-interior.jpg"
    }
  ]'::jsonb
)
on conflict (id) do update set
  business_name = excluded.business_name,
  heritage_statement = excluded.heritage_statement;

-- 2. Homepage Sections
insert into public.homepage_sections (
  section_key, label, is_enabled, sort_order, eyebrow, headline, subheadline, description,
  primary_cta_label, primary_cta_href, secondary_cta_label, secondary_cta_href, image_url
) values
  (
    'hero', 'Hero Experience', true, 1,
    'Handcrafted Since 1986',
    'Crafting Furniture. Creating Legacies.',
    'Since 1986, we have believed that great furniture is more than what fills a room. It is what makes a space feel like home.',
    'Every space has a story. We bring it to life with thoughtfully designed furniture, skilled craftsmanship and attention to every detail.',
    'Explore Our Furniture', '/furniture',
    'Discover Our Story', '/our-story',
    '/images/placeholders/hero-interior.jpg'
  ),
  (
    'legacy', 'Our Legacy', true, 2,
    'Our Heritage',
    'Four Decades of Craftsmanship. Countless Spaces Made Special.',
    'Made for your space. Built to last.',
    'From our founding bench in 1986 to custom-fitted homes today, our craft has always centred on measured proportions and personal care.',
    'Read Our Story', '/our-story',
    null, null,
    '/images/placeholders/craft-workshop.jpg'
  ),
  (
    'craftsmanship', 'Craftsmanship You Can See', true, 3,
    'Detail & Materiality',
    'Quality you can see. Craftsmanship you can trust.',
    'Thoughtful timber selection, clean joinery, and hand-finished surfaces.',
    'Look closely at the grain alignment, crisp edges, flush drawer reveals, and solid construction behind every KJL piece.',
    'Explore Custom Furniture', '/custom-enquiry',
    null, null,
    '/images/placeholders/craft-joinery.jpg'
  ),
  (
    'rooms', 'Explore Furniture by Room', true, 4,
    'Curated by Space',
    'Find the Right Furniture for Every Room.',
    'Furniture designed around the way you live.',
    'Browse collections tailored to the function, scale, and atmosphere of every room in your home.',
    'View All Furniture', '/furniture',
    null, null,
    '/images/placeholders/room-living.jpg'
  ),
  (
    'room_finder', 'Room & Corner Finder', true, 5,
    'Interactive Space Discovery',
    'Match Furniture to Your Exact Wall or Corner.',
    'Select a room, point to an empty corner or wall, and discover pieces proportioned to fit.',
    'No two homes share identical wall lengths or empty corners. Start from your room and explore suitable designs or commission exact dimensions.',
    'Open Room & Corner Finder', '/room-finder',
    'Request Custom Dimensions', '/custom-enquiry',
    '/images/placeholders/room-bedroom.jpg'
  ),
  (
    'projects', 'Our Best Projects', true, 6,
    'Completed Spaces',
    'Spaces We''ve Had the Privilege to Create.',
    'Real residential woodwork, custom wardrobes, and whole-room furniture installations.',
    'Explore finished projects curated by our team — published only when real photographs and project details are ready.',
    'Explore Our Projects', '/projects',
    null, null,
    '/images/placeholders/room-dining.jpg'
  ),
  (
    'reviews', 'Customer Experiences', true, 7,
    'Client Reflections',
    'Built on Trust. Remembered for Generations.',
    'Approved feedback shared with consent by KJL Furniture homeowners.',
    'Every testimonial published here comes directly from genuine customer experiences approved by our team.',
    'Read All Reviews', '/reviews',
    null, null,
    null
  ),
  (
    'final_enquiry', 'Final Enquiry Section', true, 8,
    'Start a Conversation',
    'Let''s Create Something Beautiful for Your Space.',
    'Share your room measurements, corner layout, or reference inspiration with our craftspeople.',
    'Whether you are furnishing a single empty corner or an entire home, we are glad to guide timber selection, sizing, and pricing.',
    'Discuss Your Furniture', '/contact',
    'Request a Custom Design', '/custom-enquiry',
    '/images/placeholders/room-custom.jpg'
  )
on conflict (section_key) do nothing;

-- 3. Rooms (8 Categories)
insert into public.rooms (name, slug, short_description, hero_image_url, is_placeholder_image, show_in_finder, is_published, sort_order) values
  ('Bedroom',              'bedroom',              'Serene bed walls, bedside storage, built-in wardrobes, and quiet corner pieces.', '/images/placeholders/room-bedroom.jpg',  true, true,  true, 1),
  ('Living Room',          'living-room',          'Architectural TV walls, seating anchors, consoles, and corner display units.',    '/images/placeholders/room-living.jpg',   true, true,  true, 2),
  ('Dining Room',          'dining-room',          'Warm solid-wood dining tables, crockery units, and gathering sideboards.',        '/images/placeholders/room-dining.jpg',   true, true,  true, 3),
  ('Kids'' Room',          'kids-room',            'Calm, durable study corners, beds, and modular storage designed to grow.',        '/images/placeholders/room-kids.jpg',     true, true,  true, 4),
  ('Home Office',          'home-office',          'Focused workstations, shelving walls, and organised storage corners.',          '/images/placeholders/room-office.jpg',   true, true,  true, 5),
  ('Study Room',           'study-room',           'Quiet desks, book walls, and reading corners crafted for daily focus.',          '/images/placeholders/room-office.jpg',   true, true,  true, 6),
  ('Storage & Wardrobes',  'storage-and-wardrobes','Floor-to-ceiling wardrobes, linen cabinets, and tailored storage walls.',        '/images/placeholders/room-wardrobe.jpg', true, false, true, 7),
  ('Custom Furniture',     'custom-furniture',     'One-of-a-kind pieces dimensioned precisely for unique alcoves and corners.',     '/images/placeholders/room-custom.jpg',   true, false, true, 8)
on conflict (slug) do nothing;

-- 4. Room Zones / Corners (Dynamic Finder Hotspots)
with room_map as (
  select id, slug from public.rooms
)
insert into public.room_zones (room_id, name, slug, description, image_url, is_placeholder_image, hotspot_x, hotspot_y, suggested_furniture_types, is_published, sort_order)
select rm.id, z.name, z.slug, z.description, z.image_url, true, z.hx, z.hy, z.types, true, z.sort_order
from (
  values
    -- Bedroom (8 zones)
    ('bedroom', 'Bed Wall',              'bed-wall',              'Primary headboard and upholstered or solid-wood bed framing.',             '/images/placeholders/room-bedroom.jpg', 50.0, 56.0, array['Bed Frame','Headboard Panelling'], 1),
    ('bedroom', 'Left Bedside Corner',   'left-bedside-corner',   'Compact nightstand drawers and bedside storage proportioned for reach.',     '/images/placeholders/room-bedroom.jpg', 32.0, 62.0, array['Bedside Table','Wall-Mounted Shelf'], 2),
    ('bedroom', 'Right Bedside Corner',  'right-bedside-corner',  'Balanced right-side table, drawer cabinet, or compact lamp ledge.',        '/images/placeholders/room-bedroom.jpg', 68.0, 62.0, array['Bedside Table','Compact Drawers'], 3),
    ('bedroom', 'Wardrobe Wall',         'wardrobe-wall',         'Full-height sliding or hinged wardrobes tailored to ceiling height.',      '/images/placeholders/room-wardrobe.jpg', 88.0, 44.0, array['Wardrobe','Tall Storage'], 4),
    ('bedroom', 'Window Corner',         'window-corner',         'Low window seating bench, daylight reading chair, or slim console.',       '/images/placeholders/room-bedroom.jpg', 15.0, 58.0, array['Window Bench','Accent Chair'], 5),
    ('bedroom', 'Empty Bedroom Corner',  'empty-bedroom-corner',  'Turn unused bedroom corners into warm, purposeful storage or display.',     '/images/placeholders/room-custom.jpg',  24.0, 40.0, array['Corner Storage Unit','Corner Shelf','Display Cabinet','Dressing Unit'], 6),
    ('bedroom', 'Study / Work Corner',   'study-work-corner',     'Quiet compact writing desk and overhead shelf tucked beside the bed wall.', '/images/placeholders/room-office.jpg',  76.0, 74.0, array['Compact Study Desk','Wall Shelf'], 7),
    ('bedroom', 'Dressing Area',         'dressing-area',         'Mirrored dressing unit, jewellery drawers, and upholstered stool.',          '/images/placeholders/room-wardrobe.jpg', 78.0, 52.0, array['Dressing Unit','Vanity Drawers'], 8),

    -- Living Room (6 zones)
    ('living-room', 'TV Wall',                'tv-wall',                'Low-profile floating or floor-standing walnut media console and wall panelling.', '/images/placeholders/room-living.jpg', 42.0, 54.0, array['TV Unit','Media Console'], 1),
    ('living-room', 'Sofa-Side Corner',       'sofa-side-corner',       'End tables, tall lamp stands, and slim side storage next to seating.',          '/images/placeholders/room-living.jpg', 86.0, 76.0, array['Side Table','Corner Shelf'], 2),
    ('living-room', 'Empty Corner',           'empty-corner',           'Architectural corner shelving or tall curio cabinet tailored to tight angles.',  '/images/placeholders/room-custom.jpg', 12.0, 72.0, array['Corner Display Cabinet','Corner Shelving'], 3),
    ('living-room', 'Display / Storage Wall', 'display-storage-wall',   'Open bookcase and closed lower cabinetry for ceramics, books, and heirlooms.',  '/images/placeholders/room-living.jpg', 57.0, 38.0, array['Display Cabinet','Sideboard','Bookshelf'], 4),
    ('living-room', 'Window-Side Area',       'window-side-area',       'Daylight accent chair, bench seating, or low coffee ledge.',                    '/images/placeholders/room-living.jpg', 78.0, 56.0, array['Lounge Chair','Bench'], 5),
    ('living-room', 'Entrance Area',          'entrance-area',          'Slim entryway console table and shoe storage cabinet with clean reveal lines.', '/images/placeholders/room-custom.jpg', 21.0, 72.0, array['Console Table','Shoe Cabinet'], 6),

    -- Dining Room (4 zones)
    ('dining-room', 'Dining Table Area',       'dining-table-area',      'Solid-wood dining tables and ergonomic chairs proportioned for seating comfort.', '/images/placeholders/room-dining.jpg', 50.0, 66.0, array['Dining Table','Dining Chair'], 1),
    ('dining-room', 'Crockery / Storage Wall', 'crockery-storage-wall',  'Sideboards and tall crockery cabinets with glass uppers and linen drawers.',    '/images/placeholders/room-dining.jpg', 42.0, 34.0, array['Crockery Unit','Sideboard'], 2),
    ('dining-room', 'Empty Corner',            'empty-corner',           'Compact corner bar cabinet or vertical display shelf beside the dining table.', '/images/placeholders/room-custom.jpg', 92.0, 62.0, array['Corner Cabinet','Tall Shelf'], 3),
    ('dining-room', 'Display Cabinet Area',    'display-cabinet-area',   'Fluted glass and solid-wood vitrine designed to showcase tableware.',           '/images/placeholders/room-dining.jpg', 69.0, 40.0, array['Display Cabinet','Console'], 4),

    -- Kids Room (5 zones)
    ('kids-room', 'Study Corner',      'study-corner',      'Well-lit wooden desk with drawer storage sized for growing focus.',       '/images/placeholders/room-kids.jpg',     48.0, 60.0, array['Study Desk','Book Rack'], 1),
    ('kids-room', 'Bedside Area',      'bedside-area',      'Rounded-edge bedside table and low lamp shelf within easy reach.',         '/images/placeholders/room-kids.jpg',     73.0, 56.0, array['Bedside Table','Nightstand'], 2),
    ('kids-room', 'Toy Storage Area',  'toy-storage-area',  'Low accessible cubbies and soft-close drawers keeping floors tidy.',        '/images/placeholders/room-kids.jpg',     48.0, 32.0, array['Modular Storage','Low Cabinet'], 3),
    ('kids-room', 'Wardrobe Wall',     'wardrobe-wall',     'Custom kids'' wardrobe with adjustable hanging rails and deep drawers.',    '/images/placeholders/room-wardrobe.jpg', 54.0, 18.0, array['Wardrobe','Closet Unit'], 4),
    ('kids-room', 'Reading Corner',    'reading-corner',    'Low corner bookshelf and cushioned nook beside natural daylight.',          '/images/placeholders/room-kids.jpg',     15.0, 58.0, array['Corner Bookshelf','Window Bench'], 5),

    -- Home Office (4 zones)
    ('home-office', 'Main Workstation Wall', 'main-workstation-wall', 'Executive solid-wood writing desk with concealed cable routing.',         '/images/placeholders/room-office.jpg', 50.0, 62.0, array['Writing Desk','Workstation'], 1),
    ('home-office', 'Storage Corner',        'storage-corner',        'File credenza and vertical corner cabinet for quiet desk organisation.',   '/images/placeholders/room-custom.jpg', 88.0, 68.0, array['Corner Storage','Credenza'], 2),
    ('home-office', 'Bookshelf Area',        'bookshelf-area',        'Floor-to-ceiling library shelving in solid timber and warm brass detail.',  '/images/placeholders/room-office.jpg', 52.0, 28.0, array['Bookshelf','Library Wall'], 3),
    ('home-office', 'Meeting Area',          'meeting-area',          'Compact round consultation table and tailored guest armchairs.',          '/images/placeholders/room-office.jpg', 28.0, 72.0, array['Meeting Table','Accent Chair'], 4),

    -- Study Room (4 zones)
    ('study-room', 'Main Desk Wall',          'main-desk-wall',          'Dedicated writing desk wall crafted for focus and generous legroom.',     '/images/placeholders/room-office.jpg', 50.0, 62.0, array['Study Desk','Writing Table'], 1),
    ('study-room', 'Book Wall',               'book-wall',               'Architectural library shelving customised to room width and ceiling line.','/images/placeholders/room-office.jpg', 52.0, 28.0, array['Bookshelf','Wall Storage'], 2),
    ('study-room', 'Reading Corner',          'reading-corner',          'Supportive timber lounge chair with slim side ledge by the window.',      '/images/placeholders/room-living.jpg', 26.0, 68.0, array['Lounge Chair','Side Table'], 3),
    ('study-room', 'Compact Storage Corner',  'compact-storage-corner',  'Vertical corner cabinet keeping papers, books, and stationery out of sight.','/images/placeholders/room-custom.jpg', 88.0, 68.0, array['Corner Storage Unit','Tall Cabinet'], 4)
) as z(room_slug, name, slug, description, image_url, hx, hy, types, sort_order)
join room_map rm on rm.slug = z.room_slug
on conflict (room_id, slug) do nothing;

-- 5. Curated Starter Furniture Catalogue (Placeholder imagery marked explicitly)
insert into public.products (
  name, slug, category, subcategory, furniture_type, pricing_type, price_inr, starting_price_inr,
  original_price_inr, discount_percent, stock_quantity, sku,
  image_url, gallery_urls, tag, description, dimensions, material,
  finish_options, color_options, is_customizable, is_custom_made, is_featured, is_published, is_placeholder_image, sort_order
) values
  (
    'Aarav Corner Storage Tower', 'aarav-corner-storage-tower', 'Custom Furniture', 'Corner Cabinets', 'Corner Storage Unit',
    'starting_from', null, 42000, 48000, 13, 4, 'KJL-CST-001',
    '/images/placeholders/room-custom.jpg',
    array['/images/placeholders/room-custom.jpg', '/images/placeholders/craft-joinery.jpg'],
    'Corner Fit',
    'A tall, space-efficient corner storage unit with fluted lower doors and warm open shelving tailored for empty bedroom or living room corners.',
    '75 cm (W) x 75 cm (D) x 210 cm (H) — Customisable',
    'Seasoned Teak & Natural Veneer',
    array['Natural Matte Oil', 'Deep Walnut', 'Warm Honey Satin'],
    array['Walnut', 'Smoked Teak', 'Natural Oak'],
    true, true, true, true, true, 1
  ),
  (
    'Soham Curved Corner Shelf', 'soham-curved-corner-shelf', 'Custom Furniture', 'Corner Shelving', 'Corner Shelf',
    'fixed', 24500, null, 28000, 13, 6, 'KJL-CCS-002',
    '/images/placeholders/craft-joinery.jpg',
    array['/images/placeholders/craft-joinery.jpg', '/images/placeholders/room-bedroom.jpg'],
    'Customisable',
    'Five-tier sculpted corner shelving with softened bullnose edges that brings warmth and display space into compact bedroom or dining corners.',
    '48 cm (W) x 48 cm (D) x 168 cm (H)',
    'Solid Burma Teak & Ash',
    array['Hand-Rubbed Wax', 'Warm Matte Lacquer'],
    array['Warm Walnut', 'Natural Teak'],
    true, false, true, true, true, 2
  ),
  (
    'Nira Compact Dressing & Corner Unit', 'nira-compact-dressing-corner-unit', 'Custom Furniture', 'Dressing Units', 'Dressing Unit',
    'on_request', null, null, null, 0, 2, 'KJL-CDU-003',
    '/images/placeholders/room-wardrobe.jpg',
    array['/images/placeholders/room-wardrobe.jpg', '/images/placeholders/room-bedroom.jpg'],
    'Made to Order',
    'Designed specifically for unused bedroom corners or dressing alcoves: tall framed mirror, concealed jewellery tray, and slim linen drawers.',
    'Customised to corner wall dimensions',
    'Solid Wood Frame & Brass Hardware',
    array['Matte Ivory + Walnut', 'Full Walnut Grain'],
    array['Walnut & Ivory', 'Teak & Brass'],
    true, true, false, true, true, 3
  ),
  (
    'Vanya Bedside Drawer Table', 'vanya-bedside-drawer-table', 'Beds', 'Bedside Tables', 'Bedside Table',
    'fixed', 19500, null, 22500, 13, 8, 'KJL-BDT-004',
    '/images/placeholders/room-bedroom.jpg',
    array['/images/placeholders/room-bedroom.jpg', '/images/placeholders/craft-joinery.jpg'],
    'Bestseller',
    'Proportioned bedside table with two dovetail soft-close drawers, recessed finger pulls, and an open lower shelf for night reading.',
    '50 cm (W) x 42 cm (D) x 56 cm (H)',
    'Solid Walnut & Brass Trim',
    array['Natural Satin', 'Espresso Walnut'],
    array['Deep Walnut', 'Warm Teak'],
    true, false, true, true, true, 4
  ),
  (
    'Daksh Low-Profile Platform Bed', 'daksh-low-profile-platform-bed', 'Beds', 'Platform Beds', 'Bed Frame',
    'starting_from', null, 88000, 96000, 8, 3, 'KJL-LPB-005',
    '/images/placeholders/room-bedroom.jpg',
    array['/images/placeholders/room-bedroom.jpg'],
    'Signature',
    'Architectural solid-wood bed frame featuring softly angled headboard joinery, upholstered linen cushions, and optional hydraulic under-bed storage.',
    'King / Queen / Custom Sizes',
    'Solid Teak & Belgian Linen',
    array['Deep Walnut', 'Natural Teak'],
    array['Walnut & Oatmeal Linen', 'Teak & Warm Sand'],
    true, true, true, true, true, 5
  ),
  (
    'Kavi Fluted Wall Wardrobe', 'kavi-fluted-wall-wardrobe', 'Wardrobes', 'Full-Height Wardrobes', 'Wardrobe',
    'on_request', null, null, null, 0, 2, 'KJL-FWW-006',
    '/images/placeholders/room-wardrobe.jpg',
    array['/images/placeholders/room-wardrobe.jpg', '/images/placeholders/craft-workshop.jpg'],
    'Custom Fit',
    'Floor-to-ceiling modular wardrobe combining vertical fluted timber panels, warm matte shutters, and bespoke interior drawer layouts.',
    'Built to exact wall width & ceiling height',
    'Hardwood Core, Timber Veneer & Brass Pulls',
    array['Fluted Walnut & Warm Beige', 'Full Natural Teak'],
    array['Walnut & Cashmere', 'Natural Oak'],
    true, true, true, true, true, 6
  ),
  (
    'Rhea Architectural TV Console', 'rhea-architectural-tv-console', 'TV Units', 'Media Consoles', 'TV Unit',
    'starting_from', null, 54000, 62000, 13, 5, 'KJL-ATC-007',
    '/images/placeholders/room-living.jpg',
    array['/images/placeholders/room-living.jpg', '/images/placeholders/craft-joinery.jpg'],
    'Living Anchor',
    'Clean horizontal TV console with slatted acoustic media bays, concealed cable routing, and generous drawer storage for living walls.',
    '180–260 cm (W) x 42 cm (D) x 50 cm (H)',
    'Solid Walnut & Brushed Brass',
    array['Matte Open-Pore Walnut', 'Warm Teak Oil'],
    array['Deep Walnut', 'Natural Teak'],
    true, true, true, true, true, 7
  ),
  (
    'Tara Glass-Front Display Cabinet', 'tara-glass-front-display-cabinet', 'Custom Furniture', 'Display Vitrines', 'Display Cabinet',
    'starting_from', null, 68000, 76000, 11, 3, 'KJL-GDC-008',
    '/images/placeholders/room-dining.jpg',
    array['/images/placeholders/room-dining.jpg', '/images/placeholders/room-custom.jpg'],
    'Heirloom',
    'Tall dining or living corner vitrine pairing solid timber framing, fluted glass doors, and deep lower crockery drawers.',
    '95 cm (W) x 45 cm (D) x 205 cm (H)',
    'Solid Teak, Fluted Glass & Brass',
    array['Warm Walnut Matte', 'Dark Heritage Stain'],
    array['Walnut', 'Heritage Teak'],
    true, true, true, true, true, 8
  ),
  (
    'Anand Six-Seater Gathering Table', 'anand-six-seater-gathering-table', 'Dining Tables', 'Solid Wood Dining', 'Dining Table',
    'starting_from', null, 76000, 84000, 10, 4, 'KJL-SGT-009',
    '/images/placeholders/room-dining.jpg',
    array['/images/placeholders/room-dining.jpg', '/images/placeholders/craft-workshop.jpg'],
    'Signature',
    'Hand-planed dining table with softly chamfered solid timber top and wedged mortise-and-tenon legs proportioned for six to ten guests.',
    '180–240 cm (L) x 95 cm (W) x 76 cm (H)',
    'Solid Seasoned Walnut / Teak',
    array['Matte Hardwax Oil', 'Satin Natural Seal'],
    array['Deep Walnut', 'Golden Teak'],
    true, true, true, true, true, 9
  ),
  (
    'Prana Kids Study & Book Nook', 'prana-kids-study-book-nook', 'Office Furniture', 'Study Desks', 'Study Desk',
    'fixed', 34000, null, 38000, 11, 5, 'KJL-KSN-010',
    '/images/placeholders/room-kids.jpg',
    array['/images/placeholders/room-kids.jpg'],
    'Child-Safe Edges',
    'Thoughtfully rounded solid-oak study desk with pinboard rail, under-desk book cubbies, and gentle water-based matte finish.',
    '120 cm (W) x 58 cm (D) x 74 cm (H)',
    'Solid Oak & Birch Ply',
    array['Natural Low-VOC Matte'],
    array['Natural Oak', 'Warm Ivory & Oak'],
    true, false, false, true, true, 10
  ),
  (
    'Veda Executive Writing Desk', 'veda-executive-writing-desk', 'Office Furniture', 'Executive Desks', 'Writing Desk',
    'starting_from', null, 58000, 65000, 11, 4, 'KJL-EWD-011',
    '/images/placeholders/room-office.jpg',
    array['/images/placeholders/room-office.jpg', '/images/placeholders/craft-joinery.jpg'],
    'Workspace',
    'Generous home-office writing table with leather-lined stationery drawer, hidden power tray, and chamfered timber legs.',
    '150 cm (W) x 72 cm (D) x 75 cm (H)',
    'Solid Walnut & Antique Brass',
    array['Deep Walnut Oil', 'Warm Oak Matte'],
    array['Deep Walnut', 'Natural Oak'],
    true, true, true, true, true, 11
  )
on conflict (slug) do nothing;

-- Sync category_id on products from furniture_categories
update public.products p
set category_id = fc.id
from public.furniture_categories fc
where lower(p.category) = lower(fc.name)
  and p.category_id is null;

-- 6. Link Products to Rooms & Zones Dynamically
with p as (select id, slug from public.products),
     r as (select id, slug from public.rooms)
insert into public.product_rooms (product_id, room_id)
select p.id, r.id
from (
  values
    ('aarav-corner-storage-tower',        'bedroom'),
    ('aarav-corner-storage-tower',        'living-room'),
    ('aarav-corner-storage-tower',        'home-office'),
    ('aarav-corner-storage-tower',        'custom-furniture'),
    ('soham-curved-corner-shelf',         'bedroom'),
    ('soham-curved-corner-shelf',         'living-room'),
    ('soham-curved-corner-shelf',         'dining-room'),
    ('soham-curved-corner-shelf',         'study-room'),
    ('nira-compact-dressing-corner-unit', 'bedroom'),
    ('nira-compact-dressing-corner-unit', 'custom-furniture'),
    ('vanya-bedside-drawer-table',        'bedroom'),
    ('vanya-bedside-drawer-table',        'kids-room'),
    ('daksh-low-profile-platform-bed',    'bedroom'),
    ('kavi-fluted-wall-wardrobe',         'bedroom'),
    ('kavi-fluted-wall-wardrobe',         'kids-room'),
    ('kavi-fluted-wall-wardrobe',         'storage-and-wardrobes'),
    ('rhea-architectural-tv-console',     'living-room'),
    ('tara-glass-front-display-cabinet',  'dining-room'),
    ('tara-glass-front-display-cabinet',  'living-room'),
    ('anand-six-seater-gathering-table',  'dining-room'),
    ('prana-kids-study-book-nook',        'kids-room'),
    ('prana-kids-study-book-nook',        'study-room'),
    ('veda-executive-writing-desk',       'home-office'),
    ('veda-executive-writing-desk',       'study-room'),
    ('veda-executive-writing-desk',       'bedroom')
) as links(prod_slug, room_slug)
join p on p.slug = links.prod_slug
join r on r.slug = links.room_slug
on conflict do nothing;

with p as (select id, slug from public.products),
     z as (
       select rz.id, r.slug as room_slug, rz.slug as zone_slug
       from public.room_zones rz
       join public.rooms r on r.id = rz.room_id
     )
insert into public.product_zones (product_id, zone_id)
select p.id, z.id
from (
  values
    -- Bedroom -> Empty Bedroom Corner
    ('aarav-corner-storage-tower',        'bedroom', 'empty-bedroom-corner'),
    ('soham-curved-corner-shelf',         'bedroom', 'empty-bedroom-corner'),
    ('nira-compact-dressing-corner-unit', 'bedroom', 'empty-bedroom-corner'),
    ('nira-compact-dressing-corner-unit', 'bedroom', 'dressing-area'),
    -- Bedroom -> Bedside & Walls
    ('vanya-bedside-drawer-table',        'bedroom', 'left-bedside-corner'),
    ('vanya-bedside-drawer-table',        'bedroom', 'right-bedside-corner'),
    ('daksh-low-profile-platform-bed',    'bedroom', 'bed-wall'),
    ('kavi-fluted-wall-wardrobe',         'bedroom', 'wardrobe-wall'),
    ('veda-executive-writing-desk',       'bedroom', 'study-work-corner'),
    ('soham-curved-corner-shelf',         'bedroom', 'window-corner'),

    -- Living Room
    ('rhea-architectural-tv-console',     'living-room', 'tv-wall'),
    ('aarav-corner-storage-tower',        'living-room', 'empty-corner'),
    ('soham-curved-corner-shelf',         'living-room', 'empty-corner'),
    ('soham-curved-corner-shelf',         'living-room', 'sofa-side-corner'),
    ('tara-glass-front-display-cabinet',  'living-room', 'display-storage-wall'),

    -- Dining Room
    ('anand-six-seater-gathering-table',  'dining-room', 'dining-table-area'),
    ('tara-glass-front-display-cabinet',  'dining-room', 'crockery-storage-wall'),
    ('tara-glass-front-display-cabinet',  'dining-room', 'display-cabinet-area'),
    ('soham-curved-corner-shelf',         'dining-room', 'empty-corner'),

    -- Kids Room
    ('prana-kids-study-book-nook',        'kids-room', 'study-corner'),
    ('vanya-bedside-drawer-table',        'kids-room', 'bedside-area'),
    ('kavi-fluted-wall-wardrobe',         'kids-room', 'wardrobe-wall'),

    -- Home Office & Study Room
    ('veda-executive-writing-desk',       'home-office', 'main-workstation-wall'),
    ('aarav-corner-storage-tower',        'home-office', 'storage-corner'),
    ('veda-executive-writing-desk',       'study-room',  'main-desk-wall'),
    ('soham-curved-corner-shelf',         'study-room',  'compact-storage-corner')
) as zlinks(prod_slug, room_slug, zone_slug)
join p on p.slug = zlinks.prod_slug
join z on z.room_slug = zlinks.room_slug and z.zone_slug = zlinks.zone_slug
on conflict do nothing;

-- 7. Official KJL Furniture Social Media Profiles (Idempotent)
insert into public.social_media_links (platform, username, profile_url, is_active, display_order) values
  ('instagram', '@kjl_furniture',  'https://www.instagram.com/kjl_furniture?cnvx=MWEyNHJjMmV6N2FwbQ==', true, 1),
  ('facebook',  'KJL Furniture',   'https://www.facebook.com/share/1DCT9mPkXK/', true, 2),
  ('pinterest', 'KJL Furniture',   'https://pin.it/1H6MfSnUd', true, 3),
  ('linkedin',  'Kajal Furniture', 'https://www.linkedin.com/in/kajal-furniture-undefined-bb8637454?utm_source=share_via&utm_content=profile&utm_medium=member_android', true, 4),
  ('x',         '@KajalFurniture7','https://x.com/KajalFurniture7', true, 5),
  ('youtube',   '@KajalFurniture', 'https://www.youtube.com/@KajalFurniture', true, 6)
on conflict (platform) do nothing;

-- NOTE: Intentionally NO seeded fake completed projects or fake customer reviews.
-- Add real customer projects & genuine approved reviews via /admin.
