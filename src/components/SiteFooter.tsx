import { Link } from '@tanstack/react-router'
import { Blueprint } from '@/components/Blueprint'
import { Mark } from '@/components/Mark'
import { groupComponents } from '@registry/groups'
import { components } from '@registry/index'

const REPO = 'https://github.com/SergiCD/cheli-vault'
const PROJECT = [
  { label: 'Código en GitHub', href: REPO },
  { label: 'Guía de estilo', href: `${REPO}/blob/main/STYLE.md` },
  { label: 'Avisar de un fallo', href: `${REPO}/issues/new` },
]

const groups = groupComponents(components)
const link =
  'rounded-sm underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none'

/**
 * The foot of every page, drawn on the same blueprint as the hero: what this
 * is, its sections, the project's links, the way back up and the name set
 * large across the bottom, cut by the edge of the plate.
 */
export function SiteFooter() {
  return (
    <footer className="px-3 pt-10 pb-3 sm:px-5 sm:pt-16 sm:pb-5">
      <div className="relative isolate overflow-hidden rounded-tile bg-tile">
        <Blueprint />
        <div className="p-6 sm:p-10">
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[1fr_auto_auto] lg:gap-20">
            <div className="col-span-2 lg:col-span-1">
              <p className="max-w-[26rem] text-xl font-medium tracking-tight text-pretty">
                Una librería de componentes de React con física propia, para interfaces que se disfrutan al tocarlas.
              </p>
              <div className="mt-6">
                <BackToTop />
              </div>
            </div>

            <nav aria-labelledby="footer-sections">
              <h2 id="footer-sections" className="text-muted">
                Componentes
              </h2>
              <ul className="mt-3 flex flex-col gap-2.5">
                {groups.map((group) => (
                  <li key={group.id}>
                    <Link to="/" hash={`group-${group.id}`} className={link}>
                      {group.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-labelledby="footer-project">
              <h2 id="footer-project" className="text-muted">
                Proyecto
              </h2>
              <ul className="mt-3 flex flex-col gap-2.5">
                {PROJECT.map(({ label, href }) => (
                  <li key={href}>
                    <a href={href} target="_blank" rel="noreferrer" className={link}>
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <p className="mt-12 text-sm text-muted sm:mt-16">
            © 2026{' '}
            <a href="https://github.com/SergiCD" target="_blank" rel="noreferrer" className={`text-ink ${link}`}>
              SergiCD
            </a>
          </p>
        </div>

        {/* The name, as wide as the plate, its feet cut off by the edge. */}
        <p
          translate="no"
          aria-hidden="true"
          className="-mb-[0.2em] text-center text-[17.5vw] leading-[0.8] font-semibold tracking-[-0.06em] whitespace-nowrap select-none sm:text-[18vw]"
        >
          Cheli Vault
        </p>
      </div>
    </footer>
  )
}

/** The mark looks up to where it takes you: the top of the page. */
function BackToTop() {
  const climb = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
  }

  return (
    <button
      type="button"
      onClick={climb}
      className="inline-flex shrink-0 items-center gap-3 rounded-full bg-canvas py-2 pr-2 pl-5 font-medium shadow-sm focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none"
    >
      Volver arriba
      <span className="grid size-8 place-items-center rounded-full bg-ink text-canvas">
        <Mark size={20} gaze="up" />
      </span>
    </button>
  )
}
