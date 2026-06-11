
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
    <Link href={`/listing/${id}`} className="block bg-white/80 backdrop-blur-sm rounded-2xl border border-slate-100 p-5 pr-12 hover:border-blue-200 hover:shadow-md hover:shadow-blue-50 transition-all h-full">
      {/* Badge — inima e pozitionata absolut deasupra, in top-right */}
      <span className={`inline-block text-xs font-medium px-2.5 py-0.5 rounded-full mb-2 ${TYPE_COLORS[type]}`}>
        {TYPE_LABELS[type]}
      </span>

      <h3 className="font-semibold text-slate-800 mb-1 line-clamp-1">{title}</h3>

      {description && (
        <p className="text-sm text-slate-500 line-clamp-2 mb-3">{description}</p>
      )}

      <div className="flex items-center justify-between text-xs text-slate-400 mt-auto pt-2">
        <span>{author.full_name}{faculty ? ` · ${faculty.name.replace('Facultatea de ', '').replace('Facultatea ', '')}` : ''}</span>
<span className="font-semibold text-slate-600 whitespace-nowrap">
          {price === null || price === 0 ? 'Gratuit' : `${price} RON`}
        </span>
      </div>
    </Link>
  )
}
