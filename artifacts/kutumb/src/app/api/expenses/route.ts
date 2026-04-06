import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import type { ExpenseType } from "@prisma/client";

export async function GET() {
  try {
    const expenses = await prisma.expense.findMany({
      include: { paidBy: true, pool: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(expenses);
  } catch {
    return NextResponse.json({ error: "Failed to fetch expenses" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { amount, category, type, paidById, poolId, note } = body;

    if (!amount || !category || !type || !paidById) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const expense = await prisma.expense.create({
      data: {
        amount: parseFloat(amount),
        category: category.trim(),
        type: type as ExpenseType,
        paidById: parseInt(paidById),
        poolId: poolId ? parseInt(poolId) : null,
        note: note?.trim() || null,
      },
      include: { paidBy: true, pool: true },
    });

    revalidatePath("/");
    return NextResponse.json(expense, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create expense" }, { status: 500 });
  }
}
