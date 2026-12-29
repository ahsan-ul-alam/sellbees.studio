import { useForm, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, CircleAlert, CircleCheck, Clock, LoaderCircle, Mail, MapPin, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import Eyebrow from '../ui/Eyebrow';
import HandNote from '../ui/HandNote';
import Media from '../ui/Media';
import Reveal from '../ui/Reveal';
import { SELECT_SERVICE_EVENT } from '@/lib/selectService';

const initialData = {
    full_name: '',
    email: '',
    phone: '',
    company: '',
    service: '',
    budget: '',
    timeline: '',
    description: '',
    reference_url: '',
};

function Field({ label, name, error, required = false, hint, children }) {
    return (
        <div className="flex flex-col gap-2">
            <label htmlFor={name} className="eyebrow flex items-center justify-between gap-2 text-bone/80">
                <span>
                    {label}
                    {required && <span className="text-ember-ink"> *</span>}
                </span>
                {hint && <span className="text-[10px] tracking-[0.1em] text-mist normal-case">{hint}</span>}
            </label>
            {children}
            {error && (
                <p id={`${name}-error`} className="flex items-center gap-1.5 text-xs text-ember-ink" role="alert">
                    <CircleAlert className="size-3.5 shrink-0" />
                    {error}
                </p>
            )}
        </div>
    );
}

function SuccessPanel({ title, message, onReset }) {
    return (
        <motion.div
            key="success"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex min-h-[520px] flex-col items-center justify-center gap-6 p-8 text-center"
            role="status"
        >
            <span className="grid size-20 place-items-center rounded-full bg-ember/15 text-ember-ink ring-1 ring-ember/40">
                <CircleCheck className="size-10" />
            </span>
            {title && <h3 className="headline text-5xl text-bone">{title}</h3>}
            <p className="max-w-sm text-sm leading-relaxed text-mist">{message}</p>
            <button type="button" onClick={onReset} className="btn-ghost">
                Send another inquiry
            </button>
        </motion.div>
    );
}

export default function ContactSection({ id, content, options }) {
    const { studio } = usePage().props;
    const [successMessage, setSuccessMessage] = useState(null);
    const [requestError, setRequestError] = useState(null);
    const { data, setData, post, processing, errors, reset, clearErrors } = useForm(initialData);

    useEffect(() => {
        const handleSelect = (event) => {
            if (options.services[event.detail]) {
                setSuccessMessage(null);
                setData('service', event.detail);
            }
        };

        window.addEventListener(SELECT_SERVICE_EVENT, handleSelect);

        return () => window.removeEventListener(SELECT_SERVICE_EVENT, handleSelect);
    }, [options.services, setData]);

    const submit = (event) => {
        event.preventDefault();
        setRequestError(null);

        post('/inquiries', {
            preserveScroll: true,
            onSuccess: (page) => {
                if (page.props.errors && Object.keys(page.props.errors).length > 0) {
                    return;
                }

                setSuccessMessage(page.flash?.success ?? 'Thank you — your inquiry has been received.');
                reset();
            },
            onHttpException: () => {
                setRequestError('Something went wrong on our side. Please try again, or email us directly.');

                return false;
            },
            onNetworkError: () => {
                setRequestError('We could not reach the server. Check your connection and try again.');

                return false;
            },
        });
    };

    const inputProps = (name) => ({
        id: name,
        name,
        value: data[name],
        onChange: (event) => {
            setData(name, event.target.value);

            if (errors[name]) {
                clearErrors(name);
            }
        },
        'aria-invalid': errors[name] ? true : undefined,
        'aria-describedby': errors[name] ? `${name}-error` : undefined,
        className: `field ${errors[name] ? 'border-ember/70' : ''}`,
    });

    const contactItems = content.show_details
        ? [
              { icon: Mail, label: 'Email', value: studio.contact.email, href: `mailto:${studio.contact.email}` },
              { icon: Phone, label: 'Phone', value: studio.contact.phone, href: `tel:${studio.contact.phone.replace(/[^\d+]/g, '')}` },
              { icon: MapPin, label: 'Studio', value: studio.contact.location },
              { icon: Clock, label: 'Hours', value: studio.contact.hours },
          ].filter((item) => item.value)
        : [];

    return (
        <section id={id} aria-labelledby="contact-title" className="relative overflow-hidden py-24 sm:py-32">
            <div className="pointer-events-none absolute inset-0 opacity-30" aria-hidden="true">
                <Media name={content.background_image} alt="" sizes="100vw" />
                <div className="absolute inset-0 bg-gradient-to-b from-ink via-ink/80 to-ink" />
            </div>

            <div className="relative mx-auto grid max-w-[1440px] gap-14 px-5 sm:px-8 lg:grid-cols-12 lg:gap-10">
                <div className="flex flex-col gap-8 lg:col-span-5 lg:pt-6">
                    <Reveal className="flex flex-col gap-6">
                        {content.eyebrow && <Eyebrow className="self-start">{content.eyebrow}</Eyebrow>}
                        <h2 id="contact-title" className="headline text-[length:calc(clamp(2.75rem,7vw,5.5rem)*var(--heading-scale,1))] text-bone">
                            {content.title}
                            {content.highlight && (
                                <>
                                    <br />
                                    <span className="text-ember-ink">{content.highlight}</span>
                                </>
                            )}
                        </h2>
                        {content.intro && <p className="max-w-md text-base leading-relaxed whitespace-pre-line text-mist">{content.intro}</p>}
                    </Reveal>

                    {contactItems.length > 0 && (
                    <Reveal delay={0.1} as="ul" className="grid gap-px overflow-hidden rounded-md border border-bone/10 bg-bone/10 sm:grid-cols-2">
                        {contactItems.map(({ icon: Icon, label, value, href }) => (
                            <li key={label} className="flex items-start gap-3 bg-ink/90 p-5">
                                <Icon className="mt-0.5 size-4 shrink-0 text-ember-ink" />
                                <span className="flex min-w-0 flex-col gap-1">
                                    <span className="eyebrow text-[10px] text-mist">{label}</span>
                                    {href ? (
                                        <a href={href} className="truncate text-sm text-bone transition hover:text-ember-ink">
                                            {value}
                                        </a>
                                    ) : (
                                        <span className="text-sm text-bone">{value}</span>
                                    )}
                                </span>
                            </li>
                        ))}
                    </Reveal>
                    )}

                    {studio.socials.length > 0 && (
                    <Reveal delay={0.15} className="flex flex-col gap-3">
                        {content.socials_label && <p className="eyebrow text-mist">{content.socials_label}</p>}
                        <ul className="flex flex-wrap gap-2">
                            {studio.socials.map((social, index) => (
                                <li key={index}>
                                    <a
                                        href={social.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="eyebrow inline-flex items-center gap-1.5 rounded-full border border-bone/15 px-4 py-2 text-bone/80 transition hover:border-ember hover:text-bone"
                                    >
                                        {social.label}
                                        <ArrowUpRight className="size-3" />
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </Reveal>
                    )}

                    {content.hand_note && (
                        <HandNote arrow="down-right" className="hidden self-end lg:flex">
                            {content.hand_note}
                        </HandNote>
                    )}
                </div>

                <Reveal delay={0.1} className="relative lg:col-span-7">
                    <div className="absolute -inset-px rounded-lg bg-gradient-to-br from-ember/60 via-ember/10 to-transparent" aria-hidden="true" />
                    <div className="relative overflow-hidden rounded-lg bg-coal/95 backdrop-blur-xl">
                        <div className="flex items-center justify-between border-b border-bone/10 px-6 py-4 sm:px-8">
                            <p className="eyebrow text-bone">{content.form_title}</p>
                            {content.reply_badge && (
                                <p className="eyebrow flex items-center gap-2 text-mist">
                                    <span className="size-1.5 animate-pulse rounded-full bg-ember" />
                                    {content.reply_badge}
                                </p>
                            )}
                        </div>

                        <AnimatePresence mode="wait">
                            {successMessage ? (
                                <SuccessPanel key="success" title={content.success_title} message={successMessage} onReset={() => setSuccessMessage(null)} />
                            ) : (
                                <motion.form
                                    key="form"
                                    onSubmit={submit}
                                    noValidate
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="grid gap-5 p-6 sm:grid-cols-2 sm:p-8"
                                >
                                    {(errors.form || requestError) && (
                                        <div className="flex items-start gap-3 rounded-sm border border-ember/50 bg-oxblood/60 p-4 text-sm text-bone sm:col-span-2" role="alert">
                                            <CircleAlert className="mt-0.5 size-4 shrink-0 text-ember-ink" />
                                            {errors.form ?? requestError}
                                        </div>
                                    )}

                                    <Field label="Full name" name="full_name" error={errors.full_name} required>
                                        <input type="text" autoComplete="name" placeholder="Jane Doe" required {...inputProps('full_name')} />
                                    </Field>
                                    <Field label="Email address" name="email" error={errors.email} required>
                                        <input type="email" autoComplete="email" placeholder="you@company.com" required {...inputProps('email')} />
                                    </Field>
                                    <Field label="Phone number" name="phone" error={errors.phone}>
                                        <input type="tel" autoComplete="tel" placeholder="+00 000 000 000" {...inputProps('phone')} />
                                    </Field>
                                    <Field label="Company / Brand" name="company" error={errors.company}>
                                        <input type="text" autoComplete="organization" placeholder="Your company" {...inputProps('company')} />
                                    </Field>
                                    <Field label="Service required" name="service" error={errors.service} required>
                                        <select required {...inputProps('service')}>
                                            <option value="" disabled>
                                                Select a service
                                            </option>
                                            {Object.entries(options.services).map(([value, label]) => (
                                                <option key={value} value={value}>
                                                    {label}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>
                                    <Field label="Project timeline" name="timeline" error={errors.timeline} required>
                                        <select required {...inputProps('timeline')}>
                                            <option value="" disabled>
                                                Select a timeline
                                            </option>
                                            {Object.entries(options.timelines).map(([value, label]) => (
                                                <option key={value} value={value}>
                                                    {label}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>

                                    <fieldset className="flex flex-col gap-2 sm:col-span-2" aria-describedby={errors.budget ? 'budget-error' : undefined}>
                                        <legend className="eyebrow mb-2 text-bone/80">
                                            Project budget<span className="text-ember-ink"> *</span>
                                        </legend>
                                        <div className="flex flex-wrap gap-2">
                                            {Object.entries(options.budgets).map(([value, label]) => {
                                                const isSelected = data.budget === value;

                                                return (
                                                    <label
                                                        key={value}
                                                        className={`eyebrow cursor-pointer rounded-sm border px-4 py-3 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ember ${
                                                            isSelected ? 'border-ember bg-ember text-on-ember' : 'border-line bg-ink/70 text-bone/70 hover:border-bone/40'
                                                        }`}
                                                    >
                                                        <input
                                                            type="radio"
                                                            name="budget"
                                                            value={value}
                                                            checked={isSelected}
                                                            onChange={() => {
                                                                setData('budget', value);
                                                                clearErrors('budget');
                                                            }}
                                                            className="sr-only"
                                                        />
                                                        {label}
                                                    </label>
                                                );
                                            })}
                                        </div>
                                        {errors.budget && (
                                            <p id="budget-error" className="flex items-center gap-1.5 text-xs text-ember-ink" role="alert">
                                                <CircleAlert className="size-3.5 shrink-0" />
                                                {errors.budget}
                                            </p>
                                        )}
                                    </fieldset>

                                    <div className="sm:col-span-2">
                                        <Field label="Project description" name="description" error={errors.description} required hint={`${data.description.length} / 5000`}>
                                            <textarea
                                                rows={5}
                                                maxLength={5000}
                                                placeholder="What are you making, who is it for, and what should it achieve?"
                                                required
                                                {...inputProps('description')}
                                            />
                                        </Field>
                                    </div>
                                    <div className="sm:col-span-2">
                                        <Field label="Reference / Inspiration URL" name="reference_url" error={errors.reference_url}>
                                            <input type="url" placeholder="https://" {...inputProps('reference_url')} />
                                        </Field>
                                    </div>

                                    <div className="flex flex-col gap-4 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                                        <p className="text-xs text-mist">{content.privacy_note}</p>
                                        <button type="submit" disabled={processing} className="btn-primary disabled:cursor-wait disabled:opacity-70">
                                            {processing ? (
                                                <>
                                                    Sending
                                                    <LoaderCircle className="size-4 animate-spin" />
                                                </>
                                            ) : (
                                                <>
                                                    {content.submit_label || 'Send inquiry'}
                                                    <ArrowUpRight className="size-4" />
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </motion.form>
                            )}
                        </AnimatePresence>
                    </div>
                </Reveal>
            </div>
        </section>
    );
}
