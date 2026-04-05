import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function GET() {
  try {
    const contributions = await prisma.contribution.findMany({
      include: { member: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(contributions);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch contributions" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { amount, memberId, note } = body;

    if (!amount || !memberId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const contribution = await prisma.contribution.create({
      data: {
        amount: parseFloat(amount),
        memberId: parseInt(memberId),
        note: note?.trim() || null,
      },
      include: { member: true },
    });

    revalidatePath("/");
    return NextResponse.json(contribution, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create contribution" },
      { status: 500 }
    );
  }
}
