import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import HandNote from '../ui/HandNote';
import Reveal from '../ui/Reveal';
import SectionHeading from '../ui/SectionHeading';

function FaqItem({ faq, index, isOpen, onToggle }) {
    const buttonId = `faq-button-${index}`;
    const panelId = `faq-panel-${index}`;

    return (
        <li className={`rounded-md border transition duration-300 ${isOpen ? 'border-ember/40 bg-oxblood/30' : 'border-bone/10 bg-coal/60 hover:border-bone/20'}`}>
            <h3>
                <button
                    id={buttonId}
                    type="button"
                    onClick={onToggle}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className="flex w-full items-center gap-4 px-5 py-5 text-left sm:px-6"
                >
                    <span className="eyebrow shrink-0 text-ember-ink">{String(index + 1).padStart(2, '0')}</span>
                    <span className="flex-1 text-base font-medium text-bone sm:text-lg">{faq.question}</span>
                    <span
                        className={`grid size-8 shrink-0 place-items-center rounded-full border transition duration-300 ${
                            isOpen ? 'rotate-45 border-ember bg-ember text-on-ember' : 'border-bone/20 text-bone/70'
                        }`}
                    >
                        <Plus className="size-4" />
                    </span>
                </button>
            </h3>
            <AnimatePresence initial={false}>
                {isOpen && (
                    <motion.div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                    >
                        <p className="px-5 pb-6 pl-[3.25rem] text-sm leading-relaxed text-mist sm:px-6 whitespace-pre-line sm:pl-[3.75rem] sm:text-base">{faq.answer}</p>
                    </motion.div>
                )}
            </AnimatePresence>
        </li>
    );
}

export default function Faq({ id, content }) {
    const [openIndex, setOpenIndex] = useState(0);
    const faqs = content.items ?? [];

    return (
        <section id={id} aria-labelledby="faq-title" className="relative py-24 sm:py-32">
            <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8">
                <div className="relative">
                    <SectionHeading id="faq-title" eyebrow={content.eyebrow} title={content.title} highlight={content.highlight} />
                    {content.hand_note && (
                        <HandNote arrow="down-left" className="absolute top-6 right-[8%] hidden xl:flex">
                            {content.hand_note}
                        </HandNote>
                    )}
                </div>

                <Reveal as="ul" className="mx-auto mt-14 flex max-w-3xl flex-col gap-3">
                    {faqs.map((faq, index) => (
                        <FaqItem key={index} faq={faq} index={index} isOpen={openIndex === index} onToggle={() => setOpenIndex(openIndex === index ? null : index)} />
                    ))}
                </Reveal>

                {(content.footer_text || content.footer_link_label) && (
                    <p className="mt-10 text-center text-sm text-mist">
                        {content.footer_text}{' '}
                        {content.footer_link_label && (
                            <>
                                <a href={content.footer_link || '#contact'} className="text-bone underline decoration-ember underline-offset-4 transition hover:text-ember-ink">
                                    {content.footer_link_label}
                                </a>
                                .
                            </>
                        )}
                    </p>
                )}
            </div>
        </section>
    );
}
