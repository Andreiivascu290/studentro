import type { Metadata } from 'next'
import Link from 'next/link'
import Navbar from '@/components/Navbar'

export const metadata: Metadata = {
  title: 'Termeni și condiții',
  description: 'Termenii și condițiile de utilizare a platformei StudentRO.',
}

export default function TermsPage() {
  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm p-8">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">Termeni și condiții</h1>
          <p className="text-sm text-slate-400 dark:text-slate-500 mb-8">Ultima actualizare: iulie 2026</p>

          <div className="prose prose-slate dark:prose-invert max-w-none space-y-6 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">1. Acceptarea termenilor</h2>
              <p>Prin accesarea și utilizarea platformei StudentRO (<strong>studentro.netlify.app</strong>), ești de acord cu prezentii termeni și condiții. Dacă nu ești de acord, te rugăm să nu utilizezi platforma.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">2. Descrierea serviciului</h2>
              <p>StudentRO este o platformă de conectare între studenți din România, prin care utilizatorii pot publica și descoperi anunțuri de meditații, materiale de studiu, grupuri de studiu și proiecte colaborative.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">3. Contul de utilizator</h2>
              <p>Pentru a utiliza platforma trebuie să creezi un cont cu date reale. Ești responsabil pentru securitatea parolei și pentru toate activitățile efectuate din contul tău. Ne rezervăm dreptul de a suspenda conturi care încalcă acești termeni.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">4. Conținut publicat</h2>
              <p>Ești responsabil pentru conținutul pe care îl publici. Este interzis să publici conținut fals, ofensator, ilegal sau care încalcă drepturile altor persoane. StudentRO poate elimina orice conținut care încalcă acești termeni, fără notificare prealabilă.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">5. Tranzacții între utilizatori</h2>
              <p>StudentRO facilitează conexiunea dintre utilizatori, dar nu este parte în nicio tranzacție financiară între aceștia. Orice acorduri, plăți sau litigii sunt exclusiv între utilizatorii implicați. Nu oferim garanții cu privire la calitatea serviciilor sau materialelor oferite de alți utilizatori.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">6. Limitarea răspunderii</h2>
              <p>StudentRO este furnizat „ca atare&quot;, fără garanții de orice fel. Nu suntem răspunzători pentru pierderi directe sau indirecte rezultate din utilizarea platformei, inclusiv din interacțiunile cu alți utilizatori.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">7. Proprietate intelectuală</h2>
              <p>Conținutul platformei (design, cod, logo) aparține StudentRO. Conținutul publicat de utilizatori rămâne proprietatea acestora, dar acordă StudentRO o licență neexclusivă de afișare în cadrul platformei.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">8. Modificarea termenilor</h2>
              <p>Ne rezervăm dreptul de a modifica acești termeni oricând. Continuarea utilizării platformei după publicarea modificărilor constituie acceptarea noilor termeni.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">9. Legea aplicabilă</h2>
              <p>Acești termeni sunt guvernați de legislația României. Orice litigiu va fi soluționat de instanțele competente din România.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">10. Contact</h2>
              <p>Pentru întrebări legate de acești termeni, ne poți contacta la: <a href="mailto:andreiivascu2002@gmail.com" className="text-blue-500 hover:text-blue-400">andreiivascu2002@gmail.com</a></p>
            </section>

          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
            <Link href="/privacy" className="text-sm text-blue-500 hover:text-blue-400">
              Politică de confidențialitate →
            </Link>
          </div>
        </div>
      </main>
    </>
  )
}
