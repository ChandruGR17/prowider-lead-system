import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const providers = await prisma.provider.findMany({
      include: {
        assignments: {
          include: {
            lead: {
              include: { service: true },
            },
          },
          orderBy: { assignedAt: 'desc' },
        },
      },
      orderBy: { id: 'asc' },
    })

    const result = providers.map((p) => ({
      id: p.id,
      name: p.name,
      email: p.email,
      monthlyQuota: p.monthlyQuota,
      leadsReceived: p.leadsReceived,
      remainingQuota: Math.max(0, p.monthlyQuota - p.leadsReceived),
      leads: p.assignments.map((a) => ({
        id: a.lead.id,
        name: a.lead.name,
        phone: a.lead.phone,
        city: a.lead.city,
        service: a.lead.service.name,
        description: a.lead.description,
        assignedAt: a.assignedAt,
        createdAt: a.lead.createdAt,
      })),
    }))

    return NextResponse.json(result)
  } catch (err) {
    console.error('[GET /api/providers] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
