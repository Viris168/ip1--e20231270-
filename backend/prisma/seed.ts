// Demo data for development (NFR-REL-02). Wipes all tables first, so never run it against real data.
// Every demo account uses the password below.
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const DEMO_PASSWORD = 'Password123';
const BCRYPT_ROUNDS = 10;

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed a production database');
  }

  // Empty the tables and restart IDs at 1, so the demo users always get the same IDs
  // (1 = student, 2 = advisor, 3 = second student), which the M2 X-User-Id header relies on.
  await prisma.$executeRawUnsafe('TRUNCATE "Review", "Application", "User" RESTART IDENTITY CASCADE');

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS);

  const vireak = await prisma.user.create({
    data: {
      email: 'vireak.sok@student.itc.edu.kh',
      passwordHash,
      fullName: 'SOK Vireak',
      role: 'STUDENT',
      studentIdNumber: 'e20231270'
    }
  });
  const advisor = await prisma.user.create({
    data: { email: 'sophea.keo@itc.edu.kh', passwordHash, fullName: 'Prof. KEO Sophea', role: 'ADVISOR' }
  });
  const dara = await prisma.user.create({
    data: {
      email: 'dara.chan@student.itc.edu.kh',
      passwordHash,
      fullName: 'CHAN Dara',
      role: 'STUDENT',
      studentIdNumber: 'e20231111'
    }
  });

  const applications = [
    {
      studentId: vireak.id,
      companyName: 'Smart Axiata Co., Ltd.',
      positionTitle: 'Backend Software Engineering Intern',
      stipend: 350,
      status: 'APPROVED',
      startDate: '2026-07-01',
      endDate: '2026-09-30',
      createdAt: '2026-05-10T08:30:00Z',
      updatedAt: '2026-05-20T14:15:00Z',
      review: {
        decision: 'APPROVED',
        comment:
          'The internship terms, duration (3 months), and technical focus match ITC I4-GIC graduation requirements. Approved.',
        createdAt: '2026-05-20T14:15:00Z'
      }
    },
    {
      studentId: vireak.id,
      companyName: 'CamDX - Digital Government Committee',
      positionTitle: 'Full-Stack Developer Intern',
      stipend: 300,
      status: 'INTERVIEWING',
      startDate: '2026-07-15',
      endDate: '2026-10-15',
      createdAt: '2026-05-12T10:00:00Z',
      updatedAt: '2026-05-18T09:45:00Z'
    },
    {
      studentId: vireak.id,
      companyName: 'ABA Bank Digital Division',
      positionTitle: 'Mobile & Cloud Infrastructure Intern',
      stipend: 400,
      status: 'APPLIED',
      startDate: '2026-08-01',
      endDate: '2026-11-01',
      createdAt: '2026-05-15T16:20:00Z',
      updatedAt: '2026-05-15T16:20:00Z'
    },
    {
      studentId: vireak.id,
      companyName: 'Wing Bank (Cambodia) Plc',
      positionTitle: 'DevOps & Cloud Intern',
      stipend: 250,
      status: 'NEEDS_CHANGES',
      startDate: '2026-07-01',
      endDate: '2026-09-30',
      createdAt: '2026-05-01T09:00:00Z',
      updatedAt: '2026-05-22T16:00:00Z',
      review: {
        decision: 'NEEDS_CHANGES',
        comment: "Please add your company supervisor's name and the weekly schedule before I can approve this.",
        createdAt: '2026-05-22T16:00:00Z'
      }
    },
    {
      studentId: vireak.id,
      companyName: 'Bongloy Payments',
      positionTitle: 'API Integration Intern',
      stipend: 200,
      status: 'DRAFT',
      startDate: '2026-07-01',
      endDate: '2026-09-30',
      createdAt: '2026-05-24T11:00:00Z',
      updatedAt: '2026-05-24T11:00:00Z'
    },
    {
      studentId: dara.id,
      companyName: 'Morodok FinTech',
      positionTitle: 'Frontend Engineer Intern',
      stipend: 280,
      status: 'REJECTED',
      startDate: '2026-07-01',
      endDate: '2026-09-30',
      createdAt: '2026-04-20T10:00:00Z',
      updatedAt: '2026-05-02T13:00:00Z',
      review: {
        decision: 'REJECTED',
        comment: 'The internship duration of 4 weeks does not fulfill the mandatory 8-week minimum requirement.',
        createdAt: '2026-05-02T13:00:00Z'
      }
    },
    {
      studentId: dara.id,
      companyName: 'Sabay Digital',
      positionTitle: 'QA Automation Intern',
      stipend: null,
      status: 'APPLIED',
      startDate: '2026-07-01',
      endDate: '2026-10-01',
      createdAt: '2026-05-25T09:00:00Z',
      updatedAt: '2026-05-25T09:00:00Z'
    }
  ] as const;

  for (const { review, ...app } of applications.map((a) => ({ review: undefined, ...a }))) {
    const created = await prisma.application.create({
      data: {
        ...app,
        location: 'Phnom Penh, Cambodia',
        startDate: new Date(app.startDate),
        endDate: new Date(app.endDate),
        createdAt: new Date(app.createdAt),
        updatedAt: new Date(app.updatedAt)
      }
    });
    if (review) {
      await prisma.review.create({
        data: {
          ...review,
          applicationId: created.id,
          advisorId: advisor.id,
          createdAt: new Date(review.createdAt),
          updatedAt: new Date(review.createdAt)
        }
      });
    }
  }

  const [users, apps, reviews] = await Promise.all([
    prisma.user.count(),
    prisma.application.count(),
    prisma.review.count()
  ]);
  console.log(`Seeded ${users} users, ${apps} applications, ${reviews} reviews (password: ${DEMO_PASSWORD})`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
