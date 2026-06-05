import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Services
  const service1 = await prisma.service.upsert({
    where: { name: 'Service 1' },
    update: {},
    create: { name: 'Service 1', description: 'Home Renovation & Repair' },
  })
  const service2 = await prisma.service.upsert({
    where: { name: 'Service 2' },
    update: {},
    create: { name: 'Service 2', description: 'Plumbing & Electrical' },
  })
  const service3 = await prisma.service.upsert({
    where: { name: 'Service 3' },
    update: {},
    create: { name: 'Service 3', description: 'Cleaning & Maintenance' },
  })

  // Providers (8 total)
  const providers = [
    { id: 1, name: 'Provider 1', email: 'provider1@example.com' },
    { id: 2, name: 'Provider 2', email: 'provider2@example.com' },
    { id: 3, name: 'Provider 3', email: 'provider3@example.com' },
    { id: 4, name: 'Provider 4', email: 'provider4@example.com' },
    { id: 5, name: 'Provider 5', email: 'provider5@example.com' },
    { id: 6, name: 'Provider 6', email: 'provider6@example.com' },
    { id: 7, name: 'Provider 7', email: 'provider7@example.com' },
    { id: 8, name: 'Provider 8', email: 'provider8@example.com' },
  ]

  for (const p of providers) {
    await prisma.provider.upsert({
      where: { id: p.id },
      update: {},
      create: {
        id: p.id,
        name: p.name,
        email: p.email,
        monthlyQuota: 10,
        leadsReceived: 0,
        allocationIndex: 0,
      },
    })
  }

  // Allocation state for each service pool
  await prisma.allocationState.upsert({
    where: { serviceId: service1.id },
    update: {},
    create: { serviceId: service1.id, nextIndex: 0 },
  })
  await prisma.allocationState.upsert({
    where: { serviceId: service2.id },
    update: {},
    create: { serviceId: service2.id, nextIndex: 0 },
  })
  await prisma.allocationState.upsert({
    where: { serviceId: service3.id },
    update: {},
    create: { serviceId: service3.id, nextIndex: 0 },
  })

  console.log('Seed complete!')
  console.log(`Services: ${service1.name}, ${service2.name}, ${service3.name}`)
  console.log(`Providers: ${providers.length} providers created`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
