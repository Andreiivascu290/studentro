import { NotificationBell } from 'studentro'

export function BellInNavbar() {
  return (
    <div style={{ padding: '8px 12px', background: '#eff6ff', borderRadius: 12, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <span style={{ fontSize: 13, fontWeight: 700, color: '#1e3a5f', letterSpacing: '-0.01em' }}>
        Student<span style={{ color: '#3b82f6' }}>RO</span>
      </span>
      <NotificationBell userId="demo-user-id" />
    </div>
  )
}
