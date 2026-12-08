import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), ".data", "sessions");

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  // strict id format guard (uuid-ish, hyphens + alphanumerics only)
  if (!/^[a-zA-Z0-9-]{6,64}$/.test(id)) {
    return NextResponse.json({ error: "Bad session id" }, { status: 400 });
  }
  try {
    const file = path.join(DATA_DIR, `${id}.json`);
    const raw = await fs.readFile(file, "utf8");
    return NextResponse.json(JSON.parse(raw));
  } catch {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^[a-zA-Z0-9-]{6,64}$/.test(id)) {
    return NextResponse.json({ error: "Bad session id" }, { status: 400 });
  }
  try {
    const body = await request.json();
    const file = path.join(DATA_DIR, `${id}.json`);
    // only update sessions that already exist (created via POST)
    await fs.access(file);
    await fs.writeFile(file, JSON.stringify(body), "utf8");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }
}
