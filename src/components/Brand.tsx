import { Link } from '@tanstack/react-router'
import { Mark } from '@/components/Mark'

/** The mark and the name, leading home. */
export function Brand() {
  return (
    <Link
      to="/"
      translate="no"
      className="inline-flex items-center gap-2.5 rounded-full pr-2 font-semibold tracking-tight focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none"
    >
      <Mark size={30} />
      Cheli Vault
    </Link>
  )
}
