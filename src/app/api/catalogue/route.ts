import { guard, jsonError } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  return guard(async () => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("gift_catalogue")
      .select(
        "id, name, category, description, artwork_path, animation_path, display_order",
      )
      .order("display_order", { ascending: true });
    if (error) {
      return jsonError(400, "Gifts could not be loaded.");
    }
    const gifts = (data ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      description: item.description,
      artworkPath: item.artwork_path,
      animationPath: item.animation_path,
      displayOrder: item.display_order,
    }));
    return Response.json({ gifts });
  });
}
