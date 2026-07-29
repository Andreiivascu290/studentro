import type { Metadata } from 'next'
import Link from 'next/link'
import Navbar from '@/components/Navbar'

export const metadata: Metadata = {
  title: 'Politică de confidențialitate',
  description: 'Politica de confidențialitate și prelucrarea datelor personale pe platforma StudentRO.',
}

export default function PrivacyPage() {
  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm p-8">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">Politică de confidențialitate</h1>
          <p className="text-sm text-slate-400 dark:text-slate-500 mb-8">Ultima actualizare: iulie 2026</p>

          <div className="prose prose-slate dark:prose-invert max-w-none space-y-6 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">1. Cine suntem</h2>
              <p>StudentRO este o platformă destinată studenților din România. Operatorul de date este StudentRO, contactabil la <a href="mailto:andreiivascu2002@gmail.com" className="text-blue-500 hover:text-blue-400">andreiivascu2002@gmail.com</a>.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">2. Ce date colectăm</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Date de cont:</strong> adresă de email, parolă (stocată criptat)</li>
                <li><strong>Date de profil:</strong> nume complet, universitate, facultate, specializare, fotografie de profil (opțional)</li>
                <li><strong>Conținut publicat:</strong> anunțuri, descrieri, prețuri, disponibilitate</li>
                <li><strong>Mesaje:</strong> conversațiile private dintre utilizatori</li>
                <li><strong>Date de utilizare:</strong> date de autentificare, activitate pe platformă</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">3. De ce colectăm aceste date</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li>Crearea și gestionarea contului tău</li>
                <li>Afișarea anunțurilor și facilitarea conexiunilor între studenți</li>
                <li>Funcționarea sistemului de mesagerie</li>
                <li>Îmbunătățirea platformei și prevenirea abuzurilor</li>
              </ul>
              <p className="mt-2">Temeiul legal este <strong>executarea unui contract</strong> (furnizarea serviciului) și <strong>consimțământul</strong> tău la înregistrare.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">4. Cu cine împărtășim datele</h2>
              <p>Nu vindem datele tale. Folosim următorii furnizori de servicii:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Supabase</strong> (supabase.com) — bază de date și autentificare, servere în UE</li>
                <li><strong>Netlify</strong> (netlify.com) — găzduire aplicație</li>
              </ul>
              <p className="mt-2">Ambii furnizori sunt conformi GDPR.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">5. Cât timp păstrăm datele</h2>
              <p>Datele sunt păstrate pe durata existenței contului tău. La ștergerea contului, datele personale sunt eliminate în termen de 30 de zile, cu excepția datelor pe care legea ne obligă să le reținem.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">6. Drepturile tale (GDPR)</h2>
              <p>În conformitate cu Regulamentul General privind Protecția Datelor (GDPR), ai dreptul la:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Acces</strong> — să știi ce date deținem despre tine</li>
                <li><strong>Rectificare</strong> — să corectezi datele inexacte</li>
                <li><strong>Ștergere</strong> — să soliciti eliminarea datelor tale</li>
                <li><strong>Portabilitate</strong> — să primești datele în format electronic</li>
                <li><strong>Opoziție</strong> — să te opui prelucrării în anumite circumstanțe</li>
              </ul>
              <p className="mt-2">Pentru exercitarea acestor drepturi, contactează-ne la <a href="mailto:andreiivascu2002@gmail.com" className="text-blue-500 hover:text-blue-400">andreiivascu2002@gmail.com</a>. Îți vom răspunde în termen de 30 de zile.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">7. Cookie-uri</h2>
              <p>Folosim cookie-uri strict necesare pentru autentificare și funcționarea platformei. Nu folosim cookie-uri de tracking sau publicitate.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">8. Securitate</h2>
              <p>Datele sunt transmise criptat (HTTPS). Parolele sunt stocate folosind algoritmi de hashing securizați. Accesul la date este restricționat prin politici de securitate la nivel de rând (Row Level Security).</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">9. Modificări ale politicii</h2>
              <p>Orice modificare semnificativă va fi comunicată prin email sau prin notificare în platformă cu cel puțin 7 zile înainte de intrarea în vigoare.</p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-2">10. Contact și reclamații</h2>
              <p>Pentru orice întrebare sau reclamație legată de datele tale, contactează-ne la <a href="mailto:andreiivascu2002@gmail.com" className="text-blue-500 hover:text-blue-400">andreiivascu2002@gmail.com</a>. Ai de asemenea dreptul să depui o plângere la <strong>ANSPDCP</strong> (Autoritatea Națională de Supraveghere a Prelucrării Datelor cu Caracter Personal) — <a href="https://www.dataprotection.ro" className="text-blue-500 hover:text-blue-400" target="_blank" rel="noopener noreferrer">dataprotection.ro</a>.</p>
            </section>

          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
            <Link href="/terms" className="text-sm text-blue-500 hover:text-blue-400">
              Termeni și condiții →
            </Link>
          </div>
        </div>
      </main>
    </>
  )
}
