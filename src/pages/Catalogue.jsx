import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useSearchParams } from 'react-router-dom'
import { api, PER_PAGE } from '../lib/api'
import { useApp } from '../context/AppContext'
import { absolute } from '../lib/seo'
import { ProductGrid } from '../components/ProductCard'
import { Pagination } from '../components/Pagination'
import { Spinner, ErrorState, EmptyState } from '../components/Spinner'
import useSeo from '../hooks/useSeo'

const SORTS = ['featured', 'newest', 'price_asc', 'price_desc', 'name']

/**
 * Category / brand / price, as a column on desktop and a slide-over panel on
 * small screens — a long list of every brand is not something to push a phone
 * user past before they reach a single product.
 */
function Filters({ category, brand, minPrice, maxPrice, bounds, onSelect, onClear, onClose, categories, brands }) {
  const { t, nav } = useApp()
  const visibleCategories = categories ?? nav?.categories ?? []
  const visibleBrands = brands ?? nav?.brands ?? []

  // The price fields are typed into, so they are committed on a pause: a
  // request per keystroke would flood the catalogue endpoint.
  const [min, setMin] = useState(minPrice)
  const [max, setMax] = useState(maxPrice)

  useEffect(() => setMin(minPrice), [minPrice])
  useEffect(() => setMax(maxPrice), [maxPrice])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (min !== minPrice) onSelect('min_price', min)
      if (max !== maxPrice) onSelect('max_price', max)
    }, 400)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min, max])

  return (
    <div className="space-y-7 text-sm">
      {/* The section heading and the rule are what turn three loose lists into
          one control. At `text-[10px]` on grey, with nothing under it, the
          heading was easier to miss than the category names themselves, so the
          list read as unlabelled text rather than as "a choice of category". */}
      <div>
        <p className="border-b border-stone-200 pb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-stone-500">
          {t('nav', 'categories')}
        </p>
        <ul className="mt-2 space-y-0.5">
          <li>
            <button
              onClick={() => onSelect('category', '')}
              className={`flex w-full items-center gap-2 px-2 py-1.5 text-start transition hover:bg-stone-50 hover:text-gold ${
                !category ? 'font-semibold text-gold' : 'text-stone-600'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 shrink-0 rounded-full transition ${
                  category ? 'bg-transparent' : 'bg-gold'
                }`}
              />
              {/* The first option of a list of categories is not a category, it
                  is the absence of one: every product. "View all" said that
                  less clearly than the label it now carries. */}
              {t('common', 'allProducts')}
            </button>
          </li>
          {visibleCategories.map((c) => (
            <li key={c.id}>
              <button
                onClick={() => onSelect('category', c.slug)}
                aria-pressed={category === c.slug}
                className={`flex w-full items-center gap-2 px-2 py-1.5 text-start transition hover:bg-stone-50 hover:text-gold ${
                  category === c.slug ? 'font-semibold text-gold' : 'text-stone-600'
                }`}
              >
                {/* The dot is the selection state, and it is marked
                    `aria-hidden` with `aria-pressed` on the button carrying
                    the real one, so a screen reader announces "pressed" rather
                    than a bullet character. Colour alone would not be enough
                    here anyway — a shopper who cannot see pink needs the weight
                    change too, which is why both are in the same class string. */}
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 shrink-0 rounded-full transition ${
                    category === c.slug ? 'bg-gold' : 'bg-transparent'
                  }`}
                />
                {c.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="border-b border-stone-200 pb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-stone-500">
          {t('nav', 'brands')}
        </p>
        <ul className="mt-2 space-y-0.5">
          {visibleBrands.map((b) => (
            <li key={b.id}>
              <button
                onClick={() => onSelect('brand', b.slug)}
                aria-pressed={brand === b.slug}
                className={`flex w-full items-center gap-2 px-2 py-1.5 text-start transition hover:bg-stone-50 hover:text-gold ${
                  brand === b.slug ? 'font-semibold text-gold' : 'text-stone-600'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 shrink-0 rounded-full transition ${
                    brand === b.slug ? 'bg-gold' : 'bg-transparent'
                  }`}
                />
                {b.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="border-b border-stone-200 pb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-stone-500">
          {t('product', 'price')}
        </p>
        {/* Taller than a 1.5 padding input because this is a two-field control
            people use on a phone: 32px is under the 44px comfortable target,
            and a hairline box also reads as a form to be submitted rather than
            a filter that is already live. */}
        <div className="mt-2.5 flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={min}
            onChange={(e) => setMin(e.target.value)}
            placeholder={bounds ? String(Math.floor(bounds.min)) : '0'}
            aria-label={`${t('product', 'price')} min`}
            className="w-full border border-stone-200 bg-ivory px-2.5 py-2.5 text-sm outline-none transition focus:border-gold"
          />
          <span aria-hidden="true" className="text-stone-400">–</span>
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={max}
            onChange={(e) => setMax(e.target.value)}
            placeholder={bounds ? String(Math.ceil(bounds.max)) : '0'}
            aria-label={`${t('product', 'price')} max`}
            className="w-full border border-stone-200 bg-ivory px-2.5 py-2.5 text-sm outline-none transition focus:border-gold"
          />
        </div>
        {bounds && (
          <p className="mt-1.5 text-[11px] text-stone-400">
            {bounds.count} · {bounds.min}–{bounds.max} MAD
          </p>
        )}
      </div>

      {onClose && (
        <div className="flex items-center gap-3 border-t border-stone-200 pt-4">
          <button
            onClick={onClear}
            className="flex-1 border border-stone-200 py-2.5 text-xs uppercase tracking-widest text-stone-500 hover:border-stone-400"
          >
            {t('common', 'clearAll')}
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-noir py-2.5 text-xs uppercase tracking-widest text-white hover:bg-gold"
          >
            {t('common', 'apply')}
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * The catalogue.
 *
 * It is a page of its own at `/{locale}/products`, and it is also the view the
 * home page shows under its hero: the whole list, with its filters, instead of
 * three shelves of four products. `embedded` is what tells the two apart.
 *
 * An embedded catalogue brings its heading, its filters, its grid and its page
 * row, and leaves the metadata alone: the page it sits on owns the canonical
 * and the description, and two writers on the same <head> would fight over it.
 */
export default function Catalogue({ mode = 'all', fixedCategory, fixedBrand, section, embedded = false, onFiltersChange }) {
  const { locale, t, nav } = useApp()
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)

  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  const query = useMemo(() => {
    const q = {
      page: params.get('page') || 1,
      per_page: params.get('per_page') || PER_PAGE,
      sort: params.get('sort') || (mode === 'offers' ? 'featured' : 'featured'),
      q: params.get('q') || undefined,
      section: section || params.get('section') || undefined,
      category: fixedCategory || params.get('category') || undefined,
      brand: fixedBrand || params.get('brand') || undefined,
      min_price: params.get('min_price') || undefined,
      max_price: params.get('max_price') || undefined,
    }
    return q
  }, [params, mode, fixedCategory, fixedBrand, section])

  // When the parent switches section (home Perfumes/Skincare toggle), drop
  // filters that don't belong to the selected section and go back to page 1.
  const prevSection = useRef(section)
  useEffect(() => {
    if (prevSection.current === section) return
    prevSection.current = section
    const next = new URLSearchParams(params)
    next.delete('category')
    next.delete('brand')
    next.delete('page')
    setParams(next, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    const fetcher = mode === 'offers' ? api.offers : mode === 'search' ? api.search : api.products

    fetcher(locale, query, { signal: controller.signal })
      .then((d) => {
        // Catalogue endpoints all answer with a paginator; normalise anyway.
        setData(Array.isArray(d) ? { data: d, meta: null } : d)
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message)
      })
      .finally(() => setLoading(false))

    return () => controller.abort()
  }, [locale, query, mode])

  // Pagination and sorting are trips to a different listing, so they start at
  // the top. Neither reaches `ScrollToTop`: both are `useSearchParams` writes
  // on the same pathname, and that component only jumps on a changed pathname
  // (or a push to one) — a replace is what the filter chips use, and those must
  // not yank the page. `page` is what the paginator changes, `sort` reorders
  // the whole list, and both hand you a new body of products to read. The mark
  // writes leave in `lastEditKey` is what keeps the distinction: a filter edit
  // in place — a chip, the sheet, "clear all" — also resets `page` to 1 as a
  // side effect, and that reset reads as the edit continuing rather than as a
  // trip to another page, so it is scrolled like any other filter edit: not at
  // all. The mark is also why the paginator and the sort select need no mark
  // themselves: an unmarked change is one setParam made for the listing, not
  // for a filter. The seam stays shut while the mobile filters sheet is up as
  // well — its selects trim the list live behind the panel, and the scroll
  // position is part of what the shopper is inspecting through it. The first
  // render is not a change: `ScrollToTop` has already asked for the top on
  // mount.
  const lastEditKey = useRef(null)
  const listingRef = useRef(null)
  useEffect(() => {
    const listing = `${query.page}|${query.sort}`
    const previous = listingRef.current
    listingRef.current = listing
    const edit = lastEditKey.current
    lastEditKey.current = null
    const editsInPlace = ['category', 'brand', 'min_price', 'max_price', 'filters'].includes(edit)
    if (previous === listing || previous === null || filtersOpen || editsInPlace) return
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [query.page, query.sort, filtersOpen])

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value === '' || value === null || value === undefined) next.delete(key)
    else next.set(key, value)
    if (key !== 'page') next.delete('page')
    if (key !== 'page' && key !== 'sort') lastEditKey.current = key
    setParams(next, { replace: true })
  }

  const products = data?.data || []
  const meta = data?.meta
  const bounds = meta?.bounds

  const clearFilters = () => {
    lastEditKey.current = 'filters'
    const next = new URLSearchParams(params)
    ;['category', 'brand', 'min_price', 'max_price'].forEach((k) => next.delete(k))
    next.delete('page')
    setParams(next, { replace: true })
  }

  // Escape and a tap on the scrim close the panel; the list keeps filtering
  // live behind it.
  useEffect(() => {
    if (!filtersOpen) return
    const onKey = (e) => e.key === 'Escape' && setFiltersOpen(false)
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [filtersOpen])

  const hasFilters = Boolean(query.category || query.brand || query.min_price || query.max_price)
  const activeCount = [query.category, query.brand, query.min_price, query.max_price].filter(Boolean).length
  const showSidebar = !fixedCategory && !fixedBrand

  useEffect(() => {
    onFiltersChange?.(hasFilters)
  }, [hasFilters, onFiltersChange])

  const title =
    mode === 'offers'
      ? t('nav', 'offers')
      : mode === 'search'
        ? `${t('nav', 'search')}: ${params.get('q') || ''}`
        : query.sort === 'newest'
          ? t('nav', 'new')
          : section
            ? t('home', section)
            : t('nav', 'shop')

  const isSearch = mode === 'search'

  // A listing that came back empty (a filter nothing matches, an offers page
  // between two promotions, a page number past the end) or one that failed:
  // both render a bare message on a 200 document, which is the other shape a
  // Google soft 404 takes. noindex asks for the URL's removal; the clean
  // canonical above already points a filtered view at its listing.
  const empty = !loading && !error && products.length === 0

  // Every listing view of the same products is one page as far as a crawler is
  // concerned. Search is the exception: it is noindex because the result set
  // changes with every query and there is nothing stable to rank.
  useSeo({
    title: mode === 'offers' ? t('seo', 'offersTitle') : `${title} | ${t('seo', 'siteName')}`,
    description: isSearch ? undefined : t('seo', mode === 'offers' ? 'offersDescription' : 'shopDescription'),
    canonical: absolute(isSearch ? `/${locale}/products` : `/${locale}/${mode === 'offers' ? 'offers' : 'products'}`),
    alternates: isSearch
      ? undefined
      : {
          fr: absolute(`/fr/${mode === 'offers' ? 'offers' : 'products'}`),
          ar: absolute(`/ar/${mode === 'offers' ? 'offers' : 'products'}`),
          en: absolute(`/en/${mode === 'offers' ? 'offers' : 'products'}`),
        },
    noindex: isSearch || Boolean(error) || empty,
    // An embedded catalogue leaves the metadata to the page it sits on.
    enabled: !embedded,
  })

  const visibleCategories = useMemo(() => {
    const list = nav?.categories || []
    const activeSection = section || params.get('section')
    if (!activeSection) return list
    const hasSectionData = list.some((c) => c.section)
    if (!hasSectionData) return list
    return list.filter((c) => c.section === activeSection)
  }, [nav, section, params])

  const visibleBrands = useMemo(() => {
    const list = nav?.brands || []
    const activeSection = section || params.get('section')
    if (!activeSection) return list
    const hasSectionData = list.some((b) => b.section)
    if (!hasSectionData) return list
    return list.filter((b) => b.section === activeSection)
  }, [nav, section, params])

  const filterProps = {
    category: query.category || '',
    brand: query.brand || '',
    minPrice: params.get('min_price') || '',
    maxPrice: params.get('max_price') || '',
    bounds,
    onSelect: setParam,
    categories: visibleCategories,
    brands: visibleBrands,
  }

  // The heading is an `h2` when the catalogue is embedded: the page it sits
  // on already has its own `h1`, and two of them on one page is a document
  // that says two different things about itself.
  const Heading = embedded ? 'h2' : 'h1'

  return (
    <div className={`mx-auto max-w-7xl px-4 ${embedded ? 'py-12' : 'py-10'}`}>
      <Heading className={`font-serif text-noir ${embedded ? 'text-2xl' : 'text-3xl'}`}>{title}</Heading>

      <div className="mt-8 grid gap-8 md:grid-cols-[220px_1fr]">
        {showSidebar && (
          <aside className="hidden md:block">
            <Filters {...filterProps} onClear={clearFilters} />
          </aside>
        )}

        <div>
          <div className="mb-6 flex items-center justify-between gap-3 border-b border-stone-200 pb-3 text-xs">
            {showSidebar && (
              /* Solid `noir` rather than an outline, and the count in `gold`
                 rather than on white. Most catalogue traffic on a phone arrives
                 with no filters set, so this is the only visible entry point to
                 filtering at all; as a hairline box at 12px it was the least
                 obvious thing in this bar, which is the opposite of what a
                 control is for. The badge only appears once something is
                 applied, so a first-time shopper is not shown a number they
                 cannot yet interpret. */
              <button
                type="button"
                onClick={() => setFiltersOpen(true)}
                className="flex items-center gap-2 bg-noir px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-gold md:hidden"
              >
                <span aria-hidden="true">☰</span>
                {t('common', 'filters')}
                {activeCount > 0 && (
                  <span className="rounded-full bg-gold px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                    {activeCount}
                  </span>
                )}
              </button>
            )}

            <span className={`text-stone-500 ${showSidebar ? 'hidden md:inline' : ''}`}>
              {meta?.total ?? products.length}
            </span>

            <label className="flex items-center gap-2">
              <span className="font-semibold uppercase tracking-widest text-stone-400">
                {t('common', 'sort')}
              </span>
              <select
                value={params.get('sort') || 'featured'}
                onChange={(e) => setParam('sort', e.target.value)}
                className="border border-stone-200 bg-ivory px-2.5 py-1.5 text-xs outline-none transition focus:border-gold"
              >
                {SORTS.map((s) => (
                  /* The label is translated rather than the slug with its
                     underscore swapped for a space. That was rendering
                     "price asc" into the select on the French and Arabic
                     pages, which reads as a broken control rather than an
                     option, and the underlying value is unchanged. */
                  <option key={s} value={s}>{t('common', `sortOptions.${s}`)}</option>
                ))}
              </select>
            </label>
          </div>

          {hasFilters && showSidebar && (
            /* Shown at every width now, and not only on a phone. These were
               `md:hidden`, which meant the desktop sidebar was the sole record
               of what was applied: a shopper who had narrowed to a price band
               had to scroll back up the column and re-read it to find out, and
               the only way to undo it was to find the same control again. The
               chip is the summary and the undo, so it belongs next to the
               results at any width. */
            <div className="mb-5 flex flex-wrap items-center gap-2">
              {[
                [query.category, nav?.categories?.find((c) => c.slug === query.category)?.name],
                [query.brand, nav?.brands?.find((b) => b.slug === query.brand)?.name],
              ].map(([slug, label], i) =>
                slug ? (
                  <button
                    key={i}
                    onClick={() => setParam(i === 0 ? 'category' : 'brand', '')}
                    className="flex items-center gap-1.5 bg-gold/10 px-2.5 py-1.5 text-[11px] font-medium text-noir transition hover:bg-gold hover:text-white"
                  >
                    {label} <span aria-hidden="true">✕</span>
                  </button>
                ) : null,
              )}
              {query.min_price && (
                <button
                  onClick={() => setParam('min_price', '')}
                  className="bg-gold/10 px-2.5 py-1.5 text-[11px] font-medium text-noir transition hover:bg-gold hover:text-white"
                >
                  ≥ {query.min_price} <span aria-hidden="true">✕</span>
                </button>
              )}
              {query.max_price && (
                <button
                  onClick={() => setParam('max_price', '')}
                  className="bg-gold/10 px-2.5 py-1.5 text-[11px] font-medium text-noir transition hover:bg-gold hover:text-white"
                >
                  ≤ {query.max_price} <span aria-hidden="true">✕</span>
                </button>
              )}
              <button
                onClick={clearFilters}
                className="px-1.5 py-1.5 text-[11px] text-stone-500 underline underline-offset-2 transition hover:text-gold"
              >
                {t('common', 'clearAll')}
              </button>
            </div>
          )}

          {error && <ErrorState message={error} />}
          {loading && !data && <Spinner label={t('common', 'loading')} />}
          {!loading && !error && products.length === 0 && <EmptyState title={t('common', 'empty')} />}

          {products.length > 0 && <ProductGrid products={products} />}

          <Pagination meta={meta} onPage={(page) => setParam('page', page)} />
        </div>
      </div>

      {/* Portalled so a filtered or transformed wrapper can never turn the
          panel into a box-sized overlay. */}
      {filtersOpen &&
        createPortal(
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label={t('common', 'close')}
            onClick={() => setFiltersOpen(false)}
            className="absolute inset-0 bg-noir/40"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('common', 'filters')}
            className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-ivory p-5 shadow-2xl"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-stone-200" aria-hidden="true" />
            <div className="mb-4 flex items-center justify-between">
              {/* The drawer is the whole filter experience on a phone, and it
                  opened on 12px wide-tracked grey — the least legible thing on
                  a surface held a few centimetres from the face. */}
              <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-noir">
                {t('common', 'filters')}
              </h2>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                aria-label={t('common', 'close')}
                className="-me-1.5 flex h-9 w-9 items-center justify-center text-lg leading-none text-stone-500 transition hover:bg-stone-50 hover:text-noir"
              >
                ✕
              </button>
            </div>

            <Filters {...filterProps} onClear={clearFilters} onClose={() => setFiltersOpen(false)} />
          </div>
        </div>,
          document.body,
        )}
    </div>
  )
}
