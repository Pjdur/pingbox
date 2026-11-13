import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(req: NextRequest) {
  try {
    const { name, email, message } = await req.json()

    if (!name || !message) {
      return NextResponse.json({ error: 'Name and message are required' }, { status: 400 })
    }

    // 1. Find or auto-create a default site for testing
    let { data: sites } = await supabase.from('sites').select('id').limit(1)
    
    let siteId: string;
    if (!sites || sites.length === 0) {
      const { data: newSite, error: siteError } = await supabase
        .from('sites')
        .insert({ site_name: 'Default Test Site' })
        .select('id')
        .single()

      if (siteError || !newSite) {
        return NextResponse.json({ error: siteError?.message || 'Failed to create site context.' }, { status: 500 })
      }
      siteId = newSite.id
    } else {
      siteId = sites[0].id
    }

    const threadId = crypto.randomUUID()

    // 2. Create the thread
    const { error: threadError } = await supabase.from('threads').insert({
      id: threadId,
      site_id: siteId,
      visitor_email: email || null,
      subject: `Message from ${name}`,
    })

    if (threadError) {
      return NextResponse.json({ error: threadError.message }, { status: 400 })
    }

    // 3. Insert initial message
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