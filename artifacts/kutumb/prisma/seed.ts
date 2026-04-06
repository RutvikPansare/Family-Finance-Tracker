import { PrismaClient, ExpenseType, MemberRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.family.findFirst();
  if (existing) {
    console.log("Data already seeded, skipping.");
    return;
  }

  const family = await prisma.family.create({
    data: {
      name: "Sharma Family",
      members: {
        create: [
          { name: "Rajesh", role: MemberRole.primary_earner },
          { name: "Sunita", role: MemberRole.household_manager },
          { name: "Amit", role: MemberRole.contributor },
          { name: "Priya", role: MemberRole.dependent },
        ],
      },
    },
    include: { members: true },
  });

  const [rajesh, sunita, amit, priya] = family.members;

  await prisma.expense.createMany({
    data: [
      {
        amount: 3500,
        category: "Groceries",
        type: ExpenseType.household,
        paidById: rajesh.id,
        note: "Big Bazaar monthly",
      },
      {
        amount: 1200,
        category: "Electricity",
        type: ExpenseType.household,
        paidById: sunita.id,
        note: "April bill",
      },
      {
        amount: 799,
        category: "Entertainment",
        type: ExpenseType.shared,
        paidById: amit.id,
        note: "Netflix subscription",
      },
      {
        amount: 25000,
        category: "Education",
        type: ExpenseType.personal,
        paidById: rajesh.id,
        note: "College fees – Amit",
      },
      {
        amount: 850,
        category: "Medical",
        type: ExpenseType.household,
        paidById: sunita.id,
        note: "Medicines",
      },
      {
        amount: 650,
        category: "Groceries",
        type: ExpenseType.household,
        paidById: priya.id,
        note: "Vegetables",
      },
      {
        amount: 999,
        category: "Internet",
        type: ExpenseType.household,
        paidById: amit.id,
        note: "Broadband bill",
      },
    ],
  });

  await prisma.contribution.createMany({
    data: [
      { amount: 15000, memberId: rajesh.id, note: "Monthly contribution" },
      { amount: 12000, memberId: sunita.id, note: "Monthly contribution" },
      { amount: 8000, memberId: amit.id, note: "Part-time income" },
      { amount: 5000, memberId: priya.id, note: "Monthly allowance" },
    ],
  });

  console.log(
    `Seeded: ${family.name} with ${family.members.length} members, 7 expenses, 4 contributions.`
  );
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
