import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Img } from '../../data/projects';
import { Reveal } from '../interactions/Reveal';

/**
 * Annotated interface gallery. Asymmetric rhythm (wide / pair / wide…),
 * numbered annotations, and a keyboard-accessible lightbox built on <dialog>.
 */
export function Gallery({ images }: { images: Img[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal();
    if (open === null && d.open) d.close();
  }, [open]);

  const step = (dir: number) => setOpen((o) => (o === null ? o : (o + dir + images.length) % images.length));

  return (
    <>
      <div className="cs-gallery">
        {images.map((img, i) => {
          const wide = i % 3 === 0;
          return (
            <Reveal key={img.src} className={`cs-shot${wide ? ' cs-shot--wide' : ''}`} delay={(i % 3) * 0.05}>
              <button type="button" className="cs-shot-btn frame" onClick={() => setOpen(i)} aria-label={`Enlarge: ${img.alt}`} data-cursor="view" data-cursor-label="Zoom">
                <img src={img.src} alt={img.alt} loading="lazy" decoding="async" width={1600} height={1000} />
              </button>
              {img.caption && (
                <p className="cs-shot-cap">
                  <span className="cs-shot-n mono">{String(i + 1).padStart(2, '0')}</span>
                  <span>{img.caption}</span>
                </p>
              )}
            </Reveal>
          );
        })}
      </div>

      <dialog
        ref={dialog}
        className="cs-lightbox"
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === dialog.current && setOpen(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') step(1);
          if (e.key === 'ArrowLeft') step(-1);
        }}
        aria-label="Image viewer"
      >
        {open !== null && (
          <div className="cs-lightbox-inner">
            <img src={images[open].src} alt={images[open].alt} />
            <div className="cs-lightbox-bar">
              <span className="label">
                {String(open + 1).padStart(2, '0')} / {String(images.length).padStart(2, '0')}
              </span>
              <p>{images[open].caption ?? images[open].alt}</p>
              <span className="cs-lightbox-ctrl">
                <button type="button" className="icon-btn" onClick={() => step(-1)} aria-label="Previous image">
                  <ChevronLeft aria-hidden />
                </button>
                <button type="button" className="icon-btn" onClick={() => step(1)} aria-label="Next image">
                  <ChevronRight aria-hidden />
                </button>
                <button type="button" className="icon-btn" onClick={() => setOpen(null)} aria-label="Close viewer" autoFocus>
                  <X aria-hidden />
                </button>
              </span>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
