import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { assignProvidersToLead } from '@/lib/allocation'
import { broadcast } from '@/lib/events'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { action } = body

    if (action === 'generate-leads') {
      const count = parseInt(body.count ?? '10', 10)
      if (count < 1 || count > 50) {
        return NextResponse.json({ error: 'Count must be 1–50' }, { status: 400 })
      }

      const services = await prisma.service.findMany()
      if (services.length === 0) {
        return NextResponse.json({ error: 'No services seeded' }, { status: 500 })
      }

      // Generate leads concurrently to test concurrency handling
      const timestamp = Date.now()
      const leadPromises = Array.from({ length: count }, async (_, i) => {
        const service = services[i % services.length]
        const phone = `TEST${timestamp}${i.toString().padStart(4, '0')}`

        try {
          const lead = await prisma.lead.create({
            data: {
              name: `Test Customer ${i + 1}`,
              phone,
              city: ['Mumbai', 'Delhi', 'Bangalore', 'Chennai'][i % 4],
              description: `Auto-generated test lead #${i + 1}`,
              serviceId: service.id,
            },
          })

          const assigned = await assignProvidersToLead(lead.id, service.id)
          return { success: true, leadId: lead.id, assignedProviders: assigned }
        } catch (err: unknown) {
          return { success: false, error: (err as Error).message }
        }
      })

      const results = await Promise.all(leadPromises)
      broadcast()

      const succeeded = results.filter((r) => r.success)
      const failed = results.filter((r) => !r.success)

      return NextResponse.json({
        success: true,
        message: `Generated ${count} leads concurrently`,
        succeeded: succeeded.length,
        failed: failed.length,
        results,
      })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (err) {
    console.error('[POST /api/test-tools] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
