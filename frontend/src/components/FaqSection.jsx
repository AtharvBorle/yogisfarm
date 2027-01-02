import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const FaqSection = ({ heading = 'Frequently Asked Questions', faqs = [], style = {} }) => {
    const [openIndex, setOpenIndex] = useState(0);

    if (!faqs || faqs.length === 0) return null;

    const toggle = (idx) => {
        setOpenIndex((prev) => (prev === idx ? -1 : idx));
    };

    return (
        <section
            className="section-padding"
            style={{
                backgroundColor: '#F9FCF7',
                borderTop: '1px solid #E6EFE4',
                padding: '44px 0',
                ...style
            }}
        >
            <div style={{ maxWidth: 'var(--yf-container-max)', margin: '0 auto', padding: '0 var(--yf-container-pad)' }}>
                <div
                    style={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: '14px',
                        border: '1px solid #E6EFE4',
                        padding: 'clamp(22px, 3vw, 38px)',
                        fontFamily: 'Poppins, sans-serif'
                    }}
                >
                    <h2
                        style={{
                            color: '#0A6738',
                            fontFamily: 'Poppins, sans-serif',
                            fontSize: 'clamp(19px, 1.5vw, 23px)',
                            fontWeight: 700,
                            lineHeight: 1.35,
                            marginTop: 0,
                            marginBottom: '20px'
                        }}
                    >
                        {heading}
                    </h2>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {faqs.map((item, idx) => {
                            const isOpen = openIndex === idx;
                            return (
                                <div
                                    key={item.q}
                                    style={{
                                        border: `1px solid ${isOpen ? '#0A6738' : '#E6EFE4'}`,
                                        borderRadius: '10px',
                                        overflow: 'hidden',
                                        transition: 'border-color 0.2s ease'
                                    }}
                                >
                                    <button
                                        type="button"
                                        onClick={() => toggle(idx)}
                                        aria-expanded={isOpen}
                                        style={{
                                            width: '100%',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            gap: '14px',
                                            textAlign: 'left',
                                            padding: '14px 18px',
                                            backgroundColor: isOpen ? '#F2FFD6' : '#FAFDF8',
                                            border: 'none',
                                            cursor: 'pointer',
                                            color: '#0A6738',
                                            fontFamily: 'Poppins, sans-serif',
                                            fontSize: 'clamp(13.5px, 0.95vw, 15px)',
                                            fontWeight: 600,
                                            lineHeight: 1.45
                                        }}
                                    >
                                        <span>{item.q}</span>
                                        <span style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
                                            {isOpen ? <ChevronUp size={18} color="#0A6738" /> : <ChevronDown size={18} color="#0A6738" />}
                                        </span>
                                    </button>
                                    {isOpen && (
                                        <div
                                            style={{
                                                padding: '14px 18px',
                                                backgroundColor: '#FFFFFF',
                                                color: '#444444',
                                                fontSize: 'clamp(13px, 0.92vw, 14.5px)',
                                                lineHeight: 1.7
                                            }}
                                        >
                                            {item.a}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
};

export default FaqSection;
