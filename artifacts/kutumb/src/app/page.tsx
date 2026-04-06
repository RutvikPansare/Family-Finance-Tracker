import { prisma } from "@/lib/prisma";
import Dashboard from "@/components/Dashboard";

export const dynamic = "force-dynamic";

export default async function Home() {
  const family = await prisma.family.findFirst({
    include: { members: true },
  });

  const members = await prisma.member.findMany({
    include: {
      contributions: { select: { amount: true } },
      expenses: { select: { amount: true } },
    },
    orderBy: { id: "asc" },
  });

  const pools = await prisma.pool.findMany({
    where: { familyId: family?.id },
    orderBy: { id: "asc" },
  });

  const expenses = await prisma.expense.findMany({
    include: {
      paidBy: { select: { id: true, name: true } },
      pool: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const contributions = await prisma.contribution.findMany({
    include: { member: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <Dashboard
      family={family}
      members={members}
      expenses={expenses}
      contributions={contributions}
      pools={pools}
    />
  );
}
