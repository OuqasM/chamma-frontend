import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, imageUrl } from '../lib/api'
import { useApp } from '../context/AppContext'
import Carousel from '../components/Carousel'
import Catalogue from './Catalogue'
import { Spinner, ErrorState } from '../components/Spinner'
import { ProductCard } from '../components/ProductCard'
import useSeo from '../hooks/useSeo'
import { absolute, organisationJsonLd } from '../lib/seo'

function Section({ title, action, children }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 className="font-serif text-2xl text-noir">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

/** Reference-style brand card: full-bleed image + dark overlay, name
 *  bottom-left and a white pill "Discover" CTA inside the frame, whole tile
 *  links to the brand — the same treatment the category card used. The image
 *  is cropped to fill a fixed ratio, so every tile is the same size whatever
 *  the uploaded photo's own dimensions are. */
function BrandCard({ brand, discoverLabel }) {
  const { locale, dir } = useApp()
  const image = imageUrl(brand.logo)
  const href = `/${locale}/brands/${brand.slug}`
  // Forward affordance: points right in LTR, and mirrors to point left in RTL
  // so it always reads as "onward" in the direction the reader scans.
  const arrow = dir === 'rtl' ? 'M15 19l-7-7 7-7' : 'M9 5l7 7-7 7'

  return (
    <Link to={href} className="group relative block w-full overflow-hidden rounded-2xl bg-ivory">
      <div className="relative aspect-[4/3]">
        {image ? (
          <img
            src={image}
            alt={brand.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-stone-300">Chamma</div>
        )}
        <div className="absolute inset-0 bg-black/50" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-3 p-6 sm:p-7">
          <h3 className="font-serif text-lg leading-snug text-white sm:text-xl">
            {brand.name}
          </h3>
          <span className="inline-flex items-center gap-2 rounded-full border border-white px-5 py-2 text-[11px] uppercase tracking-widest text-white transition group-hover:bg-ivory group-hover:text-noir">
            {discoverLabel}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5" aria-hidden="true">
              <path d={arrow} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </div>
    </Link>
  )
}

export default function Home() {
  const { locale, t } = useApp()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [offers, setOffers] = useState([])
  const [section, setSection] = useState('perfumes')
  const [filtersActive, setFiltersActive] = useState(false)

  useEffect(() => {
    let alive = true
    setData(null)
    setError(null)
    api
      .home(locale)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [locale])

  useEffect(() => {
    let alive = true
    setOffers([])
    api
      .offers(locale, { per_page: 12 })
      .then((res) => alive && setOffers(res.data || []))
      .catch(() => alive && setOffers([]))
    return () => {
      alive = false
    }
  }, [locale])

  useSeo({
    title: t('seo', 'siteName'),
    description: t('seo', 'homeDescription'),
    // No image of its own: the home URL is the one most often pasted into
    // WhatsApp, and it shares the branded og-image card (useSeo's default)
    // — the hero photograph with the logo and tagline set over it — rather
    // than the raw photograph, which reads as any perfume shop's picture.
    // Home has no alternates of its own: it is the x-default target, so all
    // three locales point back here rather than at each other.
    alternates: { fr: absolute('/fr'), ar: absolute('/ar'), en: absolute('/en') },
    canonical: absolute(`/${locale}`),
    jsonLd: data ? organisationJsonLd(data, locale) : null,
  })

  if (error) return <ErrorState message={error} />
  if (!data) return <Spinner label={t('common', 'loading')} />

  // A brand without a logo has nothing to show in a logo tile, so it is left
  // out rather than rendered as an empty placeholder.
  const brandTiles = (data.brands || []).filter((b) => b.logo)

  return (
    <>
      <section className="relative isolate overflow-hidden bg-noir">
        {/* Two artworks, each cropped for the shape it is shown in: a portrait
            photo (1080x1920) on small screens, where a tall frame suits it,
            and a landscape one (1536x1024) from `sm` up, where a wide frame
            does. `<picture>` swaps them, so neither is ever stretched to fit
            the wrong aspect ratio. `.hero-art` owns the fit and the focal
            point. */}
        <picture>
          <source media="(min-width: 640px)" srcSet="/hero/hero-desktop.jpg" />
          <img
            src="/hero/hero-mobile.jpg"
            alt=""
            aria-hidden="true"
            className="hero-art absolute -z-20"
          />
        </picture>
        {/* Scrim: a uniform dim for general contrast plus a directional wash
            that deepens under the copy, which always sits on the inline-start
            side. Mirrored for Arabic. */}
        <div className="absolute inset-0 -z-10 bg-noir/40" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-l from-transparent via-noir/30 to-noir/80 rtl:bg-gradient-to-r" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 md:py-28">
          <div className="max-w-xl">
            {data.hero?.eyebrow && (
              <p className="text-xs uppercase tracking-[0.3em] text-stone-300">{data.hero.eyebrow}</p>
            )}
            <h1 className="mt-3 font-serif text-4xl leading-tight text-white md:text-5xl">
              {t('home', 'heroTitle')}
            </h1>
            <div className="mt-7 flex gap-3">
              <Link
                to={`/${locale}/products`}
                className="rounded-full bg-ivory px-7 py-3 text-xs uppercase tracking-widest text-noir transition hover:bg-gold hover:text-white"
              >
                {t('nav', 'shop')}
              </Link>
              <Link
                to={`/${locale}/offers`}
                className="rounded-full border border-white/40 px-7 py-3 text-xs uppercase tracking-widest text-white transition hover:border-white"
              >
                {t('nav', 'offers')}
              </Link>
            </div>

            {data.promises && (
              <ul className="mt-9 space-y-1.5 text-xs text-stone-200">
                {data.promises.original && <li>• {data.promises.original}</li>}
                {data.promises.nationwide && <li>• {data.promises.nationwide}</li>}
                {data.promises.cod && <li>• {data.promises.cod}</li>}
                {data.promises.estimate && <li>• {data.promises.estimate}</li>}
              </ul>
            )}
          </div>
        </div>
      </section>

      {brandTiles.length > 0 && (
        <Section title={t('home', 'shopByBrand')}>
          <Carousel
            items={brandTiles}
            ariaLabel={t('home', 'shopByBrand')}
            autoplay={2500}
            perViewClass="[--pv:1] sm:[--pv:2] lg:[--pv:3]"
            renderItem={(b) => <BrandCard brand={b} discoverLabel={t('home', 'discover')} />}
          />
        </Section>
      )}

      {offers.length > 0 && (
        <Section
          title={t('nav', 'offers')}
          action={
            <Link
              to={`/${locale}/offers`}
              className="text-xs uppercase tracking-widest text-noir/60 transition hover:text-noir"
            >
              {t('home', 'discover')}
            </Link>
          }
        >
          <Carousel
            items={offers}
            ariaLabel={t('nav', 'offers')}
            perViewClass="[--pv:2] sm:[--pv:3] lg:[--pv:4]"
            renderItem={(p) => <ProductCard product={p} />}
          />
        </Section>
      )}

      {/* The boutique's own view, split into two collections. A refined switch
          chooses the department (perfumes or skincare) and the catalogue below
          shows only the products whose categories belong to that department. */}
      <div className="mx-auto max-w-7xl px-4 pt-14">
        <div className="flex flex-col items-center gap-5 text-center">
          <p className="text-[11px] uppercase tracking-[0.35em] text-stone-400">
            {t('home', 'sectionAria')}
          </p>
          <div
            className={`relative inline-flex items-center rounded-full border border-stone-200 bg-[#f7f4f1] p-1 shadow-[0_2px_18px_rgba(0,0,0,0.05)] transition-opacity ${
              filtersActive ? 'opacity-50' : ''
            }`}
            role="radiogroup"
            aria-label={t('home', 'sectionAria')}
          >
            {[
              { value: 'perfumes', label: t('home', 'perfumes') },
              { value: 'skincare', label: t('home', 'skincare') },
            ].map((opt) => {
              const active = section === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={filtersActive}
                  onClick={() => setSection(opt.value)}
                  className={`relative min-w-[148px] rounded-full px-8 py-3.5 text-[11px] font-medium uppercase tracking-[0.28em] transition-all duration-300 ease-out sm:min-w-[190px] sm:px-10 ${
                    active
                      ? 'bg-noir text-ivory shadow-[0_8px_24px_rgba(0,0,0,0.18)]'
                      : 'text-stone-500 hover:text-noir'
                  } ${filtersActive ? 'cursor-not-allowed' : ''}`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
          <div className="flex items-center gap-3" aria-hidden="true">
            <span className="h-px w-10 bg-gold/50" />
            <span className="h-1 w-1 rotate-45 bg-gold/70" />
            <span className="h-px w-10 bg-gold/50" />
          </div>
        </div>
      </div>

      <Catalogue mode="all" embedded section={section} onFiltersChange={setFiltersActive} />
    </>
  )
}
