import React from 'react';
import { Link } from 'react-router-dom';
import { CorePillars, PartnerLogos } from '../components/FeatureBanners';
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
                    heading="About Yogi’s Farms"
                    sectionStyle={{ padding: '10px 0 20px 0' }}
                />

                {/* Core Pillars (Pillars from Home page) */}
                <CorePillars />

                {/* Partner Logos (Find us on from Home page) */}
                <PartnerLogos />
            </div>

            <FloatingSidebar />
        </main>
    );
};

export default About;
