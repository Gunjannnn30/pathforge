import { NextResponse, type NextRequest } from "next/server";
import { handleApi, requireUser } from "@/server/http";
import { getAchievementGallery } from "@/server/services/achievements";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  return handleApi(async () => {
    const user = await requireUser(req);
    const achievements = await getAchievementGallery(user.id);
    return NextResponse.json({
      achievements,
      earned: achievements.filter((a) => a.earned),
    });
  });
}
