import { NextResponse } from "next/server";
import { getLiveWeather } from "@/lib/live-data";

export async function GET() {
  const weather = await getLiveWeather();
  return NextResponse.json(weather);
}
