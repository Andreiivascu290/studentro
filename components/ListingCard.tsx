'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'

type ListingType = 'material' | 'tutoring' | 'study_group' | 'project'

type Category = { label: string; bg: string; fg: string; dot: string }

const CATEGORIES: Record<ListingType, Category> = {
  tutoring:    { label: 'Meditații',    bg: 'oklch(95% 0.025 155)', fg: 'oklch(40% 0.13 155)', dot: 'oklch(58% 0.15 155)' },
  material:    { label: 'Material',     bg: 'oklch(95% 0.025 220)', fg: 'oklch(42% 0.13 220)', dot: 'oklch(58% 0.15 220)' },
  study_group: { label: 'Grup de studiu', bg: 'oklch(95% 0.025 260)', fg: 'oklch(42% 0.13 260)', dot: 'oklch(58% 0.15 260)' },
  project:     { label: 'Proiect',      bg: 'oklch(95% 0.025 60)',  fg: 'oklch(45% 0.13 60)',  dot: 'oklch(60% 0.15 60)'  },
}

type Props = {
  id: string
  title: string
  type: ListingType
  description: string | null
  price: number | null
  author: { full_name: string }
  author_id?: string
  faculty: { name: string } | null
  created_at: string
}

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0] ?? '').join('').slice(0, 2).toUpperCase()
}

function shortFaculty(name: string): string {
  return name.replace('Facultatea de ', '').replace('Facultatea ', '')
}

export default function ListingCard({ id, title, type, description, price, author, author_id, faculty }: Props) {
  const router = useRouter()
  const cat = CATEGORIES[type]
  const initials = getInitials(author.full_name)
  const priceLabel = price === null || price === 0 ? 'Gratuit' : `${price} RON`

  return (
    <Link
      href={`/listing/${id}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        background: 'var(--card-bg)',
        borderRadius: 20,
        padding: 20,
        boxShadow: 'var(--card-shadow)',
        textDecoration: 'none',
        height: '100%',
        transition: 'box-shadow 0.15s, transform 0.15s',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLElement).style.boxShadow = 'var(--card-shadow-hover)'
        ;(e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLElement).style.boxShadow = 'var(--card-shadow)'
        ;(e.currentTarget as HTMLElement).style.transform = 'translateY(0)'
      }}
    >
      {/* Badge row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px 4px 8px',
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 600,
            background: cat.bg,
            color: cat.fg,
          }}
        >
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: cat.dot, flexShrink: 0 }} />
          {cat.label}
        </span>
      </div>

      {/* Title + description */}
      <div style={{ flex: 1 }}>
        <h3
          style={{
            fontFamily: 'var(--font-sora), system-ui',
            fontSize: 17,
            fontWeight: 700,
            color: 'var(--card-title)',
            margin: '0 0 4px',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {title}
        </h3>
        {description && (
          <p
            style={{
              color: 'var(--card-desc)',
              fontSize: 13,
              margin: 0,
              lineHeight: 1.4,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {description}
          </p>
        )}
      </div>

      {/* Footer */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 12,
          borderTop: '1px solid var(--card-divider)',
        }}
      >
        <div
          style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, cursor: author_id ? 'pointer' : 'default' }}
          onClick={author_id ? (e) => { e.preventDefault(); e.stopPropagation(); router.push(`/profile/${author_id}`) } : undefined}
        >
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: 'oklch(55% 0.16 255)',
              color: '#fff',
              fontSize: 11,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {initials}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: author_id ? 'var(--card-author-link)' : 'var(--card-author)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {author.full_name}
            </div>
            {faculty && (
              <div style={{ fontSize: 12, color: 'var(--card-faculty)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {shortFaculty(faculty.name)}
              </div>
            )}
          </div>
        </div>
        <span
          style={{
            padding: '5px 12px',
            borderRadius: 999,
            background: priceLabel === 'Gratuit' ? 'var(--card-price-free-bg)' : 'var(--card-price-paid-bg)',
            color: priceLabel === 'Gratuit' ? 'var(--card-price-free-fg)' : 'var(--card-price-paid-fg)',
            fontSize: 12,
            fontWeight: 700,
            flexShrink: 0,
            marginLeft: 8,
          }}
        >
          {priceLabel}
        </span>
      </div>
    </Link>
  )
}
