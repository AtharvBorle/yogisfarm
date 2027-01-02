import React from 'react';
import grainBanner from '../assets/figma/image_find/Yogis-Farms-Grain-Banner.png';
import iconApproval from '../assets/figma/icon_approval.svg';
import iconGears from '../assets/figma/icon_gears.svg';
import iconVision from '../assets/figma/icon_vision.svg';
import iconQuality from '../assets/figma/image_find/4-quality.svg';
import iconHome from '../assets/figma/image_find/5-home.svg';
import iconValues from '../assets/figma/image_find/6-values.svg';

const PILLARS = [
    {
        icon: iconApproval,
        title: 'Thoughtful Ingredient Selection',
        subtitle: 'Quality Begins at the Source',
        description:
            'Good food starts with choosing the right ingredients. We pay attention to the selection and sourcing of food ingredients that become part of our everyday cooking essentials. Our focus is on bringing carefully considered food products to family kitchens.'
    },
    {
        icon: iconGears,
        title: 'Inspired by Traditional Methods',
        subtitle: 'Keeping Food Traditions Alive',
        description:
            'Traditional food preparation has been part of Indian kitchens for generations. From traditional oil extraction to stone-ground flour preparation, we draw inspiration from familiar food practices while bringing these essentials into modern homes.'
    },
    {
        icon: iconVision,
        title: 'Clear Product Information',
        subtitle: 'Know What Goes into Your Food',
        description:
            'We believe informed food choices begin with transparency. From product ingredients to processing and packaging details, we aim to provide clear information so families can make confident decisions about their everyday food products.'
    },
    {
        icon: iconQuality,
        title: 'Attention to Product Quality',
        subtitle: 'Care in Every Detail',
        description:
            'Quality matters when choosing cooking oils, whole wheat flour, and other kitchen essentials. We give thoughtful attention to product selection, handling, and consistency to make everyday food choices easier for our customers.'
    },
    {
        icon: iconHome,
        title: 'Essentials for Everyday Cooking',
        subtitle: 'Made for Everyday Kitchens',
        description:
            'Everyday meals deserve thoughtful ingredients. Our range of traditional oils and whole wheat flour is designed to fit naturally into everyday cooking, helping families find familiar food essentials for their kitchens.'
    },
    {
        icon: iconValues,
        title: 'Value Beyond the Price',
        subtitle: 'Thoughtful Choices, Everyday Value',
        description:
            'We believe good value comes from more than just the price tag. Our approach focuses on product quality, meaningful sourcing, and traditional food preparation to offer food essentials that families can confidently consider for everyday use.'
    }
];

const DEFAULT_LEFT_PARAGRAPHS = [
    'Some traditions are worth preserving, especially those that shape the way we prepare our food. For generations, Indian households have followed thoughtful food preparation practices, valuing patience, quality ingredients, and traditional methods.',
    'Inspired by these time-honoured practices, we bring traditional food essentials into modern kitchens. Through our range of Lakdi Ghana Oil and Stone Ground Whole Wheat Atta, we aim to keep the connection between traditional food preparation and everyday cooking alive.'
];

const DEFAULT_RIGHT_HEADING = 'Why We Believe in Traditional Food Practices';

const DEFAULT_RIGHT_PARAGRAPHS = [
    "Traditional food preparation is more than a way of making food; it is a part of India's culinary heritage.",
    'Methods such as wooden ghana oil extraction and traditional stone grinding have been followed across generations. These practices inspire our approach to the products we offer and remind us of the importance of understanding how everyday food essentials are prepared.',
    "At Yogi's Farms, we believe these traditional methods deserve a meaningful place in modern households."
];

const WhyChooseSection = ({
    heading = 'Why Families Choose Yogi’s Farms',
    headingTag: HeadingTag = 'h3',
    showBanner = true,
    showPillars = true,
    sectionStyle = { paddingTop: '40px', paddingBottom: '0px' },
    leftParagraphs = DEFAULT_LEFT_PARAGRAPHS,
    rightHeading = DEFAULT_RIGHT_HEADING,
    rightParagraphs = DEFAULT_RIGHT_PARAGRAPHS
}) => {
    return (
        <section className="section-padding" style={sectionStyle}>
            <div style={{ maxWidth: 'var(--yf-container-max)', margin: '0 auto', padding: '0 var(--yf-container-pad)' }}>
                <HeadingTag
                    className="why-choose-title global-heading-style"
                    style={{ color: '#0A6738', fontFamily: 'Poppins, sans-serif', fontWeight: 700, margin: '0 0 30px 0' }}
                >
                    {heading}
                </HeadingTag>

                {showBanner && (
                    <div
                        className="why-choose-banner"
                        style={{ position: 'relative', width: '100%', borderRadius: '15px', overflow: 'hidden', marginBottom: '40px' }}
                    >
                        <img
                            src={grainBanner}
                            alt="Yogi's Farms Grain Banner"
                            style={{ width: '100%', height: 'auto', display: 'block' }}
                        />
                    </div>
                )}

                <div className="row" style={{ marginBottom: '50px' }}>
                    <div className="col-md-5">
                        <div className="why-choose-desc-1" style={{ color: '#0A6738', fontSize: 'clamp(14px, 1.05vw, 17px)', fontWeight: 600, lineHeight: '1.6', fontFamily: 'Poppins, sans-serif' }}>
                            {leftParagraphs.map((text, idx) => (
                                <p
                                    key={idx}
                                    style={{
                                        color: 'inherit',
                                        fontSize: 'inherit',
                                        fontWeight: 'inherit',
                                        lineHeight: 'inherit',
                                        fontFamily: 'inherit',
                                        marginBottom: idx === leftParagraphs.length - 1 ? '0' : '18px'
                                    }}
                                >
                                    {text}
                                </p>
                            ))}
                        </div>
                    </div>
                    <div className="col-md-7">
                        <div className="why-choose-desc-2" style={{ color: '#666', fontSize: 'clamp(13px, 0.95vw, 15px)', lineHeight: '1.6', fontFamily: 'Poppins, sans-serif' }}>
                            {rightHeading && (
                                <p style={{ color: '#555', fontSize: 'inherit', fontWeight: 700, lineHeight: 'inherit', fontFamily: 'inherit', marginBottom: '12px' }}>
                                    {rightHeading}
                                </p>
                            )}
                            {rightParagraphs.map((text, idx) => (
                                <p
                                    key={idx}
                                    style={{
                                        color: 'inherit',
                                        fontSize: 'inherit',
                                        lineHeight: 'inherit',
                                        fontFamily: 'inherit',
                                        marginBottom: idx === rightParagraphs.length - 1 ? '0' : '12px'
                                    }}
                                >
                                    {text}
                                </p>
                            ))}
                        </div>
                    </div>
                </div>

                {showPillars && (
                <div className="row text-start why-choose-points-grid flex-nowrap flex-md-wrap overflow-auto auto-scroll-container" style={{ paddingBottom: '0px' }}>
                    {PILLARS.map((item) => (
                        <div key={item.title} className="col-10 col-sm-6 col-md-4 mb-30" style={{ flexShrink: 0 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: '#F2FFD6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <img src={item.icon} alt={item.title} style={{ width: '30px' }} />
                                </div>
                                <h4 style={{ fontSize: 'clamp(16px, 1.15vw, 19px)', fontWeight: 700, color: '#0A6738', margin: 0 }}>
                                    {item.title}
                                </h4>
                                <p style={{ fontSize: 'clamp(12px, 0.9vw, 14px)', fontWeight: 700, margin: 0, color: '#333' }}>
                                    {item.subtitle}
                                </p>
                                <p style={{ fontSize: 'clamp(12px, 0.9vw, 14px)', color: '#666', lineHeight: '1.5' }}>
                                    {item.description}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
                )}
            </div>
        </section>
    );
};

export default WhyChooseSection;
