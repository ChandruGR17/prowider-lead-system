import { prisma } from './prisma'

// Business rules: mandatory providers per service
// Key = serviceId (1-based), Value = provider IDs that are ALWAYS mandatory
const MANDATORY_ASSIGNMENTS: Record<number, number[]> = {
  1: [1],       // Service 1 → Provider 1 always
  2: [5],       // Service 2 → Provider 5 always
  3: [1, 4],    // Service 3 → Provider 1 AND Provider 4 always
}

// Fair pool of providers per service (non-mandatory candidates)
const FAIR_POOLS: Record<number, number[]> = {
  1: [2, 3, 4],
  2: [6, 7, 8],
  3: [2, 3, 5, 6, 7, 8],
}

const LEADS_PER_ASSIGNMENT = 3

/**
 * Assigns exactly 3 providers to a newly created lead.
 * Uses DB-level transactions + row-level locks to handle concurrency.
 * Mandatory providers are always included (if quota available).
 * Remaining slots are filled using persistent round-robin from the fair pool.
 */
export async function assignProvidersToLead(leadId: number, serviceId: number): Promise<number[]> {
  return await prisma.$transaction(async (tx) => {
    // Lock the allocation state row for this service to prevent race conditions
    const allocationState = await tx.$queryRaw<{ next_index: number }[]>`
      SELECT next_index FROM allocation_states WHERE service_id = ${serviceId} FOR UPDATE
    `
    
    if (!allocationState || allocationState.length === 0) {
      throw new Error(`No allocation state found for service ${serviceId}`)
    }

    let currentIndex = allocationState[0].next_index

    const mandatoryIds = MANDATORY_ASSIGNMENTS[serviceId] ?? []
    const poolIds = FAIR_POOLS[serviceId] ?? []
    const assignedProviderIds: number[] = []

    // Step 1: Try to assign mandatory providers (check quota)
    for (const pid of mandatoryIds) {
      if (assignedProviderIds.length >= LEADS_PER_ASSIGNMENT) break

      const provider = await tx.provider.findUnique({
        where: { id: pid },
        select: { id: true, leadsReceived: true, monthlyQuota: true },
      })

      if (provider && provider.leadsReceived < provider.monthlyQuota) {
        assignedProviderIds.push(pid)
      }
    }

    // Step 2: Fill remaining slots with fair round-robin from the pool
    const slotsNeeded = LEADS_PER_ASSIGNMENT - assignedProviderIds.length

    if (slotsNeeded > 0 && poolIds.length > 0) {
      // Fetch all pool providers with their quota status
      const poolProviders = await tx.provider.findMany({
        where: {
          id: { in: poolIds },
        },
        select: { id: true, leadsReceived: true, monthlyQuota: true },
        orderBy: { id: 'asc' }, // consistent ordering for round-robin
      })

      // Filter only providers that have quota remaining and aren't already assigned
      const eligiblePool = poolProviders.filter(
        (p) => p.leadsReceived < p.monthlyQuota && !assignedProviderIds.includes(p.id)
      )

      if (eligiblePool.length > 0) {
        let slotsAssigned = 0
        let attempts = 0

        while (slotsAssigned < slotsNeeded && attempts < eligiblePool.length) {
          const idx = currentIndex % eligiblePool.length
          const chosen = eligiblePool[idx]

          assignedProviderIds.push(chosen.id)
          slotsAssigned++
          currentIndex++
          attempts++
        }
      }
    }

    // Step 3: Create assignment records
    if (assignedProviderIds.length === 0) {
      throw new Error('No providers available to assign lead')
    }

    // Insert lead assignments
    await tx.leadAssignment.createMany({
      data: assignedProviderIds.map((pid) => ({
        leadId,
        providerId: pid,
      })),
      skipDuplicates: true,
    })

    // Increment leadsReceived for each assigned provider
    await tx.provider.updateMany({
      where: { id: { in: assignedProviderIds } },
      data: { leadsReceived: { increment: 1 } },
    })

    // Persist updated round-robin index
    await tx.$executeRaw`
      UPDATE allocation_states SET next_index = ${currentIndex}, updated_at = NOW()
      WHERE service_id = ${serviceId}
    `

    return assignedProviderIds
  })
}

/**
 * Reset all provider quotas back to 10.
 * Only called from webhook endpoint with idempotency check.
 */
export async function resetAllProviderQuotas(): Promise<void> {
  await prisma.provider.updateMany({
    data: {
      monthlyQuota: 10,
      leadsReceived: 0,
    },
  })
  // Also reset round-robin indices
  await prisma.allocationState.updateMany({
    data: { nextIndex: 0 },
  })
}

export { MANDATORY_ASSIGNMENTS, FAIR_POOLS }
