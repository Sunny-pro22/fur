import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { useProducts } from '../../hooks/useCatalog';
import {
  deleteRoom,
  deleteRoomZone,
  fetchSiteBootstrap,
  reorderZones,
  saveRoom,
  saveRoomZone,
} from '../../lib/api';
import type { RoomWithZones, RoomZone } from '../../types/database';
import PageMeta from '../../components/PageMeta';
import MediaUploader from '../../components/admin/MediaUploader';
import HotspotEditor from '../../components/admin/HotspotEditor';

export default function AdminRoomsPage() {
  const { refreshSite } = useSite();
  const { products, reload: reloadProducts } = useProducts(true);

  const [rooms, setRooms] = useState<RoomWithZones[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [editingRoom, setEditingRoom] = useState<{
    id?: string;
    name: string;
    slug: string;
    short_description: string;
    hero_image_url: string;
    show_in_finder: boolean;
    is_published: boolean;
    is_placeholder_image: boolean;
    sort_order: number;
  } | null>(null);

  const [editingZone, setEditingZone] = useState<{
    id?: string;
    name: string;
    slug: string;
    description: string;
    image_url: string;
    hotspot_x: number;
    hotspot_y: number;
    suggested_types_text: string;
    is_published: boolean;
    is_placeholder_image: boolean;
    sort_order: number;
    assignedProductIds: string[];
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadRooms = async (keepRoomId?: string) => {
    setLoading(true);
    try {
      const boot = await fetchSiteBootstrap(true);
      setRooms(boot.rooms);
      const targetId = keepRoomId || selectedRoomId || boot.rooms[0]?.id || '';
      setSelectedRoomId(targetId);
      const targetRoom = boot.rooms.find((r) => r.id === targetId);
      if (targetRoom) {
        setEditingRoom({
          id: targetRoom.id,
          name: targetRoom.name,
          slug: targetRoom.slug,
          short_description: targetRoom.short_description ?? '',
          hero_image_url: targetRoom.hero_image_url ?? '',
          show_in_finder: targetRoom.show_in_finder,
          is_published: targetRoom.is_published,
          is_placeholder_image: targetRoom.is_placeholder_image,
          sort_order: targetRoom.sort_order,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load rooms.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRooms();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === selectedRoomId) ?? null,
    [rooms, selectedRoomId]
  );

  const selectRoom = (room: RoomWithZones) => {
    setSelectedRoomId(room.id);
    setEditingZone(null);
    setMsg(null);
    setError(null);
    setEditingRoom({
      id: room.id,
      name: room.name,
      slug: room.slug,
      short_description: room.short_description ?? '',
      hero_image_url: room.hero_image_url ?? '',
      show_in_finder: room.show_in_finder,
      is_published: room.is_published,
      is_placeholder_image: room.is_placeholder_image,
      sort_order: room.sort_order,
    });
  };

  const startNewRoom = () => {
    setSelectedRoomId('');
    setEditingZone(null);
    setEditingRoom({
      name: '',
      slug: '',
      short_description: '',
      hero_image_url: '/images/placeholders/room-living.jpg',
      show_in_finder: true,
      is_published: true,
      is_placeholder_image: false,
      sort_order: rooms.length + 1,
    });
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom || !editingRoom.name.trim()) return;
    setSaving(true);
    setError(null);
    setMsg(null);
    try {
      const saved = await saveRoom({
        id: editingRoom.id,
        name: editingRoom.name,
        slug: editingRoom.slug,
        short_description: editingRoom.short_description,
        hero_image_url: editingRoom.hero_image_url,
        show_in_finder: editingRoom.show_in_finder,
        is_published: editingRoom.is_published,
        is_placeholder_image: editingRoom.is_placeholder_image,
        sort_order: editingRoom.sort_order,
      });
      await refreshSite(false);
      await loadRooms(saved.id);
      setMsg(`Room "${saved.name}" saved.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save room.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRoom = async (roomId: string, name: string) => {
    if (!window.confirm(`Delete room "${name}" and all its corners/zones?`)) return;
    setSaving(true);
    try {
      await deleteRoom(roomId);
      await refreshSite(false);
      await loadRooms();
      setMsg(`Deleted room "${name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete room.');
    } finally {
      setSaving(false);
    }
  };

  const startEditZone = (zone: RoomZone) => {
    const matchedProducts = products
      .filter((p) => p.zone_ids.includes(zone.id))
      .map((p) => p.id);
    setEditingZone({
      id: zone.id,
      name: zone.name,
      slug: zone.slug,
      description: zone.description ?? '',
      image_url: zone.image_url ?? activeRoom?.hero_image_url ?? '',
      hotspot_x: zone.hotspot_x,
      hotspot_y: zone.hotspot_y,
      suggested_types_text: zone.suggested_furniture_types.join(', '),
      is_published: zone.is_published,
      is_placeholder_image: zone.is_placeholder_image,
      sort_order: zone.sort_order,
      assignedProductIds: matchedProducts,
    });
  };

  const startNewZone = () => {
    if (!activeRoom) return;
    setEditingZone({
      name: '',
      slug: '',
      description: '',
      image_url: activeRoom.hero_image_url || '/images/placeholders/room-custom.jpg',
      hotspot_x: 50,
      hotspot_y: 50,
      suggested_types_text: '',
      is_published: true,
      is_placeholder_image: false,
      sort_order: activeRoom.zones.length + 1,
      assignedProductIds: [],
    });
  };

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !editingZone || !editingZone.name.trim()) return;
    setSaving(true);
    setError(null);
    setMsg(null);
    try {
      const saved = await saveRoomZone(
        {
          id: editingZone.id,
          room_id: activeRoom.id,
          name: editingZone.name,
          slug: editingZone.slug,
          description: editingZone.description,
          image_url: editingZone.image_url,
          hotspot_x: editingZone.hotspot_x,
          hotspot_y: editingZone.hotspot_y,
          suggested_furniture_types: editingZone.suggested_types_text
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          is_published: editingZone.is_published,
          is_placeholder_image: editingZone.is_placeholder_image,
          sort_order: editingZone.sort_order,
        },
        editingZone.assignedProductIds
      );
      await Promise.all([refreshSite(false), reloadProducts(), loadRooms(activeRoom.id)]);
      setEditingZone(null);
      setMsg(`Corner/zone "${saved.name}" saved with ${editingZone.assignedProductIds.length} assigned products.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save corner/zone.');
    } finally {
      setSaving(false);
    }
  };

  const handleMoveZone = async (idx: number, dir: -1 | 1) => {
    if (!activeRoom) return;
    const zones = [...activeRoom.zones];
    const target = idx + dir;
    if (target < 0 || target >= zones.length) return;
    const [moved] = zones.splice(idx, 1);
    zones.splice(target, 0, moved);
    setSaving(true);
    try {
      await reorderZones(zones.map((z) => z.id));
      await Promise.all([refreshSite(false), loadRooms(activeRoom.id)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reorder failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteZone = async (zoneId: string, name: string) => {
    if (!activeRoom || !window.confirm(`Delete corner/zone "${name}"?`)) return;
    setSaving(true);
    try {
      await deleteRoomZone(zoneId);
      await Promise.all([refreshSite(false), reloadProducts(), loadRooms(activeRoom.id)]);
      setEditingZone(null);
      setMsg(`Deleted corner/zone "${name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p>Loading rooms and corners…</p>;

  return (
    <div>
      <PageMeta title="Rooms & Corners Management — KJL Admin" />

      <div className="admin-page-head">
        <div>
          <h1>Rooms &amp; Corners Management</h1>
          <p>
            Manage room categories, interactive 2D room hotspots, corner zones, and dynamic
            furniture mappings.
          </p>
        </div>
        <button type="button" className="btn btn--walnut" onClick={startNewRoom}>
          <Plus size={16} /> New Room Category
        </button>
      </div>

      {msg && (
        <div className="notice-banner notice-banner--success" style={{ marginBottom: 18 }}>
          {msg}
        </div>
      )}
      {error && (
        <div className="notice-banner notice-banner--error" style={{ marginBottom: 18 }}>
          {error}
        </div>
      )}

      <div className="admin-dual-pane">
        {/* Left Pane: Rooms List */}
        <div className="admin-panel" style={{ padding: 16 }}>
          <h2 style={{ fontSize: '1.35rem', marginBottom: 12 }}>Rooms ({rooms.length})</h2>
          <div style={{ display: 'grid', gap: 8 }}>
            {rooms.map((r) => (
              <div
                key={r.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: 10,
                  border: '1px solid var(--line)',
                  backgroundColor:
                    selectedRoomId === r.id ? 'var(--walnut-800)' : 'var(--bg-ivory)',
                  color: selectedRoomId === r.id ? '#fff' : 'inherit',
                }}
              >
                <button
                  type="button"
                  style={{ flex: 1, textAlign: 'left', fontWeight: 600 }}
                  onClick={() => selectRoom(r)}
                >
                  <div>{r.name}</div>
                  <div
                    style={{
                      fontSize: '0.74rem',
                      opacity: 0.78,
                      fontWeight: 400,
                    }}
                  >
                    {r.zones.length} zones · {r.is_published ? 'Published' : 'Hidden'}
                  </div>
                </button>
                <button
                  type="button"
                  className="btn btn--danger btn--sm"
                  style={{ borderColor: 'transparent' }}
                  onClick={() => void handleDeleteRoom(r.id, r.name)}
                  aria-label={`Delete ${r.name}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right Pane: Room Details + Zones Manager */}
        <div style={{ display: 'grid', gap: 24 }}>
          {editingRoom && (
            <form
              className="admin-panel"
              onSubmit={handleSaveRoom}
              style={{ display: 'grid', gap: 16 }}
            >
              <h2 style={{ fontSize: '1.5rem' }}>
                {editingRoom.id ? `Room Settings: ${editingRoom.name}` : 'Create New Room'}
              </h2>

              <div className="form-grid-2">
                <div className="field">
                  <label className="field__label">Room Name *</label>
                  <input
                    className="input"
                    value={editingRoom.name}
                    onChange={(e) =>
                      setEditingRoom((r) => (r ? { ...r, name: e.target.value } : r))
                    }
                    required
                  />
                </div>
                <div className="field">
                  <label className="field__label">URL Slug</label>
                  <input
                    className="input"
                    value={editingRoom.slug}
                    onChange={(e) =>
                      setEditingRoom((r) => (r ? { ...r, slug: e.target.value } : r))
                    }
                    placeholder="Auto-generated if blank"
                  />
                </div>
              </div>

              <div className="field">
                <label className="field__label">Short Description</label>
                <input
                  className="input"
                  value={editingRoom.short_description}
                  onChange={(e) =>
                    setEditingRoom((r) =>
                      r ? { ...r, short_description: e.target.value } : r
                    )
                  }
                />
              </div>

              <MediaUploader
                label="Room Photograph (also used for 2D Finder hotspots)"
                category="rooms"
                value={editingRoom.hero_image_url}
                onChange={(url) =>
                  setEditingRoom((r) => (r ? { ...r, hero_image_url: url } : r))
                }
              />

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={editingRoom.is_published}
                    onChange={(e) =>
                      setEditingRoom((r) => (r ? { ...r, is_published: e.target.checked } : r))
                    }
                  />
                  <span>Published</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={editingRoom.show_in_finder}
                    onChange={(e) =>
                      setEditingRoom((r) =>
                        r ? { ...r, show_in_finder: e.target.checked } : r
                      )
                    }
                  />
                  <span>Show in Interactive Room &amp; Corner Finder</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={editingRoom.is_placeholder_image}
                    onChange={(e) =>
                      setEditingRoom((r) =>
                        r ? { ...r, is_placeholder_image: e.target.checked } : r
                      )
                    }
                  />
                  <span>Sample Visual Placeholder</span>
                </label>
              </div>

              <button type="submit" className="btn btn--walnut" disabled={saving}>
                {saving ? 'Saving…' : 'Save Room'}
              </button>
            </form>
          )}

          {activeRoom && (
            <div className="admin-panel" style={{ display: 'grid', gap: 18 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <h2 style={{ fontSize: '1.5rem' }}>
                    Walls &amp; Corners inside {activeRoom.name} ({activeRoom.zones.length})
                  </h2>
                  <p className="field__hint">
                    Reorder corners, place 2D pins on the room photograph, and assign furniture.
                  </p>
                </div>
                <button type="button" className="btn btn--walnut btn--sm" onClick={startNewZone}>
                  <Plus size={14} /> Add Corner / Zone
                </button>
              </div>

              {activeRoom.zones.length > 0 && (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Corner / Zone</th>
                        <th>Hotspot</th>
                        <th>Matched Furniture</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeRoom.zones.map((z, idx) => {
                        const count = products.filter((p) => p.zone_ids.includes(z.id)).length;
                        return (
                          <tr key={z.id}>
                            <td>{idx + 1}</td>
                            <td>
                              <strong>{z.name}</strong>
                            </td>
                            <td>
                              {z.hotspot_x}% × {z.hotspot_y}%
                            </td>
                            <td>
                              <span className="badge badge--brass">{count} pieces</span>
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  z.is_published ? 'badge--success' : 'badge--warning'
                                }`}
                              >
                                {z.is_published ? 'Published' : 'Hidden'}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                  type="button"
                                  className="btn btn--outline btn--sm"
                                  onClick={() => void handleMoveZone(idx, -1)}
                                  disabled={idx === 0 || saving}
                                >
                                  <ArrowUp size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--outline btn--sm"
                                  onClick={() => void handleMoveZone(idx, 1)}
                                  disabled={idx === activeRoom.zones.length - 1 || saving}
                                >
                                  <ArrowDown size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--outline btn--sm"
                                  onClick={() => startEditZone(z)}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--danger btn--sm"
                                  onClick={() => void handleDeleteZone(z.id, z.name)}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {editingZone && (
                <form
                  onSubmit={handleSaveZone}
                  style={{
                    padding: 20,
                    border: '1px solid var(--line-strong)',
                    backgroundColor: 'var(--bg-ivory)',
                    display: 'grid',
                    gap: 16,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <h3 style={{ fontSize: '1.45rem' }}>
                      {editingZone.id ? `Edit Corner: ${editingZone.name}` : 'New Corner / Zone'}
                    </h3>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() => setEditingZone(null)}
                    >
                      Close
                    </button>
                  </div>

                  <div className="form-grid-2">
                    <div className="field">
                      <label className="field__label">Corner / Zone Name *</label>
                      <input
                        className="input"
                        value={editingZone.name}
                        onChange={(e) =>
                          setEditingZone((z) => (z ? { ...z, name: e.target.value } : z))
                        }
                        required
                      />
                    </div>
                    <div className="field">
                      <label className="field__label">
                        Suggested Furniture Types (comma-separated)
                      </label>
                      <input
                        className="input"
                        value={editingZone.suggested_types_text}
                        onChange={(e) =>
                          setEditingZone((z) =>
                            z ? { ...z, suggested_types_text: e.target.value } : z
                          )
                        }
                        placeholder="Corner Storage Unit, Corner Shelf"
                      />
                    </div>
                  </div>

                  <div className="field">
                    <label className="field__label">Description</label>
                    <textarea
                      className="textarea"
                      style={{ minHeight: 72 }}
                      value={editingZone.description}
                      onChange={(e) =>
                        setEditingZone((z) => (z ? { ...z, description: e.target.value } : z))
                      }
                    />
                  </div>

                  <MediaUploader
                    label="Zone Thumbnail / Illustration"
                    category="rooms"
                    value={editingZone.image_url}
                    onChange={(url) =>
                      setEditingZone((z) => (z ? { ...z, image_url: url } : z))
                    }
                  />

                  <HotspotEditor
                    roomImageUrl={activeRoom.hero_image_url || ''}
                    zones={activeRoom.zones}
                    activeZoneId={editingZone.id}
                    hotspotX={editingZone.hotspot_x}
                    hotspotY={editingZone.hotspot_y}
                    onChange={(x, y) =>
                      setEditingZone((z) =>
                        z ? { ...z, hotspot_x: x, hotspot_y: y } : z
                      )
                    }
                  />

                  <div>
                    <span className="field__label" style={{ display: 'block', marginBottom: 8 }}>
                      Assign Matching Furniture Pieces ({editingZone.assignedProductIds.length}{' '}
                      selected)
                    </span>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                        gap: 8,
                        maxHeight: 220,
                        overflowY: 'auto',
                        padding: 12,
                        border: '1px solid var(--line)',
                        backgroundColor: 'var(--bg-elevated)',
                      }}
                    >
                      {products.map((prod) => {
                        const checked = editingZone.assignedProductIds.includes(prod.id);
                        return (
                          <label
                            key={prod.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              fontSize: '0.86rem',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setEditingZone((z) =>
                                  z
                                    ? {
                                        ...z,
                                        assignedProductIds: checked
                                          ? z.assignedProductIds.filter((x) => x !== prod.id)
                                          : [...z.assignedProductIds, prod.id],
                                      }
                                    : z
                                )
                              }
                            />
                            <span>{prod.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={editingZone.is_published}
                      onChange={(e) =>
                        setEditingZone((z) =>
                          z ? { ...z, is_published: e.target.checked } : z
                        )
                      }
                    />
                    <span>Published in Room &amp; Corner Finder</span>
                  </label>

                  <button type="submit" className="btn btn--walnut" disabled={saving}>
                    {saving ? 'Saving Zone…' : 'Save Corner / Zone & Furniture Mapping'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
