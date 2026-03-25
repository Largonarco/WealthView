import { NextRequest } from "next/server";
import { processExcel } from "@/lib/server/services/excelParser";

export const runtime = "nodejs";

const MAX_EXCEL_SIZE = 50 * 1024 * 1024; // 50 MB

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return Response.json({ detail: "No file provided" }, { status: 400 });
    }

    const filename = file.name;
    const ext = filename.toLowerCase().slice(filename.lastIndexOf("."));
    const allowed = [".xlsx", ".xls", ".csv"];
    if (!allowed.includes(ext)) {
      return Response.json(
        { detail: `File type not supported. Allowed: ${allowed.join(", ")}` },
        { status: 400 },
      );
    }
    if (file.size > MAX_EXCEL_SIZE) {
      return Response.json(
        { detail: "File too large. Maximum size is 50 MB." },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await processExcel(buffer, filename);
    if (result.error) {
      return Response.json({ detail: result.error }, { status: 400 });
    }

    return Response.json({
      message: "Excel file processed successfully",
      stats: result,
    });
  } catch (error: unknown) {
    console.error("Error uploading excel:", error);

    if (error instanceof Error && error.message?.includes("OPENAI_API_KEY")) {
      return Response.json(
        {
          detail:
            "OPENAI_API_KEY is required for Excel processing. Please set it in your environment variables.",
        },
        { status: 400 },
      );
    }

    const message =
      error instanceof Error ? error.message : "Internal server error";
    return Response.json({ detail: message }, { status: 500 });
  }
}
