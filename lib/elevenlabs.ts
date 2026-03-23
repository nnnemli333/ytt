import { supabase } from "./supabase";

export async function generateVoiceover(text: string, voiceId?: string, apiKey?: string): Promise<Blob> {
  let key = apiKey;
  let voice = voiceId;

  if (!key) {
    const { data: keys } = await supabase
      .from("elevenlabs_keys")
      .select("*")
      .eq("is_active", true)
      .order("requests_count", { ascending: true })
      .limit(1);

    if (!keys || keys.length === 0) throw new Error("No active ElevenLabs keys");
    key = keys[0].api_key;
    voice = keys[0].voice_id;
    await supabase.from("elevenlabs_keys").update({ requests_count: keys[0].requests_count + 1 }).eq("id", keys[0].id);
  }

  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}`, {
    method: "POST",
    headers: { "xi-api-key": key!, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({ text, model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.5, similarity_boost: 0.75 } }),
  });

  if (!response.ok) throw new Error(`ElevenLabs error: ${await response.text()}`);
  return response.blob();
}
