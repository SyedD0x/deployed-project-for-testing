import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { busLocations, buses } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get("x-driver-key");

    if (
      process.env.DRIVER_API_KEY &&
      apiKey !== process.env.DRIVER_API_KEY
    ) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();

    const {
      busId,
      latitude,
      longitude,
      speed = 0,
      heading = 0,
    } = body;

    if (!busId || latitude === undefined || longitude === undefined) {
      return NextResponse.json(
        { error: "busId, latitude, longitude required" },
        { status: 400 }
      );
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return NextResponse.json(
        { error: "Invalid coordinates" },
        { status: 400 }
      );
    }

    const [bus] = await db
      .select()
      .from(buses)
      .where(eq(buses.busId, busId))
      .limit(1);

    if (!bus) {
      return NextResponse.json(
        { error: "Bus not found" },
        { status: 404 }
      );
    }

    await db.insert(busLocations).values({
      busId,
      busName: bus.busName,
      latitude: lat,
      longitude: lng,
      speed: Number(speed),
      heading: Number(heading),
      isActive: true,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Location update error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
