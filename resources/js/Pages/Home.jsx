import { Head, usePage } from '@inertiajs/react';
import { useState } from 'react';
import VideoModal from '@/Components/VideoModal';
import CameraFlight from '@/Components/sections/CameraFlight';
import ContactSection from '@/Components/sections/ContactSection';
import CreativeNetwork from '@/Components/sections/CreativeNetwork';
import Expertise from '@/Components/sections/Expertise';
import Faq from '@/Components/sections/Faq';
import FeaturedProductions from '@/Components/sections/FeaturedProductions';
import FinalCta from '@/Components/sections/FinalCta';
import Hero from '@/Components/sections/Hero';
import ProductionProcess from '@/Components/sections/ProductionProcess';
import StudioIntro from '@/Components/sections/StudioIntro';
import Testimonials from '@/Components/sections/Testimonials';
import WhatWeDo from '@/Components/sections/WhatWeDo';
import SiteLayout from '@/Layouts/SiteLayout';

/**
 * Section keys (config/sections.php) mapped to the components that render them.
 */
const sectionComponents = {
    hero: Hero,
    camera_flight: CameraFlight,
    studio_intro: StudioIntro,
    services: WhatWeDo,
    featured_productions: FeaturedProductions,
    production_process: ProductionProcess,
    creative_network: CreativeNetwork,
    testimonials: Testimonials,
    expertise: Expertise,
    contact: ContactSection,
    faq: Faq,
    final_cta: FinalCta,
};

export default function Home({ sections, inquiryOptions }) {
    const { studio } = usePage().props;
    const [showreelUrl, setShowreelUrl] = useState(null);
    return (
        <SiteLayout>
            <Head>
                <title>{studio.seoTitle}</title>
                <meta head-key="description" name="description" content={studio.seoDescription} />
            </Head>

            {sections.map(({ key, anchor, content }) => {
                const Section = sectionComponents[key];

                if (!Section) {
                    return null;
                }

                return (
                    <Section
                        key={key}
                        id={anchor ?? undefined}
                        content={content}
                        options={key === 'contact' ? inquiryOptions : undefined}
                        onPlay={key === 'hero' ? () => setShowreelUrl(content.showreel_url ?? '') : undefined}
                    />
                );
            })}

            <VideoModal open={showreelUrl !== null} onClose={() => setShowreelUrl(null)} url={showreelUrl || null} />
        </SiteLayout>
    );
}
