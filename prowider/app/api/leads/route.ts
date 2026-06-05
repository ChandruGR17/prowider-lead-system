import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { assignProvidersToLead } from '@/lib/allocation'
import { broadcast } from '@/lib/events'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, phone, city, serviceId, description } = body

    // Input validation
    if (!name || !phone || !city || !serviceId) {
      return NextResponse.json(
        { error: 'Missing required fields: name, phone, city, serviceId' },
        { status: 400 }
      )
    }

    const parsedServiceId = parseInt(serviceId, 10)
    if (isNaN(parsedServiceId)) {
      return NextResponse.json({ error: 'Invalid serviceId' }, { status: 400 })
    }

    // Check service exists
    const service = await prisma.service.findUnique({ where: { id: parsedServiceId } })
    if (!service) {
      return NextResponse.json({ error: 'Service not found' }, { status: 404 })
    }

    // Create lead (DB-level unique constraint on phone+serviceId handles duplicates)
    let lead
    try {
      lead = await prisma.lead.create({
        data: {
          name: name.trim(),
          phone: phone.trim(),
          city: city.trim(),
          description: description?.trim() || null,
          serviceId: parsedServiceId,
        },
      })
    } catch (err: unknown) {
      // Prisma unique constraint violation code
      if (
        err &&
        typeof err === 'object' &&
        'code' in err &&
        (err as { code: string }).code === 'P2002'
      ) {
        return NextResponse.json(
          {
            error: 'Duplicate lead: this phone number has already submitted a request for this service.',
          },
          { status: 409 }
        )
      }
      throw err
    }

    // Assign providers to the new lead
    const assignedProviders = await assignProvidersToLead(lead.id, parsedServiceId)

    // Broadcast SSE update to all connected dashboards
    broadcast()

    // Return full lead with assignments
    const leadWithAssignments = await prisma.lead.findUnique({
      where: { id: lead.id },
      include: {
        service: true,
        assignments: {
          include: { provider: true },
        },
      },
    })

    return NextResponse.json(
      {
        success: true,
        lead: leadWithAssignments,
        assignedProviderIds: assignedProviders,
      },
      { status: 201 }
    )
  } catch (err) {
    console.error('[POST /api/leads] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET() {
  try {
    const leads = await prisma.lead.findMany({
      include: {
        service: true,
        assignments: {
          include: { provider: { select: { id: true, name: true } } },
          orderBy: { assignedAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(leads)
  } catch (err) {
    console.error('[GET /api/leads] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
