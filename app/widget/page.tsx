'use client'
import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

function WidgetContent() {
  const searchParams = useSearchParams()
  const siteId = searchParams.get('site_id')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Customization state
  const [accentColor, setAccentColor] = useState('#2563eb')
  const [welcomeMessage, setWelcomeMessage] = useState(
    "Send a message and we'll reply directly to your tracking link."
  )

  useEffect(() => {
    if (!siteId) return
    async function loadSiteConfig() {
      const { data } = await supabase
        .from('sites')
        .select('accent_color, welcome_message')
        .eq('id', siteId)
        .single()

      if (data) {
        if (data.accent_color) setAccentColor(data.accent_color)
        if (data.welcome_message) setWelcomeMessage(data.welcome_message)
      }
    }
    loadSiteConfig()
  }, [siteId])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!siteId) {
      setError('Missing site ID in embed URL.')
      return
    }

    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message, siteId }),
      })
      const data = await res.json()
      if (data.id) {
        setResult(data.id)
      } else {
        setError(data.error || 'Something went wrong')
      }
    } catch {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }

  if (!siteId) {
    return (
      <div className="max-w-md mx-auto mt-12 p-6 bg-white rounded-xl shadow-lg border border-gray-100 font-sans text-center">
        <h3 className="text-lg font-bold text-red-600 mb-1">Widget Configuration Error</h3>
        <p className="text-xs text-gray-500">No `site_id` was provided in the iframe URL.</p>
      </div>
    )
  }

  if (result) {
    return (
      <div className="max-w-md mx-auto mt-12 p-6 bg-white rounded-xl shadow-lg border border-gray-100 font-sans">
        <div className="text-center">
          <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-3 text-xl font-bold">✓</div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">Message Sent!</h3>
          <p className="text-sm text-gray-500 mb-4">Save your unique tracking link below to check back for a reply:</p>
          <a
            href={`/contact/${result}`}
            style={{ color: accentColor }}
            className="block p-3 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg font-mono text-xs break-all transition"
          >
            /contact/{result}
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto mt-12 p-6 bg-white rounded-xl shadow-lg border border-gray-100 font-sans">
      <h2 className="text-lg font-bold text-gray-900 mb-1">Get in touch</h2>
      <p className="text-xs text-gray-500 mb-4">{welcomeMessage}</p>
      
      <form onSubmit={submit} className="space-y-3">
        <input
          placeholder="Your Name"
          value={name}
          onChange={e => setName(e.target.value)}
          required
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-300"
        />
        <input
          placeholder="Email (optional for notifications)"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-300"
        />
        <textarea
          placeholder="How can we help you?"
          value={message}
          onChange={e => setMessage(e.target.value)}
          rows={4}
          required
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-300 resize-none"
        />
        {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          style={{ backgroundColor: accentColor }}
          className="w-full py-2.5 hover:opacity-90 text-white font-medium rounded-lg text-sm transition shadow-sm disabled:opacity-50"
        >
          {loading ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </div>
  )
}

export default function WidgetPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-500">Loading widget...</div>}>
      <WidgetContent />
    </Suspense>
  )
}