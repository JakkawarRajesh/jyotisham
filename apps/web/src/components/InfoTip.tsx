'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info } from 'lucide-react';
import { useLanguage } from '../i18n';

interface InfoTipProps {
  title: string;
  description: string;
  align?: 'left' | 'right';
}

interface TipCoords {
  top: number;
  left: number;
  width: number;
}

export function InfoTip({ title, description, align = 'left' }: InfoTipProps) {
  const { t: tr } = useLanguage();
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  const open = pinned || hovered;
  const containerRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const tooltipRef = useRef<HTMLSpanElement>(null);
  const [coords, setCoords] = useState<TipCoords | null>(null);

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const width = Math.min(256, window.innerWidth - 24);
    const preferredLeft = align === 'right' ? rect.right - width : rect.left;
    const clampedLeft = Math.max(12, Math.min(preferredLeft, window.innerWidth - width - 12));
    const estHeight = 132;
    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow < estHeight && rect.top > estHeight
        ? Math.max(12, rect.top - estHeight + 20)
        : rect.bottom + 8;
    setCoords({ top, left: clampedLeft, width });
  }, [align]);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        !containerRef.current?.contains(target) &&
        !tooltipRef.current?.contains(target)
      ) {
        setPinned(false);
        setHovered(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setPinned(false);
        setHovered(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    window.addEventListener('resize', updatePosition);
    document.addEventListener('scroll', updatePosition, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
      window.removeEventListener('resize', updatePosition);
      document.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition]);

  return (
    <span
      ref={containerRef}
      className="relative inline-flex items-center align-middle"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setPinned((prev) => {
            const next = !prev;
            if (!next) setHovered(false);
            return next;
          });
        }}
        aria-label={`${tr('About')} ${title}`}
        aria-expanded={open}
        className="inline-flex h-5 w-5 items-center justify-center rounded-md text-parchment-muted transition-colors ease-craft hover:bg-parchment-raised hover:text-parchment-accent focus:outline-none focus:ring-1 focus:ring-parchment-accent"
      >
        <Info className="h-4 w-4" strokeWidth={1.5} />
      </button>

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <span
            ref={tooltipRef}
            role="tooltip"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${coords.width}px`,
            }}
            className="z-50 rounded-xl border bg-parchment-card p-3 text-left text-xs shadow-md"
          >
            <span className="block font-medium text-parchment-ink">{title}</span>
            <span className="mt-1 block font-normal leading-relaxed text-parchment-secondary">
              {description}
            </span>
          </span>,
          document.body,
        )}
    </span>
  );
}
