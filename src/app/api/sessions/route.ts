import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), ".data", "sessions");

async function ensureDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

function safeId(): string {
  return crypto.randomUUID().replace(/[^a-zA-Z0-9-]/g, "");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    await ensureDir();
    const id = safeId();
    await fs.writeFile(
      path.join(DATA_DIR, `${id}.json`),
      JSON.stringify(body),
      "utf8",
    );
    return NextResponse.json({ id });
  } catch (err) {
    console.error("[POST /api/sessions]", err);
    return NextResponse.json({ error: "Could not save session" }, { status: 500 });
  }
}
