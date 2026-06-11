
import Link from 'next/link'

type ListingType = 'material' | 'tutoring' | 'study_group' | 'project'

const TYPE_LABELS: Record<ListingType, string> = {
  material: 'Material',
  tutoring: 'Meditații',
  study_group: 'Grup de studiu',
  project: 'Proiect',
}

const TYPE_COLORS: Record<ListingType, string> = {
  material: 'bg-blue-100 text-blue-700',
  tutoring: 'bg-green-100 text-green-700',
  study_group: 'bg-purple-100 text-purple-700',
  project: 'bg-orange-100 text-orange-700',
}

type Props = {
  id: string
  title: string
  type: ListingType
  description: string | null
  price: number | null
  author: { full_name: string }
  faculty: { name: string } | null
  created_at: string
}

function timeAgo(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime()
  const diffMin = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)
  if (diffMin < 1) return 'Acum'
  if (diffMin < 60) return `Acum ${diffMin} ${diffMin === 1 ? 'minut' : 'minute'}`
  if (diffHours < 24) return `Acum ${diffHours} ${diffHours === 1 ? 'oră' : 'ore'}`
  return `Acum ${diffDays} ${diffDays === 1 ? 'zi' : 'zile'}`
}

export default function ListingCard({ id, title, type, description, price, author, faculty, created_at }: Props) {

  return (
    <Link href={`/listing/${id}`} className="block bg-white rounded-xl border border-gray-200 p-5 hover:border-blue-300 hover:shadow-sm transition-all">
      <div className="flex items-start justify-between gap-3 mb-2">
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TYPE_COLORS[type]}`}>
          {TYPE_LABELS[type]}
        </span>
        <span className="text-sm font-semibold text-gray-900 whitespace-nowrap">
          {price === null || price === 0 ? 'Gratuit' : `${price} RON`}
        </span>
      </div>

      <h3 className="font-semibold text-gray-900 mb-1 line-clamp-1">{title}</h3>

      {description && (
        <p className="text-sm text-gray-500 line-clamp-2 mb-3">{description}</p>
      )}

      <div className="flex items-center justify-between text-xs text-gray-400">
        <span>{author.full_name}{faculty ? ` · ${faculty.name.replace('Facultatea de ', '').replace('Facultatea ', '')}` : ''}</span>
        <span>{timeAgo(created_at)}</span>
      </div>
    </Link>
  )
}
