import React from 'react';
import { Link } from 'react-router-dom';
import { PartnerLogos } from '../components/FeatureBanners';
import FloatingSidebar from '../components/FloatingSidebar';
import useSEO from '../hooks/useSEO';

import WhyChooseSection from '../components/WhyChooseSection';
import FaqSection from '../components/FaqSection';

const ABOUT_FAQS = [
    {
        q: '1. Which is the best traditional food brand in Pune?',
        a: "When choosing a traditional food brand, look for quality ingredients, transparent product information and preparation practices that align with your preferences. Yogi's Farms is a Pune-based brand inspired by traditional Indian food practices."
    },
    {
        q: '2. Where can I buy traditional food products in Pune?',
        a: "You can explore traditional food products through the Yogi's Farms online store. We are based in Warje, Pune, and serve customers through our online platform."
    },
    {
        q: '3. What should I look for when choosing a food products brand?',
        a: 'Consider ingredient quality, product information, sourcing practices, packaging and transparency when selecting a food brand for your household.'
    },
    {
        q: '4. Why choose traditional Indian food products?',
        a: 'Traditional Indian food products are inspired by generations of culinary practices and regional food traditions. They offer a connection to familiar ingredients and cooking methods.'
    },
    {
        q: '5. How can I find a reliable food brand near me?',
        a: 'Look for brands that provide clear product details, accessible customer support, business information and transparent purchasing policies. You can also check their customer reviews before ordering.'
    },
    {
        q: "6. What makes Yogi's Farms different from other food brands?",
        a: "Yogi's Farms is inspired by traditional Indian food practices, thoughtful sourcing and a focus on quality. Our approach is centred on bringing traditional food values into modern households."
    }
];

const About = () => {
    useSEO({ key: 'about', canonical: 'https://yogisfarms.com/about-us' });

    return (
        <main className="main pages">
            {/* Standard Breadcrumb */}
            <div className="page-header breadcrumb-wrap" style={{ margin: '0' }}>
                <div className="container">
                    <div className="breadcrumb">
                        <Link to="/" rel="nofollow"><i className="fi-rs-home mr-5"></i>Home</Link>
                        <span></span> About Us
                    </div>
                </div>
            </div>

            <div className="page-content pt-10">
                {/* 12. About Yogi’s Farms Section */}
                <WhyChooseSection
                    heading="Traditional food brand in Pune"
                    headingTag="h1"
                    sectionStyle={{ padding: '10px 0 20px 0' }}
                    leftParagraphs={[
                        "At Yogi's Farms, we believe good food begins with quality ingredients, thoughtful sourcing, and traditional food practices. As a Traditional food brand in Pune, we value wholesome Indian food traditions that bring care, simplicity, and goodness to everyday meals.",
                        'Inspired by these time-honoured values, we bring traditional kitchen essentials into modern homes. Our approach focuses on thoughtful food choices, preserving traditional wisdom, and making wholesome food a meaningful part of everyday living.'
                    ]}
                />

                {/* About Us Page FAQ */}
                <FaqSection heading="Frequently Asked Questions" faqs={ABOUT_FAQS} />

                {/* Partner Logos (Find us on from Home page) */}
                <PartnerLogos />
            </div>

            <FloatingSidebar />
        </main>
    );
};

export default About;
