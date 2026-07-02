import { ListingCard } from 'studentro'

const ts = new Date(Date.now() - 3600000).toISOString()

export function Meditatii() {
  return (
    <div style={{ maxWidth: 340, padding: 16 }}>
      <ListingCard
        id="p1"
        title="Matematică — Analiză, Algebră Liniară, Geometrie"
        type="tutoring"
        description="Pregătire examene și recuperare materie. 10 ani experiență predare universitară."
        price={60}
        author={{ full_name: 'Andrei Ionescu' }}
        faculty={{ name: 'Facultatea de Matematică și Informatică' }}
        created_at={ts}
      />
    </div>
  )
}

export function MaterialGratuit() {
  return (
    <div style={{ maxWidth: 340, padding: 16 }}>
      <ListingCard
        id="p2"
        title="Rezolvări complete — Rețele de Calculatoare, Sesiunea Iunie 2025"
        type="material"
        description="PDF cu toate subiectele și rezolvările detaliate. Util pentru an 3 IF."
        price={0}
        author={{ full_name: 'Maria Popescu' }}
        faculty={{ name: 'Facultatea de Inginerie Electrică' }}
        created_at={ts}
      />
    </div>
  )
}

export function GrupStudiu() {
  return (
    <div style={{ maxWidth: 340, padding: 16 }}>
      <ListingCard
        id="p3"
        title="Grup pregătire — Proiectarea Algoritmilor"
        type="study_group"
        description="Întâlniri săptămânale marți 18:00. 4 locuri disponibile."
        price={null}
        author={{ full_name: 'Radu Dănilă' }}
        faculty={{ name: 'Facultatea de Matematică și Informatică' }}
        created_at={ts}
      />
    </div>
  )
}

export function Proiect() {
  return (
    <div style={{ maxWidth: 340, padding: 16 }}>
      <ListingCard
        id="p4"
        title="Caut colegi pentru proiect POO — tema Magazin Online"
        type="project"
        description="Implementare în Java, deadline semestru 2. Caut 2-3 colegi motivați."
        price={null}
        author={{ full_name: 'Sorin Munteanu' }}
        faculty={null}
        created_at={ts}
      />
    </div>
  )
}
