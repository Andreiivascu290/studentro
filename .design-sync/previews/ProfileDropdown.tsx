import { ProfileDropdown } from 'studentro'

export function CuInitiale() {
  return (
    <div style={{ padding: '16px 16px 200px', background: '#eff6ff', borderRadius: 12, display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-start', minWidth: 280 }}>
      <ProfileDropdown firstName="Andrei" fullName="Andrei Ivascu" avatarUrl={null} />
    </div>
  )
}
