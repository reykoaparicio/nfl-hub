const SHORT: Record<string, string> = {
  'Prime Video': 'PRIME', 'NFL Network': 'NFLN', Netflix: 'NFLX', Peacock: 'PCOCK', 'N/A': 'N/A',
}
const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Compact pill (PRIME, FOX, CBS…); the full name is in the tooltip. */
export default function NetworkBadge({ name, full }: { name: string; full?: boolean }) {
  const title = name === 'N/A' ? 'Broadcast network unavailable' : name
  return <span className={`net net-${slug(name)}`} title={title}>{full ? name : (SHORT[name] ?? name.toUpperCase())}</span>
}
