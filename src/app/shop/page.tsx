import Link from 'next/link'

// Edit these to match your real product.
const PRODUCT = {
  name: 'Smart Bin Sensor',
  tagline: 'Turn any bin into a smart bin.',
  price: 'from $29',
  priceNote: 'per sensor, no bin needed',
  features: [
    { icon: '📏', title: 'Fill-level detection', text: 'Know how full the bin is, 24/7, without opening it.' },
    { icon: '🗑️', title: 'Deposit detection', text: 'Detects when waste is dropped in, so scanning the QR code is rewarded fairly.' },
    { icon: '🔋', title: 'Battery powered', text: 'Install in minutes. No wiring to the mains.' },
    { icon: '📡', title: 'Connected', text: 'Sends readings to your dashboard and the collectors’ live map.' },
    { icon: '🔧', title: 'Fits existing bins', text: 'Clip it under the lid of the bins you already own.' },
    { icon: '🔌', title: 'Open API', text: 'Simple HTTPS endpoint, easy to plug into your own systems.' },
  ],
}

const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? ''

export const metadata = {
  title: 'Smart Bin Sensor',
  description: 'Fill-level and deposit sensor that turns any bin into a smart bin.',
}

export default function ShopPage() {
  const mailto = CONTACT_EMAIL
    ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Smart Bin Sensor order')}&body=${encodeURIComponent(
        'Hello,\n\nI would like to order Smart Bin Sensors.\n\nQuantity:\nOrganisation / city:\nPhone:\n'
      )}`
    : ''

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-indigo-900">
      <header className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200/20 dark:border-gray-700/20">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            Smart Bin
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium text-gray-600 dark:text-gray-300">
            <Link href="/#pricing" className="hover:text-indigo-600">Pricing</Link>
            <Link href="/dashboard" className="rounded-lg bg-indigo-600 text-white px-4 py-2 hover:bg-indigo-700">Dashboard</Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-6 py-16 max-w-5xl">
        <section className="grid md:grid-cols-2 gap-10 items-center mb-20">
          <div>
            <span className="inline-block rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 px-4 py-1.5 text-sm font-medium mb-4">
              Sensor only
            </span>
            <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-4">{PRODUCT.name}</h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">
              {PRODUCT.tagline} Collectors see which bins are full on a live map, and citizens earn rewards for
              recycling.
            </p>
            <div className="flex items-baseline gap-2 mb-6">
              <span className="text-4xl font-bold text-gray-900 dark:text-white">{PRODUCT.price}</span>
              <span className="text-gray-500 dark:text-gray-400">{PRODUCT.priceNote}</span>
            </div>
            {mailto ? (
              <a href={mailto} className="inline-block rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-8 py-4 font-semibold text-lg shadow-xl hover:from-indigo-700 hover:to-purple-700">
                Order / request a quote
              </a>
            ) : (
              <button disabled className="rounded-xl bg-gray-300 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-8 py-4 font-semibold text-lg cursor-not-allowed">
                Orders open soon
              </button>
            )}
          </div>
          <div className="rounded-3xl bg-white dark:bg-gray-800 shadow-2xl p-10 text-center">
            <div className="text-8xl mb-4">📡</div>
            <div className="mx-auto w-40 h-3 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
              <div className="h-full w-2/3 bg-gradient-to-r from-green-500 to-amber-500" />
            </div>
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">Bin SB-001 · 67% full · 🔋 90%</p>
          </div>
        </section>

        <section className="mb-20">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white text-center mb-10">What you get</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {PRODUCT.features.map((f) => (
              <div key={f.title} className="rounded-2xl bg-white/80 dark:bg-gray-800/80 shadow-lg p-6">
                <div className="text-4xl mb-3">{f.icon}</div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">{f.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white p-10 text-center">
          <h2 className="text-3xl font-bold mb-3">How it fits together</h2>
          <p className="text-indigo-100 max-w-2xl mx-auto">
            The sensor reports the fill level → collectors get the fullest bins first on the map → citizens scan the
            bin&apos;s QR code after recycling and win plants, clothes and eco gear.
          </p>
        </section>
      </main>
    </div>
  )
}
