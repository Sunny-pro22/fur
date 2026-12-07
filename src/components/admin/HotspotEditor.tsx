import React from 'react';
import type { RoomZone } from '../../types/database';

interface HotspotEditorProps {
  roomImageUrl: string;
  zones: RoomZone[];
  activeZoneId?: string;
  hotspotX: number;
  hotspotY: number;
  onChange: (x: number, y: number) => void;
}

export default function HotspotEditor({
  roomImageUrl,
  zones,
  activeZoneId,
  hotspotX,
  hotspotY,
  onChange,
}: HotspotEditorProps) {
  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
    onChange(Math.min(98, Math.max(2, x)), Math.min(98, Math.max(2, y)));
  };

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div className="field__hint">
        Click anywhere on the room photograph to place this corner/zone pin ({hotspotX}% ×{' '}
        {hotspotY}%).
      </div>
      <div
        className="hotspot-editor-canvas"
        onClick={handleCanvasClick}
        role="button"
        tabIndex={0}
        aria-label="Set 2D hotspot coordinates on room photo"
      >
        <img
          src={roomImageUrl || '/images/placeholders/room-bedroom.jpg'}
          alt="Room 2D hotspot map"
        />

        {zones.map((z, idx) => {
          const isCurrent = z.id === activeZoneId;
          const x = isCurrent ? hotspotX : z.hotspot_x;
          const y = isCurrent ? hotspotY : z.hotspot_y;
          return (
            <span
              key={z.id}
              className={`hotspot-pin ${isCurrent ? 'is-active' : ''}`}
              style={{ left: `${x}%`, top: `${y}%`, pointerEvents: 'none' }}
            >
              <span className="hotspot-pin__num">{idx + 1}</span>
              <span className="hotspot-pin__label">{z.name}</span>
            </span>
          );
        })}

        {!activeZoneId && (
          <span
            className="hotspot-pin is-active"
            style={{ left: `${hotspotX}%`, top: `${hotspotY}%`, pointerEvents: 'none' }}
          >
            <span className="hotspot-pin__num">+</span>
            <span className="hotspot-pin__label">New Zone</span>
          </span>
        )}
      </div>
    </div>
  );
}
