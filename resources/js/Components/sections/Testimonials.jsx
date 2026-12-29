import { Play, Quote } from 'lucide-react';
import { useState } from 'react';
import VideoModal from '../VideoModal';
import Eyebrow from '../ui/Eyebrow';
import HandNote from '../ui/HandNote';
import Media from '../ui/Media';
import Reveal from '../ui/Reveal';
import { youtubeId } from '@/lib/youtube';

function QuoteCard({ testimonial, badge, large = false, delay = 0 }) {
    return (
        <Reveal
            delay={delay}
            as="figure"
            className={`flex flex-col gap-6 rounded-md border p-6 sm:p-8 ${large ? 'border-ember/40 bg-ink/80' : 'border-bone/10 bg-ink/60'} backdrop-blur`}
        >
            <div className="flex items-center justify-between">
                <Quote className={`${large ? 'size-10' : 'size-7'} fill-ember text-ember-ink`} aria-hidden="true" />
                {badge && <span className="eyebrow text-[10px] text-mist">{badge}</span>}
            </div>
            <blockquote className={`${large ? 'text-xl leading-relaxed sm:text-2xl' : 'text-base leading-relaxed'} whitespace-pre-line text-bone/90`}>“{testimonial.quote}”</blockquote>
            <figcaption className="mt-auto flex items-center gap-3 border-t border-bone/10 pt-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-full border border-ember/40 bg-oxblood font-mono text-xs text-bone" aria-hidden="true">
                    {testimonial.initials}
                </span>
                <span className="flex flex-col">
                    <span className="text-sm font-medium text-bone">{testimonial.name}</span>
                    <span className="eyebrow text-[10px] text-mist">{testimonial.role}</span>
                </span>
            </figcaption>
        </Reveal>
    );
}

function VideoTestimonial({ videoTestimonial }) {
    const videoUrl = videoTestimonial.url;
    const [open, setOpen] = useState(false);
    const isPlayable = Boolean(youtubeId(videoUrl));
    const Wrapper = isPlayable ? 'button' : 'div';

    return (
        <Reveal delay={0.1}>
            <Wrapper
                {...(isPlayable ? { type: 'button', onClick: () => setOpen(true), 'aria-label': `Play video testimonial: ${videoTestimonial.name}` } : {})}
                className="group relative block aspect-[4/5] w-full overflow-hidden rounded-md border border-bone/10 text-left"
            >
                <Media name={videoTestimonial.image} alt={videoTestimonial.alt} sizes="(min-width: 1024px) 380px, 100vw" className="transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />
                <span className="absolute inset-0 grid place-items-center">
                    <span className="grid size-16 place-items-center rounded-full bg-ember text-on-ember shadow-[0_0_50px_8px_var(--glow-ember)] transition group-hover:scale-110">
                        <Play className="ml-1 size-6 fill-current" />
                    </span>
                </span>
                <span className="absolute right-0 bottom-0 left-0 flex flex-col gap-1 p-5">
                    <span className="eyebrow text-ember-ink">{videoTestimonial.label}</span>
                    <span className="text-sm text-bone">{videoTestimonial.name}</span>
                    {!isPlayable && <span className="eyebrow text-[10px] text-mist">Add a YouTube link in the admin panel to play this video</span>}
                </span>
            </Wrapper>
            {isPlayable && <VideoModal open={open} onClose={() => setOpen(false)} url={videoUrl} title={videoTestimonial.name} />}
        </Reveal>
    );
}

export default function Testimonials({ id, content }) {
    const [featured, ...others] = content.items ?? [];
    const hasVideo = Boolean(content.video_enabled);
    const videoTestimonial = {
        url: content.video_url,
        image: content.video_image,
        alt: content.video_alt,
        label: content.video_label,
        name: content.video_name,
    };

    return (
        <section id={id} aria-labelledby="testimonials-title" className="relative overflow-hidden py-24 sm:py-32">

            <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8">
                <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
                    <Reveal className="flex flex-col gap-6 lg:col-span-7">
                        {content.eyebrow && <Eyebrow className="self-start">{content.eyebrow}</Eyebrow>}
                        <h2 id="testimonials-title" className="headline text-[length:calc(clamp(2.6rem,7vw,5.75rem)*var(--heading-scale,1))] text-bone">
                            {content.title}
                            {content.highlight && (
                                <>
                                    <br />
                                    <span className="text-ember-ink">{content.highlight}</span>
                                </>
                            )}
                        </h2>
                    </Reveal>
                    <Reveal delay={0.1} className="flex flex-col gap-3 lg:col-span-5 lg:pb-3">
                        {content.intro && <p className="text-sm leading-relaxed whitespace-pre-line text-mist sm:text-base">{content.intro}</p>}
                        {content.hand_note && <HandNote arrow="down-left">{content.hand_note}</HandNote>}
                    </Reveal>
                </div>

                <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-12">
                    {featured && (
                        <div className="md:col-span-2 lg:col-span-5">
                            <div className="lg:sticky lg:top-28">
                                <QuoteCard testimonial={featured} badge={content.badge} large />
                            </div>
                        </div>
                    )}
                    {hasVideo && (
                        <div className="flex flex-col gap-5 lg:col-span-3 lg:pt-16">
                            <VideoTestimonial videoTestimonial={videoTestimonial} />
                        </div>
                    )}
                    <div className={`flex flex-col gap-5 ${hasVideo ? 'lg:col-span-4' : 'lg:col-span-7'}`}>
                        {others.map((testimonial, index) => (
                            <QuoteCard key={index} testimonial={testimonial} badge={content.badge} delay={0.1 + Math.min(index, 3) * 0.1} />
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
