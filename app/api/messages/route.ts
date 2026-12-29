import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const { data: rows, error } = await supabase.from("private_messages")
    .select("id,sender_id,recipient_id,body,created_at,read_at")
    .or(`sender_id.eq.${auth.user.id},recipient_id.eq.${auth.user.id}`)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const peerIds = [...new Set((rows ?? []).map(row =>
    row.sender_id === auth.user.id ? row.recipient_id : row.sender_id
  ))];
  const { data: profiles, error: profileError } = peerIds.length
    ? await supabase.from("profiles").select("id,username").in("id", peerIds)
    : { data: [], error: null };
  if (profileError) return NextResponse.json({ error: profileError.message }, { status: 500 });

  const names = new Map((profiles ?? []).map(profile => [profile.id, profile.username]));
  return NextResponse.json({
    messages: (rows ?? []).reverse().map(row => {
      const peerId = row.sender_id === auth.user.id ? row.recipient_id : row.sender_id;
      return {
        id: row.id,
        peerId,
        peerName: names.get(peerId) ?? "Player",
        senderId: row.sender_id,
        body: row.body,
        createdAt: row.created_at,
        readAt: row.read_at,
        isMine: row.sender_id === auth.user.id
      };
    })
  });
}

export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  let body: { friendId?: string; text?: string };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid message request." }, { status: 400 }); }
  const friendId = String(body.friendId ?? "");
  const text = String(body.text ?? "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(friendId)) {
    return NextResponse.json({ error: "Select a friend to message." }, { status: 400 });
  }
  if (!text || text.length > 1000) {
    return NextResponse.json({ error: "Messages must contain 1–1000 characters." }, { status: 400 });
  }

  const { data: friendship, error: friendshipError } = await supabase.from("friendships")
    .select("id")
    .eq("status", "accepted")
    .or(`and(requester_id.eq.${auth.user.id},addressee_id.eq.${friendId}),and(requester_id.eq.${friendId},addressee_id.eq.${auth.user.id})`)
    .maybeSingle();
  if (friendshipError) return NextResponse.json({ error: friendshipError.message }, { status: 500 });
  if (!friendship) return NextResponse.json({ error: "You can only message an accepted friend." }, { status: 403 });

  const { data, error } = await supabase.from("private_messages")
    .insert({ sender_id: auth.user.id, recipient_id: friendId, body: text })
    .select("id,created_at")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, message: data });
}

export async function PATCH(request: Request) {
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  let body: { friendId?: string };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const friendId = String(body.friendId ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(friendId)) {
    return NextResponse.json({ error: "Select a friend." }, { status: 400 });
  }

  const { error } = await supabase.from("private_messages")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_id", auth.user.id)
    .eq("sender_id", friendId)
    .is("read_at", null);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
