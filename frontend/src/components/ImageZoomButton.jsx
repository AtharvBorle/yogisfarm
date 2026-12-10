import React from 'react';

const SIZES = {
    sm: { btn: 22, icon: 13 },
    md: { btn: 32, icon: 18 },
    lg: { btn: 40, icon: 22 }
};

const ImageZoomButton = ({
    onClick,
    size = 'md',
    style = {},
    className = '',
    ariaLabel = 'View full image'
}) => {
    const dim = SIZES[size] || SIZES.md;

    const handleClick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (onClick) onClick(e);
    };

    return (
        <button
            type="button"
            className={`yf-image-zoom-btn yf-zoom-${size} ${className}`.trim()}
            onClick={handleClick}
            onMouseDown={(e) => e.stopPropagation()}
            aria-label={ariaLabel}
            title="View full image"
            style={{
                position: 'absolute',
                top: size === 'sm' ? '4px' : size === 'lg' ? '12px' : '8px',
                right: size === 'sm' ? '4px' : size === 'lg' ? '12px' : '8px',
                width: `${dim.btn}px`,
                height: `${dim.btn}px`,
                borderRadius: '50%',
                backgroundColor: '#FFFFFF',
                border: '1px solid rgba(0, 0, 0, 0.08)',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.14)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 0,
                cursor: 'pointer',
                zIndex: 14,
                transition: 'transform 0.18s ease, box-shadow 0.18s ease',
                ...style
            }}
        >
            <svg
                width={dim.icon}
                height={dim.icon}
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
            >
                <circle
                    cx="10.5"
                    cy="10.5"
                    r="6.75"
                    stroke="#0A6738"
                    strokeWidth="2.3"
                />
                <path
                    d="M15.6 15.6L20.5 20.5"
                    stroke="#0A6738"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                />
                <path
                    d="M10.5 7.75V13.25M7.75 10.5H13.25"
                    stroke="#0A6738"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                />
            </svg>
        </button>
    );
};

export default ImageZoomButton;
