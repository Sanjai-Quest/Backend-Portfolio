import React, { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

export const Lightbox: React.FC<{ image: { src: string; alt: string } | null; onClose: () => void }> = ({ image, onClose }) => {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!image) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [image, onClose]);

  return (
    <AnimatePresence>
      {image && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={image.alt}
          className="fixed inset-0 z-[75] flex items-center justify-center bg-bg/90 p-4 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close image"
            className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-xl border border-line-strong bg-surface-2 text-ink"
          >
            <X size={18} />
          </button>
          <motion.figure
            className="m-0 max-h-full max-w-4xl"
            initial={{ scale: 0.96 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
          >
            <img src={image.src} alt={image.alt} className="max-h-[82vh] w-auto rounded-xl border border-line-strong object-contain" />
            <figcaption className="mt-3 text-center text-sm text-ink-3">{image.alt}</figcaption>
          </motion.figure>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
