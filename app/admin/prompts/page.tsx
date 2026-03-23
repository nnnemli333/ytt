"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { formatDate } from "@/lib/utils";
import { Plus, Pencil, Trash2, Eye, EyeOff, Copy, Check } from "lucide-react";

interface Prompt { id: string; type: string; label: string; content: string; niche?: string; language?: string; updated_at: string; }
const TYPES = [{ value: "story", label: "📖 Генерація Історії", color: "#a855f7" }, { value: "veo", label: "🎬 Промпти для Veo", color: "#f97316" }, { value: "title", label: "✏️ Назва відео", color: "#3b82f6" }, { value: "description", label: "📝 Опис відео", color: "#06b6d4" }, { value: "voiceover", label: "🎙️ Озвучка", color: "#f59e0b" }, { value: "thumbnail", label: "🖼️ Обкладинка", color: "#22c55e" }];

export default function PromptsPage() {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editP, setEditP] = useState<Prompt | null>(null);
  const [saving, setSaving] = useState(false);
  const [visible, setVisible] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [activeType, setActiveType] = useState("all");
  const [form, setForm] = useState({ type: "story", label: "", content: "", niche: "", language: "" });

  const load = async () => { const { data } = await supabase.from("prompts").select("*").order("type").order("updated_at", { ascending: false }); setPrompts(data || []); setLoading(false); };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditP(null); setForm({ type: "story", label: "", content: "", niche: "", language: "" }); setOpen(true); };
  const openEdit = (p: Prompt) => { setEditP(p); setForm({ type: p.type, label: p.label, content: p.content, niche: p.niche || "", language: p.language || "" }); setOpen(true); };

  const handleSave = async () => {
    if (!form.label || !form.content) return;
    setSaving(true);
    const d = { type: form.type, label: form.label, content: form.content, niche: form.niche || null, language: form.language || null };
    if (editP) await supabase.from("prompts").update(d).eq("id", editP.id);
    else await supabase.from("prompts").insert(d);
    setSaving(false); setOpen(false); load();
  };

  const handleDelete = async (id: string) => { if (!confirm("Видалити промпт?")) return; await supabase.from("prompts").delete().eq("id", id); load(); };
  const handleCopy = async (id: string, content: string) => { await navigator.clipboard.writeText(content); setCopied(id); setTimeout(() => setCopied(null), 2000); };
  const filtered = activeType === "all" ? prompts : prompts.filter(p => p.type === activeType);

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div><h1 className="text-xl font-bold text-[#f0f0f8]">Промпти</h1><p className="text-sm text-[#55556a] mt-0.5">Технічні промпти — воркери їх не бачать</p></div>
        <Button onClick={openCreate}><Plus size={16}/>Новий промпт</Button>
      </div>
      <div className="flex items-center gap-1 bg-[#16161f] border border-[#2a2a3a] rounded-xl p-1 flex-wrap">
        <button onClick={() => setActiveType("all")} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${activeType === "all" ? "bg-[#f97316] text-white" : "text-[#8888aa] hover:text-[#f0f0f8]"}`}>Всі ({prompts.length})</button>
        {TYPES.map(t => <button key={t.value} onClick={() => setActiveType(t.value)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${activeType === t.value ? "bg-[#f97316] text-white" : "text-[#8888aa] hover:text-[#f0f0f8]"}`}>{t.label} ({prompts.filter(p => p.type === t.value).length})</button>)}
      </div>
      {loading ? <div className="py-12 flex justify-center"><div className="w-5 h-5 border-2 border-[#f97316] border-t-transparent rounded-full animate-spin"/></div> : filtered.length === 0 ? <div className="py-12 text-center text-[#55556a] text-sm bg-[#16161f] border border-[#2a2a3a] rounded-xl">Промптів немає</div> : (
        <div className="space-y-3">
          {filtered.map(p => {
            const ti = TYPES.find(t => t.value === p.type);
            const isVis = visible === p.id;
            return (
              <div key={p.id} className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-4 hover:border-[#3a3a4a] transition-all">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className="text-xs px-2 py-0.5 rounded-md font-medium" style={{ background: `${ti?.color}18`, color: ti?.color }}>{ti?.label}</span>
                      {p.niche && <span className="text-xs px-2 py-0.5 rounded-md bg-[#2a2a3a] text-[#8888aa]">{p.niche}</span>}
                      {p.language && <span className="text-xs px-2 py-0.5 rounded-md bg-[#2a2a3a] text-[#8888aa]">{p.language}</span>}
                      <span className="text-xs text-[#55556a] ml-auto">{formatDate(p.updated_at)}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#f0f0f8] mb-2">{p.label}</p>
                    <div className="bg-[#111118] rounded-lg p-3 border border-[#2a2a3a]">
                      {isVis ? <pre className="text-xs text-[#8888aa] whitespace-pre-wrap font-mono leading-relaxed">{p.content}</pre> : <p className="text-xs text-[#55556a] italic">{p.content.length} символів • натисни 👁 щоб побачити</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button onClick={() => setVisible(isVis ? null : p.id)} className="p-1.5 rounded hover:bg-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] transition-all">{isVis ? <EyeOff size={15}/> : <Eye size={15}/>}</button>
                    <button onClick={() => handleCopy(p.id, p.content)} className="p-1.5 rounded hover:bg-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] transition-all">{copied === p.id ? <Check size={15} className="text-green-400"/> : <Copy size={15}/>}</button>
                    <button onClick={() => openEdit(p)} className="p-1.5 rounded hover:bg-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] transition-all"><Pencil size={15}/></button>
                    <button onClick={() => handleDelete(p.id)} className="p-1.5 rounded hover:bg-red-500/10 text-[#8888aa] hover:text-red-400 transition-all"><Trash2 size={15}/></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={editP ? "Редагувати промпт" : "Новий промпт"} size="lg">
        <div className="space-y-4">
          <Select label="Тип промпту" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>{TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</Select>
          <Input label="Назва промпту" placeholder="Horror Story EN" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))}/>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Ніша (необов'язково)" placeholder="horror" value={form.niche} onChange={e => setForm(f => ({ ...f, niche: e.target.value }))}/>
            <Input label="Мова (необов'язково)" placeholder="EN" value={form.language} onChange={e => setForm(f => ({ ...f, language: e.target.value }))}/>
          </div>
          <Textarea label="Текст промпту" placeholder="Введи системний промпт..." value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} rows={10} className="font-mono text-xs"/>
          <div className="flex gap-3"><Button variant="secondary" className="flex-1" onClick={() => setOpen(false)}>Скасувати</Button><Button className="flex-1" onClick={handleSave} loading={saving}>Зберегти</Button></div>
        </div>
      </Modal>
    </div>
  );
}
