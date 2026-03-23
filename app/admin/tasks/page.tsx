"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Card";
import { getStatusColor, getStatusLabel, formatDate } from "@/lib/utils";
import { Plus, Trash2, ExternalLink } from "lucide-react";

interface Task { id: string; number: number; niche: string; language: string; status: string; drive_video_url?: string; drive_preview_url?: string; youtube_url?: string; created_at: string; updated_at: string; channels?: { name: string }; video_worker?: { name: string }; preview_worker?: { name: string }; publisher?: { name: string }; }
const LANGS = ["EN","UA","RU","DE","FR","ES","PT","IT","PL","TR"];
const STATUSES = ["all","new","video_done","preview_done","published"];

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [channels, setChannels] = useState<{ id: string; name: string }[]>([]);
  const [workers, setWorkers] = useState<{ id: string; name: string; role: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState({ niche: "", language: "EN", channel_id: "", video_worker_id: "", preview_worker_id: "", publisher_id: "" });

  const load = async () => {
    const [t, c, w] = await Promise.all([
      supabase.from("tasks").select("*,channels(name),video_worker:workers!video_worker_id(name),preview_worker:workers!preview_worker_id(name),publisher:workers!publisher_id(name)").order("number", { ascending: false }),
      supabase.from("channels").select("id,name").eq("is_active", true),
      supabase.from("workers").select("id,name,role").eq("is_active", true).neq("role", "admin"),
    ]);
    setTasks((t.data || []) as unknown as Task[]);
    setChannels(c.data || []);
    setWorkers(w.data || []);
    setLoading(false);
  };

  useEffect(() => { load(); const ch = supabase.channel("tasks-admin").on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, load).subscribe(); return () => { supabase.removeChannel(ch); }; }, []);

  const handleCreate = async () => {
    if (!form.niche || !form.language) return;
    setSaving(true);
    const maxNum = tasks.length > 0 ? Math.max(...tasks.map(t => t.number)) + 1 : 1;
    await supabase.from("tasks").insert({ number: maxNum, niche: form.niche, language: form.language, channel_id: form.channel_id || null, video_worker_id: form.video_worker_id || null, preview_worker_id: form.preview_worker_id || null, publisher_id: form.publisher_id || null, status: "new" });
    setSaving(false); setOpen(false); load();
  };

  const handleDelete = async (id: string) => { if (!confirm("Видалити задачу?")) return; await supabase.from("tasks").delete().eq("id", id); load(); };
  const filtered = filter === "all" ? tasks : tasks.filter(t => t.status === filter);
  const vWorkers = workers.filter(w => w.role === "video_maker");
  const pWorkers = workers.filter(w => w.role === "preview_maker");
  const pubWorkers = workers.filter(w => w.role === "publisher");

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div><h1 className="text-xl font-bold text-[#f0f0f8]">Задачі</h1><p className="text-sm text-[#55556a] mt-0.5">{tasks.length} задач загалом</p></div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-[#16161f] border border-[#2a2a3a] rounded-lg p-1">
            {STATUSES.map(s => <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${filter === s ? "bg-[#f97316] text-white" : "text-[#8888aa] hover:text-[#f0f0f8]"}`}>{s === "all" ? "Всі" : getStatusLabel(s)}</button>)}
          </div>
          <Button onClick={() => { setForm({ niche: "", language: "EN", channel_id: "", video_worker_id: "", preview_worker_id: "", publisher_id: "" }); setOpen(true); }}><Plus size={16}/>Нова задача</Button>
        </div>
      </div>
      <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl overflow-hidden">
        {loading ? <div className="py-12 flex justify-center"><div className="w-5 h-5 border-2 border-[#f97316] border-t-transparent rounded-full animate-spin"/></div> : filtered.length === 0 ? <div className="py-12 text-center text-[#55556a] text-sm">Задач немає</div> : (
          <table className="w-full">
            <thead><tr className="border-b border-[#2a2a3a]">{["#","Ніша","Мова","Канал","Відео","Прев'ю","Публ.","Статус","Оновлено",""].map(h => <th key={h} className="px-3 py-3 text-left text-xs font-medium text-[#55556a] uppercase tracking-wider">{h}</th>)}</tr></thead>
            <tbody>
              {filtered.map((task, i) => (
                <tr key={task.id} className={`border-b border-[#2a2a3a] hover:bg-[#1c1c28] transition-colors ${i === filtered.length - 1 ? "border-0" : ""}`}>
                  <td className="px-3 py-3 text-sm font-mono font-bold text-[#f97316]">#{task.number}</td>
                  <td className="px-3 py-3 text-sm text-[#f0f0f8] max-w-[120px] truncate">{task.niche}</td>
                  <td className="px-3 py-3 text-sm text-[#8888aa]">{task.language}</td>
                  <td className="px-3 py-3 text-sm text-[#8888aa]">{task.channels?.name || "—"}</td>
                  <td className="px-3 py-3 text-sm text-[#8888aa]">{task.video_worker?.name || "—"}</td>
                  <td className="px-3 py-3 text-sm text-[#8888aa]">{task.preview_worker?.name || "—"}</td>
                  <td className="px-3 py-3 text-sm text-[#8888aa]">{task.publisher?.name || "—"}</td>
                  <td className="px-3 py-3"><Badge label={getStatusLabel(task.status)} color={getStatusColor(task.status)}/></td>
                  <td className="px-3 py-3 text-xs text-[#55556a]">{formatDate(task.updated_at)}</td>
                  <td className="px-3 py-3"><div className="flex gap-1">
                    {task.youtube_url && <a href={task.youtube_url} target="_blank" rel="noreferrer" className="p-1.5 rounded hover:bg-[#2a2a3a] text-[#8888aa] hover:text-green-400 transition-all"><ExternalLink size={13}/></a>}
                    <button onClick={() => handleDelete(task.id)} className="p-1.5 rounded hover:bg-red-500/10 text-[#8888aa] hover:text-red-400 transition-all"><Trash2 size={13}/></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Нова задача" size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Ніша" placeholder="horror, motivation..." value={form.niche} onChange={e => setForm(f => ({ ...f, niche: e.target.value }))}/>
            <Select label="Мова" value={form.language} onChange={e => setForm(f => ({ ...f, language: e.target.value }))}>{LANGS.map(l => <option key={l} value={l}>{l}</option>)}</Select>
          </div>
          <Select label="Канал" value={form.channel_id} onChange={e => setForm(f => ({ ...f, channel_id: e.target.value }))}><option value="">— Без каналу —</option>{channels.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          <Select label="Відеомейкер" value={form.video_worker_id} onChange={e => setForm(f => ({ ...f, video_worker_id: e.target.value }))}><option value="">— Не призначено —</option>{vWorkers.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</Select>
          <Select label="Прев'юмейкер" value={form.preview_worker_id} onChange={e => setForm(f => ({ ...f, preview_worker_id: e.target.value }))}><option value="">— Не призначено —</option>{pWorkers.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</Select>
          <Select label="Публікатор" value={form.publisher_id} onChange={e => setForm(f => ({ ...f, publisher_id: e.target.value }))}><option value="">— Не призначено —</option>{pubWorkers.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</Select>
          <div className="flex gap-3 pt-2"><Button variant="secondary" className="flex-1" onClick={() => setOpen(false)}>Скасувати</Button><Button className="flex-1" onClick={handleCreate} loading={saving}>Створити задачу</Button></div>
        </div>
      </Modal>
    </div>
  );
}
