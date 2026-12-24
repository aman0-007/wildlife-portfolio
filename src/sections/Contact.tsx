import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { site } from '@/data/site';
import { useExhibition } from '@/components/Exhibition';
import { ArrowRight, Close } from '@/components/Icons';
import { PhotoFrame } from '@/components/PhotoFrame';
import { trips } from '@/data/trips';
import { isNow, span, upcoming } from '@/lib/dates';
import { edit } from '@/lib/preview';
import { findPhoto, findPhotos, gallery } from '@/lib/content';

const kinds = [
  { id: 'collaboration', label: 'Collaboration', prompt: 'What would you like to make together?' },
  { id: 'assignment', label: 'Assignment', prompt: 'What is the story, and who is it for?' },
  { id: 'licensing', label: 'Licence or print', prompt: 'Where will it appear, or hang? Sizes and dates help.' },
  { id: 'trip', label: 'Join a trip', prompt: 'Have you photographed wildlife before? What do you hope to see?' },
  { id: 'other', label: 'Something else', prompt: 'What is on your mind?' },
] as const;
type Kind = (typeof kinds)[number]['id'];

const empty = { kind: 'collaboration' as Kind, name: '', email: '', photos: [] as string[], print: '', trip: '', use: 'Editorial', where: '', when: '', message: '' };
type Values = typeof empty;
type Errors = Partial<Record<keyof Values, string>>;
const DRAFT = 'enquiry-draft-2';

function readDraft(): Values {
  try { return { ...empty, ...JSON.parse(sessionStorage.getItem(DRAFT) ?? '{}') }; } catch { return empty; }
}

function letter(v: Values) {
  const extra = v.kind === 'licensing'
    ? [...findPhotos(v.photos).map((p) => `Photograph: ${p.title} (${p.id})`), v.print && `Print: ${v.print}`, `Use: ${v.use}`]
    : v.kind === 'trip' ? [trips.filter((t) => t.slug === v.trip).map((t) => `Trip: ${t.title}, ${span(t)}`)[0]]
    : v.kind === 'assignment' ? [v.where && `Where: ${v.where}`, v.when && `When: ${v.when}`] : [];
  return {
    subject: `${kinds.find((k) => k.id === v.kind)!.label} enquiry from ${v.name}`,
    body: [v.message, '', ...extra.filter(Boolean), '', v.name, v.email].join('\n').replace(/\n{3,}/g, '\n\n'),
  };
}

function Field({ id, label, error, children, className = '' }: { id: string; label: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[0.95rem] text-bone/85">{label}</label>
      {children}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm text-[#f0ad96]">{error}</p>}
    </div>
  );
}

export function Contact() {
  const { enquiry, setEnquiry } = useExhibition();
  const joinable = upcoming(trips).filter((t) => t.access === 'open' && !isNow(t));
  const [v, setV] = useState<Values>(readDraft);
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<'edit' | 'sending' | 'sent' | 'compose' | 'error'>('edit');
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null);
  const cover = findPhoto(site.contactPhoto);
  const kind = kinds.find((k) => k.id === v.kind)!;
  const mail = letter(v);
  const wanted = findPhotos(v.photos);

  useEffect(() => { try { sessionStorage.setItem(DRAFT, JSON.stringify(v)); } catch { /* private mode */ } }, [v]);
  useEffect(() => {
    if (!enquiry) return;
    const { photos, print = '', trip } = enquiry;
    setV((s) => (trip ? { ...s, kind: 'trip', trip } : { ...s, kind: 'licensing', photos: photos ?? [], print, use: print ? 'Print for my wall' : s.use }));
    setState('edit');
    setEnquiry(null);
  }, [enquiry, setEnquiry]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => { setV((s) => ({ ...s, [key]: value })); setErrors((e) => ({ ...e, [key]: undefined })); };
  const bind = (key: 'name' | 'email' | 'where' | 'when' | 'message' | 'use' | 'trip') => ({
    id: `enquiry-${key}`, name: key, value: v[key], className: 'field',
    'aria-invalid': !!errors[key], 'aria-describedby': errors[key] ? `enquiry-${key}-error` : undefined,
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const found: Errors = {};
    if (!v.name.trim()) found.name = 'Please add your name.';
    if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) found.email = 'Please add an email address I can reply to.';
    if (v.kind === 'licensing' && !wanted.length) found.photos = 'Please choose a photograph.';
    if (v.kind === 'trip' && !joinable.some((t) => t.slug === v.trip)) found.trip = 'Please choose a trip.';
    if (v.message.trim().length < 10) found.message = 'A sentence or two will help me answer well.';
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) { document.getElementById(`enquiry-${first}`)?.focus(); return; }
    if (!site.contact.formEndpoint) { setCopied(null); setState('compose'); return; }
    setState('sending');
    try {
      const res = await fetch(site.contact.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...v, photos: wanted.map((p) => p.title).join(', '), subject: mail.subject }) });
      if (!res.ok) throw new Error(String(res.status));
      setState('sent');
      setV(empty);
    } catch { setState('error'); }
  }

  return (
    <section id="contact" tabIndex={-1} data-tone="dark" data-over aria-labelledby="contact-title" className="relative isolate overflow-hidden bg-char text-bone outline-none">
      {cover && <div className="absolute inset-0 -z-10"><PhotoFrame photo={cover} sizes="100vw" ratio={null} className="h-full" decorative /><div {...edit('site', 'contactPhoto')} className="absolute inset-0 bg-[linear-gradient(rgb(16_19_16/0.5),rgb(16_19_16/0.72)_45%,#141713)] lg:bg-[linear-gradient(to_top,#141713,transparent_30%),linear-gradient(to_right,rgb(16_19_16/0.25),rgb(16_19_16/0.9)_52%)]" /></div>}
      <div {...edit('site', 'contactPhoto')} className="gutter grid gap-14 pb-20 pt-40 lg:min-h-svh lg:grid-cols-2 lg:gap-24 lg:pb-28 lg:pt-32">
        <div className="flex flex-col lg:justify-between">
          <h2 id="contact-title" className="t-xl max-w-[9ch]" {...edit('site', 'headings.contact')}>{site.headings.contact}</h2>
          <div className="mt-8">
            <p className="prose-field max-w-[32ch]" {...edit('site', 'contact.invitation')}>{site.contact.invitation}</p>
            <a href={`mailto:${site.contact.email}`} className="link mt-5 text-lg" {...edit('site', 'contact.email')}>{site.contact.email}</a><br />
            <a href={site.contact.instagram.url} target="_blank" rel="noreferrer" className="link text-lg" {...edit('site', 'contact.instagram')}>Instagram, {site.contact.instagram.handle}</a>
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {state === 'sent' || state === 'compose' ? (
            <motion.div key="after" role="status" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="self-center">
              {state === 'sent' ? (
                <><h3 className="t-lg">Thank you. It arrived.</h3><p className="mt-3 max-w-[46ch] text-bone/85">{site.contact.replyNote}</p><button type="button" className="link mt-3" onClick={() => setState('edit')}>Write another</button></>
              ) : (
                <>
                  <h3 className="t-md">Your letter is ready to send</h3>
                  <p className="mt-2 max-w-[50ch] text-bone/85">Nothing has been sent yet. Open it in your email app, or copy it and send it to {site.contact.email}.</p>
                  <div className="mt-5 border-l border-bone/40 pl-5"><p className="font-medium">{mail.subject}</p><p className="mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap text-bone/85" data-lenis-prevent>{mail.body}</p></div>
                  <div className="mt-5 flex flex-wrap gap-x-8">
                    <a className="link" href={`mailto:${site.contact.email}?subject=${encodeURIComponent(mail.subject)}&body=${encodeURIComponent(mail.body)}`}>Open in email <ArrowRight /></a>
                    <button type="button" className="link" onClick={() => { const text = `${mail.subject}\n\n${mail.body}`; Promise.resolve().then(() => navigator.clipboard.writeText(text)).then(() => setCopied('yes'), () => setCopied('no')); }}>{copied === 'yes' ? 'Copied' : copied === 'no' ? 'Could not copy, please select the text' : 'Copy the letter'}</button>
                    <button type="button" className="link" onClick={() => setState('edit')}>Keep editing</button>
                  </div>
                </>
              )}
            </motion.div>
          ) : (
            <motion.form key="form" noValidate onSubmit={submit} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-7 self-center">
              <fieldset>
                <legend className="text-[0.95rem] text-bone/85">This is about</legend>
                <div className="mt-1 flex flex-wrap gap-x-7">
                  {kinds.filter((k) => k.id !== 'trip' || joinable.length).map((k) => (
                    <label key={k.id} className={`relative flex min-h-11 cursor-pointer items-center font-display text-xl transition-opacity sm:text-2xl ${v.kind === k.id ? '' : 'opacity-70 hover:opacity-100'} has-focus-visible:outline-2 has-focus-visible:outline-lichen`}>
                      <input id={`enquiry-kind-${k.id}`} type="radio" name="kind" className="sr-only" checked={v.kind === k.id} onChange={() => set('kind', k.id)} />{k.label}
                      {v.kind === k.id && <motion.span layoutId="kind-mark" className="absolute inset-x-0 bottom-1 h-[2px] bg-lichen" transition={{ duration: 0.5, ease: [0.22, 0.8, 0.24, 1] }} />}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-7 sm:grid-cols-2">
                <Field id="enquiry-name" label="Your name" error={errors.name}><input {...bind('name')} autoComplete="name" /></Field>
                <Field id="enquiry-email" label="Your email" error={errors.email}><input {...bind('email')} type="email" autoComplete="email" /></Field>
              </div>
              {v.kind === 'licensing' && (
                <div>
                  {wanted.length > 0 && (
                    <ul className="mb-5 flex flex-wrap gap-3" aria-label="Photographs you are asking about">
                      {wanted.map((p) => (
                        <li key={p.id} className="relative w-24"><PhotoFrame photo={p} sizes="6rem" ratio={1} decorative />
                          <button type="button" aria-label={`Leave out ${p.title}`} onClick={() => set('photos', v.photos.filter((id) => id !== p.id))} className="absolute right-0 top-0 grid size-9 place-items-center bg-char/75 hover:text-lichen"><Close /></button></li>
                      ))}
                    </ul>
                  )}
                  {v.print && <p className="mb-5 flex items-center gap-3">As a print: {v.print}<button type="button" aria-label="Not as this print" onClick={() => set('print', '')} className="grid size-9 place-items-center hover:text-lichen"><Close /></button></p>}
                  <div className="grid gap-7 sm:grid-cols-2">
                    <Field id="enquiry-photos" label={wanted.length ? 'Add another photograph' : 'Photograph'} error={errors.photos}>
                      <select id="enquiry-photos" className="field" value="" aria-invalid={!!errors.photos} aria-describedby={errors.photos ? 'enquiry-photos-error' : undefined} onChange={(e) => set('photos', [...v.photos, e.target.value])}>
                        <option value="">Choose one</option>{gallery.filter((p) => !v.photos.includes(p.id)).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
                    </Field>
                    <Field id="enquiry-use" label="Use"><select {...bind('use')}>{['Print for my wall', 'Editorial', 'Book or magazine', 'Commercial', 'Exhibition', 'Education or conservation'].map((o) => <option key={o}>{o}</option>)}</select></Field>
                  </div>
                </div>
              )}
              {v.kind === 'trip' && <Field id="enquiry-trip" label="Which one" error={errors.trip}><select {...bind('trip')}><option value="">Choose one</option>{joinable.map((t) => <option key={t.slug} value={t.slug}>{t.title}, {span(t)}</option>)}</select></Field>}
              {v.kind === 'assignment' && (
                <div className="grid gap-7 sm:grid-cols-2">
                  <Field id="enquiry-where" label="Where (if you know)"><input {...bind('where')} /></Field>
                  <Field id="enquiry-when" label="When (roughly)"><input {...bind('when')} /></Field>
                </div>
              )}
              <Field id="enquiry-message" label={kind.prompt} error={errors.message}><textarea {...bind('message')} rows={4} className="field resize-y" /></Field>
              {state === 'error' && <p role="alert" className="text-[#f0ad96]">The message did not go through. Your text is still here: try again, or write to {site.contact.email}.</p>}
              <button type="submit" disabled={state === 'sending'} className="flex min-h-13 items-center gap-4 bg-bone px-7 font-medium text-ink transition-colors duration-300 hover:bg-lichen disabled:opacity-60">{state === 'sending' ? 'Sending' : 'Send enquiry'} <ArrowRight /></button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
