import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { storeApi } from '../../api'
import { Empty, ErrorState, Pagination } from '../../components/common'
import { CATEGORY_LABEL } from '../../utils/format'
import { ProductCard } from './StoreLayout'
import { CATEGORIES } from '../../utils/format'

const SORTS = [
  { key: 'popular', label: '인기순' },
  { key: 'latest', label: '최신순' },
  { key: 'price_asc', label: '낮은 가격순' },
  { key: 'price_desc', label: '높은 가격순' },
]
const BADGE_LABEL = { BEST: '베스트', NEW: '신규', SALE: '할인', PREMIUM: '프리미엄' }

export default function ProductList() {
  const [params, setParams] = useSearchParams()
  const category = params.get('category') || ''
  const q = params.get('q') || ''
  const sort = params.get('sort') || 'popular'
  const badge = params.get('badge') || ''
  const page = Number(params.get('page') || 0)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    setError('')
    setData(null)
    storeApi
      .products({ category: category || undefined, q: q || undefined, sort, badge: badge || undefined, page, size: 12 })
      .then(setData)
      .catch((e) => setError(e.message))
  }, [category, q, sort, badge, page])
  useEffect(load, [load])

  const update = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)))
    if (!('page' in patch)) next.delete('page')
    setParams(next)
  }

  const title = q ? `'${q}' 검색 결과` : badge ? BADGE_LABEL[badge] || badge : category ? CATEGORY_LABEL[category] : '전체 상품'

  return (
    <div className="container product-list">
      <div className="list-head">
        <h1>{title}</h1>
        {data && <span className="list-count">총 {data.totalElements}개</span>}
      </div>
      <div className="list-filters">
        <div className="cat-tabs" role="tablist" aria-label="카테고리">
          <button type="button" role="tab" aria-selected={!category} onClick={() => update({ category: '' })}>전체</button>
          {CATEGORIES.map((c) => (
            <button key={c.key} type="button" role="tab" aria-selected={category === c.key} onClick={() => update({ category: c.key })}>
              {c.label}
            </button>
          ))}
        </div>
        <div className="sort-tabs" role="radiogroup" aria-label="정렬">
          {SORTS.map((s) => (
            <button key={s.key} type="button" role="radio" aria-checked={sort === s.key} onClick={() => update({ sort: s.key })}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      {(q || badge) && (
        <p className="list-active">
          {q && <button type="button" className="filter-pill" onClick={() => update({ q: '' })}>검색어: {q} ✕</button>}
          {badge && <button type="button" className="filter-pill" onClick={() => update({ badge: '' })}>{BADGE_LABEL[badge] || badge} ✕</button>}
        </p>
      )}
      {error && <ErrorState message={error} onRetry={load} />}
      {!data && !error && (
        <ul className="product-grid">
          {Array.from({ length: 8 }, (_, i) => (
            <li key={i} className="skeleton" style={{ aspectRatio: '3/4' }} />
          ))}
        </ul>
      )}
      {data && data.items.length === 0 && (
        <Empty title={q === '3D' ? '아직 3D 리소스는 준비 중이에요' : '조건에 맞는 상품이 없어요'} icon="search">
          <p>다른 검색어나 카테고리를 골라 보거나, 원하는 리소스를 직접 만들어 보세요.</p>
          <Link to="/create" className="btn btn-primary btn-sm">✦ 직접 만들기</Link>
        </Empty>
      )}
      {data && data.items.length > 0 && (
        <>
          <ul className="product-grid">
            {data.items.map((p) => (
              <li key={p.id}>
                <ProductCard p={p} />
              </li>
            ))}
          </ul>
          <div className="list-pagination">
            <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => update({ page: p })} />
          </div>
        </>
      )}
    </div>
  )
}
