import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function GET() {
  try {
    const pools = await prisma.pool.findMany({ orderBy: { id: "asc" } });
    return NextResponse.json(pools);
  } catch {
    return NextResponse.json({ error: "Failed to fetch pools" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, familyId } = body;
    if (!name?.trim() || !familyId) {
      return NextResponse.json({ error: "Name and familyId are required" }, { status: 400 });
    }
    const pool = await prisma.pool.create({
      data: { name: name.trim(), familyId: parseInt(familyId) },
    });
    revalidatePath("/");
    return NextResponse.json(pool, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create pool" }, { status: 500 });
  }
}
