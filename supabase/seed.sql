truncate table public.products cascade;
truncate table public.works cascade;

insert into public.products (name, category, price_inr, image_url, tag, description) values
  ('The Sovereign Lounge',     'Lounge Chair',  385000,  'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=900&q=80', 'Bestseller', 'A statement lounge chair in solid walnut with hand-stitched leather.'),
  ('Aurum Three-Seater',       'Sofa',          990000,  'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80', 'New',        'Our flagship three-seater. Boucle upholstery, eight-way hand-tied springs.'),
  ('Verdant Velvet Armchair',  'Armchair',      318000,  'https://images.unsplash.com/photo-1592078615290-033ee584e267?auto=format&fit=crop&w=900&q=80', null,         'Deep green velvet on a hand-turned oak frame.'),
  ('Noir Marble Dining Table', 'Dining',        690000,  'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=900&q=80', 'Limited',    'Carrara marble top on blackened steel base. Seats six.'),
  ('Cassia Oak Sideboard',     'Storage',       416000,  'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=900&q=80', null,         'Solid oak sideboard with brass pulls. Hand-finished.'),
  ('Regency Wing Chair',       'Armchair',      344000,  'https://images.unsplash.com/photo-1506439773649-6e0eb8cfb237?auto=format&fit=crop&w=900&q=80', 'Iconic',     'A modern reading of a classic wingback. Cognac leather.'),
  ('Terra Modular Sofa',       'Sofa',          1192000, 'https://images.unsplash.com/photo-1540574163026-643ea20ade25?auto=format&fit=crop&w=900&q=80', 'New',        'Fully modular. Re-arrange, extend, adapt to any room.'),
  ('Heritage Coffee Table',    'Occasional',    252000,  'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=900&q=80', null,         'Solid walnut with hand-carved joinery.'),
  ('Lumiere Floor Lamp',       'Lighting',      148000,  'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80', null,         'Brushed brass stand with a linen drum shade.'),
  ('Bordeaux Dining Chair',    'Dining',        78000,   'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=900&q=80', null,         'Oak frame with a woven cane back.'),
  ('Atelier Writing Desk',     'Storage',       512000,  'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=900&q=80', 'Bestseller', 'Solid walnut desk with a leather inlay writing surface.'),
  ('Venezia Bed Frame',        'Bedroom',       780000,  'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80', 'Iconic',     'Upholstered headboard, oak slats, whisper-quiet.'),
  ('Marbella Accent Chair',    'Armchair',      276000,  'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=80', null,         'A compact accent chair with a curved oak back.'),
  ('Florentine Console',       'Occasional',    328000,  'https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=900&q=80', 'New',        'Slim console table for entryways and corridors.'),
  ('Solstice Bookshelf',       'Storage',       464000,  'https://images.unsplash.com/photo-1594620302200-9a762244a156?auto=format&fit=crop&w=900&q=80', null,         'Open bookshelf in solid oak, five tiers.'),
  ('Lumiere Pendant Light',    'Lighting',      100000,  'https://images.unsplash.com/photo-1524484485831-a92ffc0de03f?auto=format&fit=crop&w=900&q=80', 'Limited',    'Hand-blown glass pendant on a brass canopy.');

insert into public.works (title, client, category, description, cover_image_url, featured, completed_on) values
  ('Villa Bianchi',   'Private Residence', 'Residential', 'Full home furnishing - living, dining, and three bedrooms.', 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=80', true,  '2025-06-01'),
  ('The Kyoto Suite', 'Boutique Hotel',    'Hospitality', 'Forty bespoke lounge chairs and side tables for a 12-room hotel.', 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1200&q=80', true,  '2024-11-15'),
  ('Atelier Nord',    'Creative Studio',   'Commercial',  'Custom workstations and shelving for a Copenhagen design studio.', 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80', true,  '2025-02-20'),
  ('Maison Laurent',  'Private Residence', 'Residential', 'A single commission - a walnut dining table for twelve.', 'https://images.unsplash.com/photo-1615874959474-d609969a20ed?auto=format&fit=crop&w=1200&q=80', false, '2025-09-10');
