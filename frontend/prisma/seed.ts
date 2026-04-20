import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { UserRole, VacationStatus, LeaveType } from '../src/lib/enums';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Wipe in FK-safe order (idempotent reseed).
  await prisma.payrollRecord.deleteMany();
  await prisma.salary.deleteMany();
  await prisma.dayOff.deleteMany();
  await prisma.vacation.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.department.deleteMany();
  await prisma.user.deleteMany();

  // Departments
  const engineering = await prisma.department.create({
    data: { name: 'Engineering', description: 'Software engineering team' },
  });
  const hr = await prisma.department.create({
    data: { name: 'Human Resources', description: 'People operations' },
  });

  // Admin user (no employee record)
  const adminPassword = await bcrypt.hash('admin123', 10);
  await prisma.user.create({
    data: {
      email: 'admin@example.com',
      passwordHash: adminPassword,
      role: UserRole.ADMIN,
    },
  });

  // Employee users + employee records
  const employeeSeeds = [
    {
      email: 'alice@example.com',
      password: 'alice123',
      firstName: 'Alice',
      lastName: 'Anderson',
      documentId: 'DOC-0001',
      position: 'Senior Engineer',
      departmentId: engineering.id,
      hireDate: new Date('2022-01-15'),
      salary: 95000,
    },
    {
      email: 'bob@example.com',
      password: 'bob12345',
      firstName: 'Bob',
      lastName: 'Brown',
      documentId: 'DOC-0002',
      position: 'Junior Engineer',
      departmentId: engineering.id,
      hireDate: new Date('2023-06-01'),
      salary: 55000,
    },
    {
      email: 'carol@example.com',
      password: 'carol123',
      firstName: 'Carol',
      lastName: 'Castillo',
      documentId: 'DOC-0003',
      position: 'HR Manager',
      departmentId: hr.id,
      hireDate: new Date('2021-03-10'),
      salary: 72000,
    },
  ];

  for (const seed of employeeSeeds) {
    const passwordHash = await bcrypt.hash(seed.password, 10);
    const user = await prisma.user.create({
      data: {
        email: seed.email,
        passwordHash,
        role: UserRole.EMPLOYEE,
      },
    });

    const employee = await prisma.employee.create({
      data: {
        userId: user.id,
        firstName: seed.firstName,
        lastName: seed.lastName,
        documentId: seed.documentId,
        position: seed.position,
        hireDate: seed.hireDate,
        departmentId: seed.departmentId,
      },
    });

    // Current salary
    await prisma.salary.create({
      data: {
        employeeId: employee.id,
        amount: seed.salary,
        currency: 'USD',
        effectiveFrom: seed.hireDate,
      },
    });

    // One approved past vacation
    await prisma.vacation.create({
      data: {
        employeeId: employee.id,
        startDate: new Date('2024-01-02'),
        endDate: new Date('2024-01-09'),
        days: 6,
        status: VacationStatus.APPROVED,
        reason: 'Winter break',
        reviewedAt: new Date('2023-12-20'),
      },
    });

    // One sick day
    await prisma.dayOff.create({
      data: {
        employeeId: employee.id,
        date: new Date('2024-03-15'),
        type: LeaveType.SICK,
        paid: true,
        reason: 'Flu',
      },
    });

    // One payroll record
    await prisma.payrollRecord.create({
      data: {
        employeeId: employee.id,
        periodStart: new Date('2024-03-01'),
        periodEnd: new Date('2024-03-31'),
        grossAmount: seed.salary / 12,
        deductions: (seed.salary / 12) * 0.2,
        netAmount: (seed.salary / 12) * 0.8,
        currency: 'USD',
        paidAt: new Date('2024-04-05'),
      },
    });
  }

  console.log('✅ Seed complete:');
  console.log('   - 2 departments');
  console.log('   - 1 admin (admin@example.com / admin123)');
  console.log('   - 3 employees (alice/bob/carol @example.com)');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
