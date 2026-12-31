import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  const hashedPassword = await bcrypt.hash('password123', 10)

  // 1. Admin (idempotent)
  await prisma.user.upsert({
    where: { email: 'admin@careerai.com' },
    update: {},
    create: {
      email: 'admin@careerai.com',
      passwordHash: hashedPassword,
      role: 'ADMIN',
      isVerified: true,
    },
  })

  // 2. Company (idempotent)
  let company = await prisma.company.findFirst({ where: { name: 'TechCorp' } })
  if (!company) {
    company = await prisma.company.create({
      data: {
        name: 'TechCorp',
        description: 'A leading tech company',
        website: 'https://techcorp.example.com',
        location: 'San Francisco, CA',
      },
    })
  }

  // 3. Recruiter (idempotent)
  let recruiterUser = await prisma.user.findUnique({
    where: { email: 'recruiter@techcorp.com' },
    include: { recruiterProfile: true },
  })
  if (!recruiterUser) {
    recruiterUser = await prisma.user.create({
      data: {
        email: 'recruiter@techcorp.com',
        passwordHash: hashedPassword,
        role: 'RECRUITER',
        isVerified: true,
        recruiterProfile: {
          create: {
            firstName: 'Alice',
            lastName: 'Smith',
            position: 'Senior Technical Recruiter',
            companyId: company.id,
          },
        },
      },
      include: { recruiterProfile: true },
    })
  }

  // 4. Student (idempotent)
  const studentExists = await prisma.user.findUnique({
    where: { email: 'student@example.com' },
  })
  if (!studentExists) {
    await prisma.user.create({
      data: {
        email: 'student@example.com',
        passwordHash: hashedPassword,
        role: 'STUDENT',
        isVerified: true,
        studentProfile: {
          create: {
            firstName: 'John',
            lastName: 'Doe',
            cgpa: 3.8,
            graduationYear: 2024,
          },
        },
      },
    })
  }

  // 5. Sample Job (idempotent)
  if (recruiterUser?.recruiterProfile) {
    const existingJob = await prisma.job.findFirst({
      where: {
        companyId: company.id,
        recruiterId: recruiterUser.recruiterProfile.id,
        title: 'Frontend Developer',
      },
    })
    if (!existingJob) {
      await prisma.job.create({
        data: {
          companyId: company.id,
          recruiterId: recruiterUser.recruiterProfile.id,
          title: 'Frontend Developer',
          description: 'Looking for a React developer with Vite and Tailwind experience.',
          type: 'FULL_TIME',
          mode: 'REMOTE',
          salaryMin: 80000,
          salaryMax: 120000,
        },
      })
    }
  }

  console.log('Database seeded successfully.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
