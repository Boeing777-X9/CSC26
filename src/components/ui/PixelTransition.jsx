'use client';

import { useRef, useEffect, useState } from 'react';
import { gsap } from 'gsap';
import './PixelTransition.css';

function PixelTransition({
  firstContent,
  secondContent,
  gridSize = 7,
  pixelColor = 'currentColor',
  animationStepDuration = 0.3,
  once = false,
  aspectRatio = '100%',
  className = '',
  style = {}
}) {
  const containerRef = useRef(null);
  const pixelGridRef = useRef(null);
  const activeRef = useRef(null);
  const delayedCallRef = useRef(null);

  const [isActive, setIsActive] = useState(false);

  const gridBuiltRef = useRef(false);

  const ensurePixelGrid = () => {
    const pixelGridEl = pixelGridRef.current;
    if (!pixelGridEl || gridBuiltRef.current) return;

    const fragment = document.createDocumentFragment();
    const size = 100 / gridSize;

    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        const pixel = document.createElement('div');
        pixel.classList.add('pixelated-image-card__pixel');
        pixel.style.backgroundColor = pixelColor;
        pixel.style.width = `${size}%`;
        pixel.style.height = `${size}%`;
        pixel.style.left = `${col * size}%`;
        pixel.style.top = `${row * size}%`;
        fragment.appendChild(pixel);
      }
    }

    pixelGridEl.innerHTML = '';
    pixelGridEl.appendChild(fragment);
    gridBuiltRef.current = true;
  };

  useEffect(() => {
    gridBuiltRef.current = false;
    if (pixelGridRef.current) {
      pixelGridRef.current.innerHTML = '';
    }
  }, [gridSize, pixelColor]);

  const animatePixels = activate => {
    ensurePixelGrid();
    setIsActive(activate);

    const pixelGridEl = pixelGridRef.current;
    const activeEl = activeRef.current;
    if (!pixelGridEl || !activeEl) return;

    const pixels = pixelGridEl.querySelectorAll('.pixelated-image-card__pixel');
    if (!pixels.length) return;

    gsap.killTweensOf(pixels);
    if (delayedCallRef.current) {
      delayedCallRef.current.kill();
    }

    gsap.set(pixels, { display: 'none' });

    const totalPixels = pixels.length;
    const staggerDuration = animationStepDuration / totalPixels;

    gsap.to(pixels, {
      display: 'block',
      duration: 0,
      stagger: {
        each: staggerDuration,
        from: 'random'
      }
    });

    delayedCallRef.current = gsap.delayedCall(animationStepDuration, () => {
      activeEl.style.display = activate ? 'block' : 'none';
      activeEl.style.pointerEvents = activate ? 'none' : '';
    });

    gsap.to(pixels, {
      display: 'none',
      duration: 0,
      delay: animationStepDuration,
      stagger: {
        each: staggerDuration,
        from: 'random'
      }
    });
  };

  const handleEnter = e => {
    if (e?.target?.closest && e.target.closest('[data-no-flip="true"]')) {
      if (isActive && !once) animatePixels(false);
      return;
    }
    if (!isActive) animatePixels(true);
  };

  const handleMouseMove = e => {
    if (e?.target?.closest && e.target.closest('[data-no-flip="true"]')) {
      if (isActive && !once) animatePixels(false);
    }
  };

  const handleLeave = () => {
    if (isActive && !once) animatePixels(false);
  };

  const handleClick = e => {
    if (e?.target?.closest && e.target.closest('[data-no-flip="true"]')) {
      if (isActive && !once) animatePixels(false);
      return;
    }
    if (!isActive) animatePixels(true);
    else if (isActive && !once) animatePixels(false);
  };

  return (
    <div
      ref={containerRef}
      className={`pixelated-image-card ${className}`}
      style={style}
      onMouseEnter={handleEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleLeave}
      onClick={handleClick}
      onFocus={handleEnter}
      onBlur={handleLeave}
      tabIndex={0}
    >
      <div style={{ paddingTop: aspectRatio }} />
      <div
        className="pixelated-image-card__default"
        style={{ opacity: isActive ? 0 : 1, transition: 'opacity 0.15s ease' }}
        aria-hidden={isActive}
      >
        {firstContent}
      </div>
      <div className="pixelated-image-card__active" ref={activeRef} aria-hidden={!isActive}>
        {secondContent}
      </div>
      <div className="pixelated-image-card__pixels" ref={pixelGridRef} />
    </div>
  );
}

export default PixelTransition;
