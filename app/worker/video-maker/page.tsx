"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { generateWithGemini } from "@/lib/gemini";
import { Button } from "@/components/ui/Button";
import { Sparkles, Copy, Check, CheckCircle } from "lucide-react";

interface Task { id: string; number: number; niche: string; language: string; status: string; story?: string; veo_prompts?: string; title?: string; description?: string; channels?: { name: string }; }

export default function VideoMakerPage() {
  const searchParams = useSearchParams();
  const taskId = searchParams.get("task");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sel, setSel] = useState<Task | null>(null);
  const [story, setStory] = useState("");
  const [veo, setVeo] = useState("");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [worker, setWorker] = useState<{ id: string } | null>(null);
  const [loadingStory, setLoadingStory] = useState(false);
  const [loadingVeo, setLoadingVeo] = useState(false);
  const [loadingTitle, setLoadingTitle] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: w } = await supabase.from("workers").select("id").eq("auth_id", user.id).single();
      if (!w) return;
      setWorker(w);
      const { data } = await supabase.from("tasks").select("id,number,niche,language,status,story,veo_prompts,title,description,channels(name)").eq("video_worker_id", w.id).neq("status", "published").order("number", { ascending: false });
      const t = (data || []) as unknown as Task[];
      setTasks(t);
      if (taskId) { const found = t.find(x => x.id === taskId); if (found) select(found); }
    };
    load();
  }, [taskId]);

  const select = (task: Task) => { setSel(task); setStory(task.story || ""); setVeo(task.veo_prompts || ""); setTitle(task.title || ""); setDesc(task.description || ""); };

  const getPrompt = async (type: string) => {
    const { data } = await supabase.from("prompts").select("content").eq("type", type).limit(1).single();
    return data?.content || "";
  };

  const generateStory = async () => {
    if (!sel) return;
    setLoadingStory(true);
    try {
      const base = await getPrompt("story");
      const result = await generateWithGemini(`${base}\n\nНіша: ${sel.niche}\nМова: ${sel.language}\n\nЗгенеруй захоплюючу коротку відео-історію.`);
      setStory(result);
    } catch (e) { alert("Помилка: " + (e instanceof Error ? e.message : "")); }
    finally { setLoadingStory(false); }
  };

  const generateVeo = async () => {
    if (!sel || !story) return;
    setLoadingVeo(true);
    try {
      const base = await getPrompt("veo");
      const result = await generateWithGemini(`${base}\n\nІсторія:\n${story}\n\nНіша: ${sel.niche}\n\nЗгенеруй промпти для Veo для кожної сцени.`);
      setVeo(result);
    } catch (e) { alert("Помилка: " + (e instanceof Error ? e.message : "")); }
    finally { setLoadingVeo(false); }
  };

  const generateTitle = async () => {
    if (!sel || !story) return;
    setLoadingTitle(true);
    try {
      const [tp, dp] = await Promise.all([getPrompt("title"), getPrompt("description")]);
      const [tr, dr] = await Promise.all([
        generateWithGemini(`${tp}\n\nІсторія: ${story}\nМова: ${sel.language}`),
        generateWithGemini(`${dp}\n\nІсторія: ${story}\nМова: ${sel.language}`),
      ]);
      setTitle(tr); setDesc(dr);
    } catch (e) { alert("Помилка: " + (e instanceof Error ? e.message : "")); }
    finally { setLoadingTitle(false); }
  };

  const copy = async (text: string, key: string) => { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(null), 2000); };

  const handleDone = async () => {
    if (!sel) return;
    setSaving(true);
    await supabase.from("tasks").update({ story, veo_prompts: veo, title, description: desc, status: "video_done", updated_at: new Date().toISOString() }).eq("id", sel.id);
    await supabase.from("task_logs").insert({ task_id: sel.id, worker_id: worker?.id, action: "video_done" });
    setSaving(false);
    setSel(prev => prev ? { ...prev, status: "video_done" } : null);
    alert("✅ Відео позначено як готове!");
  };

  const isDone = sel && ["video_done","preview_done","published"].includes(sel.status);

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div><h1 className="text-xl font-bold text-[#f0f0f8]">Генерація Відео</h1><p className="text-sm text-[#55556a] mt-0.5">Генерація історії, Veo промптів та метаданих</p></div>

      <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-4">
        <p className="text-xs text-[#55556a] uppercase tracking-wider font-medium mb-3">Обери задачу</p>
        {tasks.length === 0 ? <p className="text-sm text-[#55556a]">Тобі не призначено жодної задачі</p> : (
          <div className="flex flex-wrap gap-2">
            {tasks.map(t => (
              <button key={t.id} onClick={() => select(t)} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all border ${sel?.id === t.id ? "bg-[#f97316] border-[#f97316] text-white" : "bg-[#111118] border-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8]"}`}>
                <span className="font-mono">#{t.number}</span><span>{t.niche}</span><span className="opacity-60">{t.language}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {sel && (
        <>
          <div className="flex items-center gap-3 px-4 py-3 bg-[#111118] border border-[#2a2a3a] rounded-xl">
            <div className="w-8 h-8 rounded-lg bg-[#f97316]/15 flex items-center justify-center text-[#f97316] text-sm font-bold font-mono">#{sel.number}</div>
            <div><p className="text-sm font-medium text-[#f0f0f8]">{sel.niche} • {sel.language}</p>{sel.channels?.name && <p className="text-xs text-[#55556a]">{sel.channels.name}</p>}</div>
            {isDone && <div className="ml-auto flex items-center gap-1.5 text-green-400 text-xs font-medium"><CheckCircle size={14}/>Відео здано</div>}
          </div>

          {/* Step 1 */}
          <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div><p className="text-sm font-semibold text-[#f0f0f8]">1. Генерація Історії</p><p className="text-xs text-[#55556a] mt-0.5">AI генерує сценарій для відео</p></div>
              <div className="flex gap-2">
                {story && <button onClick={() => copy(story, "story")} className="p-1.5 rounded hover:bg-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] transition-all">{copied === "story" ? <Check size={15} className="text-green-400"/> : <Copy size={15}/>}</button>}
                <Button onClick={generateStory} loading={loadingStory} size="sm" disabled={!!isDone}><Sparkles size={14}/>Згенерувати</Button>
              </div>
            </div>
            {story ? <div className="bg-[#111118] rounded-lg p-4 border border-[#2a2a3a]"><pre className="text-sm text-[#f0f0f8] whitespace-pre-wrap leading-relaxed font-sans">{story}</pre></div>
              : <div className="bg-[#111118] rounded-lg p-8 border border-dashed border-[#2a2a3a] text-center"><p className="text-sm text-[#55556a]">Натисни «Згенерувати» щоб створити історію</p></div>}
          </div>

          {/* Step 2 */}
          <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div><p className="text-sm font-semibold text-[#f0f0f8]">2. Промпти для Veo</p><p className="text-xs text-[#55556a] mt-0.5">Промпти для кожної сцени відео</p></div>
              <div className="flex gap-2">
                {veo && <button onClick={() => copy(veo, "veo")} className="p-1.5 rounded hover:bg-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] transition-all">{copied === "veo" ? <Check size={15} className="text-green-400"/> : <Copy size={15}/>}</button>}
                <Button onClick={generateVeo} loading={loadingVeo} size="sm" disabled={!story || !!isDone}><Sparkles size={14}/>Згенерувати</Button>
              </div>
            </div>
            {veo ? <div className="bg-[#111118] rounded-lg p-4 border border-[#2a2a3a]"><pre className="text-sm text-[#f0f0f8] whitespace-pre-wrap leading-relaxed font-sans">{veo}</pre></div>
              : <div className="bg-[#111118] rounded-lg p-8 border border-dashed border-[#2a2a3a] text-center"><p className="text-sm text-[#55556a]">{story ? "Натисни «Згенерувати» для Veo промптів" : "Спочатку згенеруй історію"}</p></div>}
          </div>

          {/* Step 3 */}
          <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div><p className="text-sm font-semibold text-[#f0f0f8]">3. Назва та Опис</p><p className="text-xs text-[#55556a] mt-0.5">SEO заголовок і опис відео</p></div>
              <Button onClick={generateTitle} loading={loadingTitle} size="sm" disabled={!story || !!isDone}><Sparkles size={14}/>Згенерувати</Button>
            </div>
            {(title || desc) ? (
              <div className="space-y-3">
                {title && <div className="bg-[#111118] rounded-lg p-3 border border-[#2a2a3a]"><p className="text-xs text-[#55556a] mb-1">Назва</p><p className="text-sm text-[#f0f0f8] font-medium">{title}</p></div>}
                {desc && <div className="bg-[#111118] rounded-lg p-3 border border-[#2a2a3a]"><p className="text-xs text-[#55556a] mb-1">Опис</p><p className="text-sm text-[#8888aa] whitespace-pre-wrap">{desc}</p></div>}
              </div>
            ) : <div className="bg-[#111118] rounded-lg p-6 border border-dashed border-[#2a2a3a] text-center"><p className="text-sm text-[#55556a]">{story ? "Натисни «Згенерувати»" : "Спочатку згенеруй історію"}</p></div>}
          </div>

          {!isDone && <Button onClick={handleDone} loading={saving} size="lg" className="w-full"><CheckCircle size={18}/>Відео готове — здати задачу</Button>}
        </>
      )}
    </div>
  );
}
