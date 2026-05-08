import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const dataPath = path.join(process.cwd(), "app", "abi", "data.json");

const readData = async () => {
  try {
    const raw = await fs.readFile(dataPath, "utf8");
    if (!raw.trim()) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error: any) {
    if (error?.code === "ENOENT") {
      await fs.writeFile(dataPath, "[]", "utf8");
      return [];
    }
    console.error("Failed to read results data:", error);
    return [];
  }
};

const writeData = async (data: unknown) => {
  await fs.writeFile(dataPath, JSON.stringify(data, null, 2), "utf8");
};

export async function GET() {
  const results = await readData();
  return NextResponse.json(results);
}

export async function POST(request: Request) {
  const payload = await request.json();
  const results = await readData();
  const record = {
    ...payload,
    date: payload.date || new Date().toISOString(),
  };
  results.push(record);
  await writeData(results);
  return NextResponse.json({ success: true });
}
