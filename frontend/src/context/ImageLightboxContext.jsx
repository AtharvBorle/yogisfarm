/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useCallback } from 'react';

const ImageLightboxContext = createContext(null);

export const useImageLightbox = () => {
    const ctx = useContext(ImageLightboxContext);
    if (!ctx) {
        return {
            lightboxState: { isOpen: false, images: [], initialIndex: 0, title: '' },
            openLightbox: () => {},
            closeLightbox: () => {}
        };
    }
    return ctx;
};

export const ImageLightboxProvider = ({ children }) => {
    const [lightboxState, setLightboxState] = useState({
        isOpen: false,
        images: [],
        initialIndex: 0,
        title: ''
    });

    const openLightbox = useCallback(({ images = [], initialIndex = 0, title = '' }) => {
        const cleanImages = (Array.isArray(images) ? images : [images]).filter(Boolean);
        if (cleanImages.length === 0) return;

        const safeIndex = Math.max(0, Math.min(initialIndex, cleanImages.length - 1));
        setLightboxState({
            isOpen: true,
            images: cleanImages,
            initialIndex: safeIndex,
            title
        });
    }, []);

    const closeLightbox = useCallback(() => {
        setLightboxState(prev => ({
            ...prev,
            isOpen: false
        }));
    }, []);

    return (
        <ImageLightboxContext.Provider value={{ lightboxState, openLightbox, closeLightbox }}>
            {children}
        </ImageLightboxContext.Provider>
    );
};
