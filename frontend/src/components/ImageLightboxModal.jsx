import React, { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useImageLightbox } from '../context/ImageLightboxContext';

const ImageLightboxModal = () => {
    const { lightboxState, closeLightbox } = useImageLightbox();
    const { isOpen, images, initialIndex, title } = lightboxState;

    const [currentIndex, setCurrentIndex] = useState(0);
    const [prevIsOpen, setPrevIsOpen] = useState(false);

    // Capture initial index cleanly when modal opens; never auto-advance inside modal
    if (isOpen !== prevIsOpen) {
        setPrevIsOpen(isOpen);
        if (isOpen) {
            setCurrentIndex(initialIndex || 0);
        }
    }

    const total = images.length;
    const safeIndex = total > 0 ? Math.max(0, Math.min(currentIndex, total - 1)) : 0;
    const currentSrc = images[safeIndex];

    const goPrev = () => {
        if (total <= 1) return;
        setCurrentIndex((prev) => (prev - 1 + total) % total);
    };

    const goNext = () => {
        if (total <= 1) return;
        setCurrentIndex((prev) => (prev + 1) % total);
    };

    useEffect(() => {
        if (!isOpen) return;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                closeLightbox();
            } else if (e.key === 'ArrowLeft' && total > 1) {
                setCurrentIndex((prev) => (prev - 1 + total) % total);
            } else if (e.key === 'ArrowRight' && total > 1) {
                setCurrentIndex((prev) => (prev + 1) % total);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, total, closeLightbox]);

    if (!isOpen || !currentSrc) return null;

    return (
        <>
            <style dangerouslySetInnerHTML={{
                __html: `
                    @keyframes yfLightboxFadeIn {
                        from { opacity: 0; }
                        to { opacity: 1; }
                    }
                    @keyframes yfLightboxScaleIn {
                        from { opacity: 0; transform: scale(0.95); }
                        to { opacity: 1; transform: scale(1); }
                    }
                    .yf-lightbox-backdrop {
                        position: fixed;
                        inset: 0;
                        background-color: rgba(15, 23, 42, 0.72);
                        backdrop-filter: blur(12px);
                        -webkit-backdrop-filter: blur(12px);
                        z-index: 999999;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        padding: 24px;
                        animation: yfLightboxFadeIn 0.2s ease-out;
                    }
                    .yf-lightbox-card {
                        position: relative;
                        max-width: min(86vw, 720px);
                        max-height: 82vh;
                        background-color: #FFFFFF;
                        border-radius: 18px;
                        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.45);
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        animation: yfLightboxScaleIn 0.22s cubic-bezier(0.16, 1, 0.3, 1);
                    }
                    .yf-lightbox-img {
                        display: block;
                        max-width: min(86vw, 720px);
                        max-height: 82vh;
                        width: auto;
                        height: auto;
                        object-fit: contain;
                        border-radius: 18px;
                        user-select: none;
                    }
                    .yf-lightbox-close {
                        position: absolute;
                        top: 12px;
                        right: 12px;
                        width: 34px;
                        height: 34px;
                        border-radius: 50%;
                        background-color: #FFFFFF;
                        color: #111827;
                        border: 1px solid #E5E7EB;
                        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        cursor: pointer;
                        z-index: 5;
                        padding: 0;
                        transition: transform 0.15s ease, background-color 0.15s ease;
                    }
                    .yf-lightbox-close:hover {
                        background-color: #F3F4F6;
                        transform: scale(1.06);
                    }
                    .yf-lightbox-nav {
                        position: fixed;
                        top: 50%;
                        transform: translateY(-50%);
                        width: 42px;
                        height: 42px;
                        border-radius: 50%;
                        background-color: #FFFFFF;
                        color: #0A6738;
                        border: 1.5px solid #0A6738;
                        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25);
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        cursor: pointer;
                        z-index: 1000000;
                        padding: 0;
                        transition: transform 0.15s ease, background-color 0.15s ease;
                    }
                    .yf-lightbox-nav:hover {
                        background-color: #F0FDF4;
                        transform: translateY(-50%) scale(1.06);
                    }
                    .yf-lightbox-nav-prev {
                        left: 32px;
                    }
                    .yf-lightbox-nav-next {
                        right: 32px;
                    }
                    .yf-lightbox-pill {
                        position: absolute;
                        bottom: -18px;
                        left: 50%;
                        transform: translateX(-50%);
                        background-color: rgba(17, 24, 39, 0.92);
                        border: 1.5px solid #0A6738;
                        color: #FFFFFF;
                        padding: 5px 14px;
                        border-radius: 999px;
                        font-size: 12px;
                        font-weight: 600;
                        font-family: 'Poppins', sans-serif;
                        white-space: nowrap;
                        max-width: 82vw;
                        overflow: hidden;
                        text-overflow: ellipsis;
                        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
                        z-index: 5;
                    }
                    @media (max-width: 767px) {
                        .yf-lightbox-backdrop {
                            padding: 16px;
                        }
                        .yf-lightbox-card,
                        .yf-lightbox-img {
                            max-width: 92vw;
                            max-height: 76vh;
                        }
                        .yf-lightbox-nav {
                            width: 36px;
                            height: 36px;
                        }
                        .yf-lightbox-nav-prev {
                            left: 10px;
                        }
                        .yf-lightbox-nav-next {
                            right: 10px;
                        }
                    }
                `
            }} />

            <div
                className="yf-lightbox-backdrop"
                onClick={closeLightbox}
                role="dialog"
                aria-modal="true"
                aria-label="Full Image Preview"
            >
                {total > 1 && (
                    <button
                        type="button"
                        className="yf-lightbox-nav yf-lightbox-nav-prev"
                        onClick={(e) => {
                            e.stopPropagation();
                            goPrev();
                        }}
                        aria-label="Previous image"
                    >
                        <ChevronLeft size={22} strokeWidth={2.5} />
                    </button>
                )}

                <div className="yf-lightbox-card" onClick={(e) => e.stopPropagation()}>
                    <button
                        type="button"
                        className="yf-lightbox-close"
                        onClick={closeLightbox}
                        aria-label="Close full image"
                    >
                        <X size={18} strokeWidth={2.5} />
                    </button>

                    <img
                        src={currentSrc}
                        alt={title || `Preview ${safeIndex + 1}`}
                        className="yf-lightbox-img"
                    />

                    {(total > 1 || title) && (
                        <div className="yf-lightbox-pill">
                            {total > 1
                                ? `${safeIndex + 1} / ${total}${title ? ` • ${title}` : ''}`
                                : title}
                        </div>
                    )}
                </div>

                {total > 1 && (
                    <button
                        type="button"
                        className="yf-lightbox-nav yf-lightbox-nav-next"
                        onClick={(e) => {
                            e.stopPropagation();
                            goNext();
                        }}
                        aria-label="Next image"
                    >
                        <ChevronRight size={22} strokeWidth={2.5} />
                    </button>
                )}
            </div>
        </>
    );
};

export default ImageLightboxModal;
