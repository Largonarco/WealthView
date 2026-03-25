import { NextRequest } from "next/server";
import { processAudio } from "@/lib/server/services/audioProcessor";

export const runtime = "nodejs";

const MAX_AUDIO_SIZE = 25 * 1024 * 1024; // 25 MB

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const householdIdStr = formData.get("household_id") as string | null;
    if (!file) {
      return Response.json({ detail: "No file provided" }, { status: 400 });
    }

    const householdId = parseInt(householdIdStr || "");
    if (isNaN(householdId)) {
      return Response.json(
        { detail: "household_id is required" },
        { status: 400 },
      );
    }

    const filename = file.name;
    const ext = filename.toLowerCase().slice(filename.lastIndexOf("."));
    const allowed = [".mp3", ".wav", ".m4a", ".webm", ".mp4", ".mpeg", ".mpga"];
    if (!allowed.includes(ext)) {
      return Response.json(
        {
          detail: `Audio file type not supported. Allowed: ${allowed.join(", ")}`,
        },
        { status: 400 },
      );
    }
    if (file.size > MAX_AUDIO_SIZE) {
      return Response.json(
        { detail: "Audio file too large. Maximum size is 25 MB." },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await processAudio(buffer, filename, householdId);
    if (result.error) {
      return Response.json({ detail: result.error }, { status: 400 });
    }

    return Response.json({
      message: "Audio file processed successfully",
      result,
    });
  } catch (error: unknown) {
    console.error("Error uploading audio:", error);

    if (error instanceof Error && error.message) {
      return Response.json({ detail: error.message }, { status: 400 });
    }

    return Response.json(
      {
        detail:
          "An error occurred while processing the audio file. Please try again.",
      },
      { status: 500 },
    );
  }
}
