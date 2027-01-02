import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const CATEGORY_CONTENT = {
    atta: {
        sections: [
            {
                heading: 'Buy Stone Ground Atta in Pune',
                paragraphs: [
                    "Looking to buy stone ground atta in Pune for your everyday cooking needs? Yogi's Farms brings together traditional flour essentials inspired by Indian food practices. Explore our collection and discover convenient options for your household's everyday cooking.",
                    "Flour is an important part of Indian kitchens, used in everyday meals, traditional breads and regional recipes. At Yogi's Farms, you can explore different flour varieties in one place and conveniently shop online."
                ]
            },
            {
                heading: 'Explore Traditional Stone Ground Flour Varieties',
                paragraphs: [
                    'Stone grinding is a traditional method of flour preparation in which grains are processed using grinding stones. It has been followed across Indian food traditions for generations and continues to be valued by households that appreciate traditional food preparation methods.',
                    'Our collection brings together different flour varieties for everyday cooking. Each variety has its own taste, texture and culinary uses, giving you options for preparing different traditional Indian recipes.'
                ]
            },
            {
                heading: 'Why Choose Stone Ground Atta for Your Kitchen?',
                paragraphs: [
                    'Stone grinding connects everyday food preparation with longstanding Indian culinary practices. Here are some reasons to explore traditionally prepared flour:'
                ],
                bullets: [
                    {
                        label: 'Traditional Grinding Method',
                        text: 'A traditional approach that uses grinding stones to process grains into flour.'
                    },
                    {
                        label: 'Variety for Everyday Cooking',
                        text: 'Different flour options can be used for preparing rotis, bhakris and regional Indian recipes.'
                    },
                    {
                        label: 'Traditional Food Practices',
                        text: 'A familiar preparation approach that continues to be part of many Indian kitchens.'
                    },
                    {
                        label: 'Convenient Online Shopping',
                        text: "Explore available flour varieties, compare product details and order through the Yogi's Farms online store."
                    }
                ]
            },
            {
                heading: 'Buy Stone Ground Atta Online in Pune',
                paragraphs: [
                    "Searching for stone ground atta near me, chakki fresh atta near me or freshly milled atta near me? Yogi's Farms makes it convenient to explore traditional flour essentials online. Based in Warje, Pune, we serve customers looking for everyday kitchen essentials and provide delivery availability based on their location.",
                    'If you are looking for fresh stone milled atta, freshly milled chakki atta or stone ground atta flour, explore our collection and review individual product descriptions for preparation details, available pack sizes and prices.',
                    'Whether you are restocking your kitchen or exploring traditional flour options, you can browse the collection, choose suitable products and place your order online.'
                ]
            },
            {
                heading: "Shop Traditional Flour Essentials at Yogi's Farms",
                paragraphs: [
                    "At Yogi's Farms, we value traditional food practices and their place in modern Indian kitchens. Explore our Stone Ground Atta collection, discover different flour varieties and conveniently shop online.",
                    "If you are looking to buy stone ground atta in Pune, browse Yogi's Farms and find suitable flour essentials for your everyday cooking needs."
                ]
            }
        ],
        faqHeading: 'Frequently Asked Questions About Stone Ground Atta',
        faqs: [
            {
                q: '1. Where can I buy stone ground atta in Pune?',
                a: "You can explore and buy stone ground atta through Yogi's Farms online store. Based in Warje, Pune, we offer convenient online ordering for customers looking for traditional flour essentials."
            },
            {
                q: '2. Where can I find stone ground atta near me?',
                a: "If you are searching for stone ground atta near you in Pune, explore the Yogi's Farms online collection. Browse available flour varieties and check delivery availability for your location."
            },
            {
                q: '3. What is stone ground atta?',
                a: 'Stone ground atta is flour prepared by grinding grains between grinding stones. It is a traditional flour preparation method used for different grain varieties and everyday Indian cooking.'
            },
            {
                q: '4. What are the benefits of stone ground flour?',
                a: 'Stone ground flour is prepared using a traditional grinding method connected with longstanding Indian food practices. Its characteristics depend on the grain used and the actual milling process. You can explore different flour varieties according to your cooking preferences.'
            },
            {
                q: '5. Is stone ground flour healthy?',
                a: 'The nutritional value of stone ground flour depends on the grain, processing method and overall composition. Stone grinding alone does not guarantee that flour is healthier. Check the product ingredients and nutritional information when choosing flour.'
            },
            {
                q: '6. Where to buy freshly milled atta online?',
                a: "You can browse the Yogi's Farms online store to explore available flour varieties, compare product details and place your order conveniently. Check individual product information for details about the actual milling process and freshness."
            },
            {
                q: '7. What is the difference between stone ground atta and freshly milled atta?',
                a: 'Stone ground atta describes the grinding method, whereas freshly milled atta refers to how recently the flour was ground. These terms describe different aspects of flour preparation.'
            },
            {
                q: '8. What varieties are available in the Stone Ground Atta collection?',
                a: "Yogi's Farms offers a selection of traditional flour varieties. Browse the category to explore available options and compare product descriptions, pack sizes and prices."
            },
            {
                q: '9. Can I order stone ground atta online in Pune?',
                a: "Yes, you can browse the Stone Ground Atta collection on Yogi's Farms, select your preferred products and place an order online. Delivery availability can be checked during checkout."
            }
        ]
    },
    oil: {
        sections: [
            {
                heading: 'Buy Lakdi Ghana Oil in Pune',
                paragraphs: [
                    "Looking for Lakdi Ghana oil in Pune? Yogi's Farms brings traditional wood-pressed edible oil options to modern kitchens. Our collection focuses on traditional oil extraction practices and everyday cooking essentials, making it convenient to explore different oil varieties and choose according to your household needs.",
                    'Whether you are exploring traditional cooking oils or looking for wood-pressed alternatives for everyday meals, discover the available options through our online store.'
                ]
            },
            {
                heading: 'Explore Traditional Lakdi Ghana Wood Pressed Oil',
                paragraphs: [
                    'Lakdi Ghana oil is traditionally extracted using a wooden press, an oil extraction method followed in Indian households for generations. This traditional approach uses a wooden mechanism to extract oil from oilseeds and is valued by people who appreciate traditional food preparation practices.',
                    "At Yogi's Farms, you can explore different wood-pressed edible oil varieties for your kitchen. Our collection includes sunflower and groundnut oil options, allowing you to compare products and select according to your cooking preferences."
                ]
            },
            {
                heading: 'Understanding Wood Pressed Oil',
                paragraphs: [
                    'Wood-pressed oil is associated with traditional extraction methods that use wooden pressing equipment. When exploring wood pressed oil benefits, it is important to consider the source of the oilseed, extraction process, product quality and nutritional information rather than assuming every traditionally extracted oil has identical properties.',
                    'Different oils have different culinary characteristics, flavours and uses. Understanding these differences can help you select an option that suits your everyday cooking requirements.'
                ]
            },
            {
                heading: 'Buy Lakdi Ghana Oil Near Me in Pune',
                paragraphs: [
                    "Searching for Lakdi Ghana oil near me or Best Lakdi Ghana Oil near me? Yogi's Farms is based in Warje, Pune, and makes it convenient to explore traditional wood-pressed oil options through our online store.",
                    'If you are looking for Lakdi Ghana oil in Kothrud or other areas of Pune, browse our collection, compare available products and check delivery availability for your location.',
                    'You can also explore the Lakdi Ghana oil price list on our website to compare available products and their current prices before ordering.'
                ]
            },
            {
                heading: "Shop Lakdi Ghana Oil at Yogi's Farms",
                paragraphs: [
                    "Explore the Yogi's Farms collection and discover traditional wood-pressed edible oil options for your everyday kitchen. Compare available varieties, review product details and conveniently order online."
                ]
            }
        ],
        faqHeading: 'Frequently Asked Questions About Lakdi Ghana Oil',
        faqs: [
            {
                q: '1. Where can I buy Lakdi Ghana oil in Kothrud, Pune?',
                a: "Customers in Kothrud can explore the Lakdi Ghana Oil collection at Yogi's Farms through our online store. Browse the available varieties and check delivery availability for your address during checkout."
            },
            {
                q: '2. How can I find the best Lakdi Ghana oil near me in Pune?',
                a: "When looking for the best Lakdi Ghana oil near you, compare the oilseed used, extraction method, ingredient information, packaging and product quality. Yogi's Farms offers Lakdi Ghana Sunflower Oil and Lakdi Ghana Groundnut Oil for customers to explore online in Pune."
            },
            {
                q: '3. What is Lakdi Ghana oil?',
                a: 'Lakdi Ghana oil is traditionally extracted from oilseeds using a wooden pressing mechanism. This traditional extraction method has been used in Indian households for generations to prepare cooking oils.'
            },
            {
                q: '4. What is wood-pressed edible oil?',
                a: 'Wood-pressed edible oil is cooking oil extracted from oilseeds using a wooden pressing mechanism. It is a traditional oil extraction approach used for different oilseeds, including sunflower seeds and groundnuts.'
            },
            {
                q: '5. What are the benefits of wood-pressed oil? Is wood-pressed oil better?',
                a: 'Wood-pressed oil is valued for its traditional extraction process and characteristic flavour. Whether it is better depends on the oilseed, extraction conditions, nutritional composition and intended cooking use. No extraction method automatically makes an oil healthier in every respect.'
            },
            {
                q: '6. What is the difference between wood-pressed oil and cold-pressed oil?',
                a: 'Both terms describe oil extraction methods, but they are not necessarily interchangeable. Wood-pressed oil refers to extraction using wooden pressing equipment, while cold-pressed oil refers to an extraction process designed to limit heat generation. The actual processing conditions can vary between manufacturers.'
            },
            {
                q: '7. Which is the best Lakdi Ghana oil in Pune?',
                a: "The best Lakdi Ghana oil for your kitchen depends on your cooking preferences, preferred oilseed, product information and intended use. You can explore the Lakdi Ghana Sunflower Oil and Lakdi Ghana Groundnut Oil collections at Yogi's Farms and compare their details before choosing."
            },
            {
                q: '8. Is wood-pressed oil better than refined oil?',
                a: 'Wood-pressed and refined oils differ in their extraction and processing methods. The better choice depends on the oilseed, nutritional composition and your cooking requirements.'
            }
        ]
    }
};

const CategorySeoContent = ({ categoryKey }) => {
    const [openIndex, setOpenIndex] = useState(0);
    const data = categoryKey ? CATEGORY_CONTENT[categoryKey] : null;

    if (!data) return null;

    const toggle = (idx) => {
        setOpenIndex((prev) => (prev === idx ? -1 : idx));
    };

    return (
        <section
            className="section-padding"
            style={{
                backgroundColor: '#F9FCF7',
                borderTop: '1px solid #E6EFE4',
                padding: '44px 0'
            }}
        >
            <div style={{ maxWidth: 'var(--yf-container-max)', margin: '0 auto', padding: '0 var(--yf-container-pad)' }}>
                {/* Rich Category Content */}
                <div
                    style={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: '14px',
                        border: '1px solid #E6EFE4',
                        padding: 'clamp(22px, 3vw, 38px)',
                        marginBottom: '32px',
                        fontFamily: 'Poppins, sans-serif'
                    }}
                >
                    {data.sections.map((sec, idx) => (
                        <div
                            key={sec.heading}
                            style={{ marginBottom: idx === data.sections.length - 1 ? 0 : '28px' }}
                        >
                            <h2
                                style={{
                                    color: '#0A6738',
                                    fontFamily: 'Poppins, sans-serif',
                                    fontSize: 'clamp(19px, 1.5vw, 23px)',
                                    fontWeight: 700,
                                    lineHeight: 1.35,
                                    marginTop: 0,
                                    marginBottom: '12px'
                                }}
                            >
                                {sec.heading}
                            </h2>
                            {sec.paragraphs.map((p, pIdx) => (
                                <p
                                    key={pIdx}
                                    style={{
                                        color: '#444444',
                                        fontSize: 'clamp(13.5px, 0.95vw, 15px)',
                                        lineHeight: 1.75,
                                        marginTop: 0,
                                        marginBottom: pIdx === sec.paragraphs.length - 1 && !sec.bullets ? 0 : '12px'
                                    }}
                                >
                                    {p}
                                </p>
                            ))}
                            {sec.bullets && (
                                <ul
                                    style={{
                                        paddingLeft: '20px',
                                        marginTop: '8px',
                                        marginBottom: 0,
                                        listStyleType: 'disc'
                                    }}
                                >
                                    {sec.bullets.map((b) => (
                                        <li
                                            key={b.label}
                                            style={{
                                                color: '#444444',
                                                fontSize: 'clamp(13.5px, 0.95vw, 15px)',
                                                lineHeight: 1.7,
                                                marginBottom: '8px'
                                            }}
                                        >
                                            <strong style={{ color: '#0A6738' }}>{b.label}:</strong> {b.text}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    ))}
                </div>

                {/* FAQ Accordion */}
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
                        {data.faqHeading}
                    </h2>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {data.faqs.map((item, idx) => {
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

export default CategorySeoContent;
