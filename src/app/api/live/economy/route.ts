import { NextResponse } from "next/server";
import { getLiveEconomy } from "@/lib/live-data";

export async function GET() {
  const economy = await getLiveEconomy();
  return NextResponse.json(economy);
}
