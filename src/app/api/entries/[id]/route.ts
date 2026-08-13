import { NextResponse } from "next/server";
import { store } from "@/lib/store";

export async function DELETE(
  _request: Request,
  { params }: RouteContext<"/api/entries/[id]">,
) {
  const { id } = await params;

  try {
    const removed = await store.remove(id);
    if (!removed) {
      return NextResponse.json({ error: "Entry not found." }, { status: 404 });
    }
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Failed to delete entry:", error);
    return NextResponse.json(
      { error: "Could not delete entry." },
      { status: 500 },
    );
  }
}
