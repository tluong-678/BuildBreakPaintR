import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const { data: rows, error } = await supabase.from("friendships")
    .select("id,requester_id,addressee_id,status,created_at")
    .or(`requester_id.eq.${auth.user.id},addressee_id.eq.${auth.user.id}`)
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const friendIds = [...new Set((rows ?? []).map(row =>
    row.requester_id === auth.user.id ? row.addressee_id : row.requester_id
  ))];
  const { data: profiles, error: profileError } = friendIds.length
    ? await supabase.from("profiles").select("id,username").in("id", friendIds)
    : { data: [], error: null };
  if (profileError) return NextResponse.json({ error: profileError.message }, { status: 500 });
  const names = new Map((profiles ?? []).map(profile => [profile.id, profile.username]));
  const friendships = (rows ?? []).map(row => {
    const friendId = row.requester_id === auth.user.id ? row.addressee_id : row.requester_id;
    return {
      id: row.id,
      friendId,
      username: names.get(friendId) ?? "Player",
      status: row.status,
      direction: row.requester_id === auth.user.id ? "outgoing" : "incoming"
    };
  });
  return NextResponse.json({
    friends: friendships.filter(friend => friend.status === "accepted"),
    requests: friendships.filter(friend => friend.status === "pending" && friend.direction === "incoming"),
    outgoing: friendships.filter(friend => friend.status === "pending" && friend.direction === "outgoing")
  });
}

export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  let body: { action?: string; username?: string; friendshipId?: string };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }

  if (body.action === "accept") {
    if (!body.friendshipId) return NextResponse.json({ error: "Friend request not found." }, { status: 400 });
    const { data, error } = await supabase.from("friendships")
      .update({ status: "accepted" })
      .eq("id", body.friendshipId)
      .eq("addressee_id", auth.user.id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: "Friend request not found." }, { status: 404 });
    return NextResponse.json({ success: true });
  }

  const username = String(body.username ?? "").trim();
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    return NextResponse.json({ error: "Enter a valid username." }, { status: 400 });
  }
  const { data: target, error: targetError } = await supabase.from("profiles")
    .select("id")
    .ilike("username", username)
    .maybeSingle();
  if (targetError) return NextResponse.json({ error: targetError.message }, { status: 500 });
  if (!target || target.id === auth.user.id) return NextResponse.json({ error: "User not found." }, { status: 404 });

  const { data: existing, error: existingError } = await supabase.from("friendships")
    .select("id,status")
    .or(`and(requester_id.eq.${auth.user.id},addressee_id.eq.${target.id}),and(requester_id.eq.${target.id},addressee_id.eq.${auth.user.id})`)
    .maybeSingle();
  if (existingError) return NextResponse.json({ error: existingError.message }, { status: 500 });
  if (existing) {
    if (existing.status === "pending") {
      return NextResponse.json({ error: "A friend request already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: "You are already friends." }, { status: 409 });
  }

  const { error } = await supabase.from("friendships").insert({
    requester_id: auth.user.id,
    addressee_id: target.id,
    status: "pending"
  });
  if (error?.code === "23505") {
    return NextResponse.json({ error: "A friend request or friendship already exists." }, { status: 409 });
  }
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  let body: { friendshipId?: string };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (!body.friendshipId) return NextResponse.json({ error: "Friend request not found." }, { status: 400 });
  const { data, error } = await supabase.from("friendships")
    .delete()
    .eq("id", body.friendshipId)
    .or(`requester_id.eq.${auth.user.id},addressee_id.eq.${auth.user.id}`)
    .select("id")
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Friend request not found." }, { status: 404 });
  return NextResponse.json({ success: true });
}
