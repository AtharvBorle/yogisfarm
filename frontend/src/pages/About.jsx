import React from 'react';
import { Link } from 'react-router-dom';
import { PartnerLogos } from '../components/FeatureBanners';
import FloatingSidebar from '../components/FloatingSidebar';
import useSEO from '../hooks/useSEO';

import WhyChooseSection from '../components/WhyChooseSection';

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

                {/* Partner Logos (Find us on from Home page) */}
                <PartnerLogos />
            </div>

            <FloatingSidebar />
        </main>
    );
};

export default About;
