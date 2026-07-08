# StudentRO Design Conventions

## Color palette
- Primary blue: `#3b82f6` / `blue-500`
- Dark navy (brand text): `#1e3a5f`
- Background light: `#eff6ff` / `blue-50`
- Success green: `#22c55e` / `green-500`
- Error red: `#ef4444` / `red-500`

## Listing types & badge colors
| Type | Label | Badge class |
|---|---|---|
| `tutoring` | Meditații | `bg-green-100 text-green-700` |
| `material` | Material | `bg-blue-100 text-blue-700` |
| `study_group` | Grup de studiu | `bg-purple-100 text-purple-700` |
| `project` | Proiect | `bg-orange-100 text-orange-700` |

## ListingCard
- Always pass `id`, `title`, `type`, `description`, `author.full_name`
- `price` accepts number (shown as "60 RON") or `null`/`0` (shown as "Gratuit")
- `faculty` can be `null` — card degrades cleanly
- `isFavorited` controls heart fill state; wire `onFavoriteToggle` to HeartButton

## FeedSection
- `listings` is an array of listing objects (same shape as ListingCard props)
- `badgeClass` sets the section's type badge color (use the table above)
- `favoriteIds` is a `string[]` of listing IDs the current user has favorited

## CalendarClient
- `sessions` array: each needs `id`, `scheduled_at` (ISO string), `status`, `listing.title`, `listing.type`, `tutor.full_name`, `student.full_name`
- `userId` is the current user's Supabase ID — determines tutor vs student view
- Dots are colored per listing type; multiple sessions on same day stack as dots

## NotificationBell
- Pass `userId` (Supabase auth UID) — component handles its own fetch + realtime
- Badge shows unread count capped at "9+"
- Appears in navbar between Favorites link and "+ Anunț nou" button

## ProfileDropdown
- `firstName` drives the initials fallback avatar
- `fullName` shown in trigger and dropdown header
- `avatarUrl` can be `null` — falls back to colored initials circle

## Typography
- Font: system sans-serif (Inter via Tailwind default)
- Brand wordmark: `Student` + `RO` in `text-blue-500`

## Spacing & radius
- Cards: `rounded-xl shadow-sm border border-gray-100`
- Badges: `rounded-full px-2 py-0.5 text-xs font-medium`
- Navbar height: `h-14`
