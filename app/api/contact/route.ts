import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(req: NextRequest) {
  try {
    const { name, email, message, siteId } = await req.json()

    if (!name || !message || !siteId) {
      return NextResponse.json({ error: 'Name, message, and siteId are required' }, { status: 400 })
    }

    const threadId = crypto.randomUUID()

    // 1. Create the thread linked to the specific site_id
    const { error: threadError } = await supabase.from('threads').insert({
      id: threadId,
      site_id: siteId,
      visitor_email: email || null,
      subject: `Message from ${name}`,
    })

    if (threadError) {
      return NextResponse.json({ error: threadError.message }, { status: 400 })
    }

    // 2. Insert initial visitor message
    const { error: msgError } = await supabase.from('messages').insert({
      thread_id: threadId,
      sender_type: 'visitor',
      body: message,
    })

    if (msgError) {
      return NextResponse.json({ error: msgError.message }, { status: 400 })
    }

    return NextResponse.json({ id: threadId })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 })
  }
}