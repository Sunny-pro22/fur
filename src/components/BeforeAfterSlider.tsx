import { useState } from 'react';

interface BeforeAfterSliderProps {
  beforeUrl: string;
  afterUrl: string;
  title: string;
}

export default function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  title,
}: BeforeAfterSliderProps) {
  const [position, setPosition] = useState(50);

  return (
    <div>
      <div className="ba-slider">
        <img src={afterUrl} alt={`${title} — After completion`} className="ba-slider__img" />
        <div
          className="ba-slider__before"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <img src={beforeUrl} alt={`${title} — Before installation`} className="ba-slider__img" />
        </div>

        <div className="ba-slider__divider" style={{ left: `${position}%` }}>
          <div className="ba-slider__handle" aria-hidden="true">
            ↔
          </div>
        </div>

        <span className="ba-slider__label ba-slider__label--before">Before</span>
        <span className="ba-slider__label ba-slider__label--after">After</span>
      </div>
      <label className="sr-only" htmlFor="ba-range-control">
        Adjust before and after comparison
      </label>
      <input
        id="ba-range-control"
        type="range"
        min={5}
        max={95}
        value={position}
        onChange={(e) => setPosition(Number(e.target.value))}
        className="ba-slider__range"
      />
    </div>
  );
}
