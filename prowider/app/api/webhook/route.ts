import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { resetAllProviderQuotas } from '@/lib/allocation'
import { broadcast } from '@/lib/events'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { type, idempotencyKey } = body

    // Validate webhook type
    if (type !== 'payment.subscription.renewed') {
      return NextResponse.json(
        { error: 'Unknown webhook type. Expected: payment.subscription.renewed' },
        { status: 400 }
      )
    }

    // Idempotency key is required
    if (!idempotencyKey || typeof idempotencyKey !== 'string') {
      return NextResponse.json(
        { error: 'Missing idempotencyKey in request body' },
        { status: 400 }
      )
    }

    // Check if this event has already been processed
    const existing = await prisma.webhookEvent.findUnique({
      where: { id: idempotencyKey },
    })

    if (existing) {
      // Already processed — return success but do nothing
      return NextResponse.json({
        success: true,
        message: 'Webhook already processed (idempotent)',
        idempotencyKey,
        alreadyProcessed: true,
        processedAt: existing.processedAt,
      })
    }

    // Process the webhook in a transaction (record event + reset quotas atomically)
    await prisma.$transaction(async (tx) => {
      // Record the event first to prevent concurrent duplicate processing
      await tx.webhookEvent.create({
        data: {
          id: idempotencyKey,
          type,
        },
      })

      // Reset all provider quotas
      await tx.provider.updateMany({
        data: {
          monthlyQuota: 10,
          leadsReceived: 0,
        },
      })

      // Reset round-robin indices
      await tx.allocationState.updateMany({
        data: { nextIndex: 0 },
      })

      // Record the reset event
      await tx.quotaReset.create({
        data: { resetBy: `webhook:${idempotencyKey}` },
      })
    })

    // Broadcast to all dashboards
    broadcast()

    return NextResponse.json({
      success: true,
      message: 'Provider quotas reset successfully',
      idempotencyKey,
      alreadyProcessed: false,
    })
  } catch (err) {
    console.error('[POST /api/webhook] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
