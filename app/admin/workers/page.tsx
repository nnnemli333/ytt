"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Card";
import { formatDate, getRoleLabel } from "@/lib/utils";
import { Plus, Pencil, Power } from "lucide-react";

interface Worker { id: string; name: string; email: string; role: string; is_active: boolean; created_at: string; permissions: Record<string, boolean>; }
const PERMS = [{ key: "video_maker", label: "Генерація відео" }, { key: "preview_maker", label: "Прев'ю" }, { key: "publisher", label: "Публікація" }, { key: "voiceover", label: "Озвучка" }];
const ROLE_COLORS: Record<string, string> = { admin: "#f97316", video_maker: "#a855f7", preview_maker: "#f59e0b", publisher: "#22c55e" };

export default function WorkersPage() {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Worker | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "video_maker", permissions: {} as Record<string, boolean> });

  const load = async () => { const { data } = await supabase.from("workers").select("*").order("created_at", { ascending: false }); setWorkers(data || []); setLoading(false); };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEdit(null); setForm({ name: "", email: "", password: "", role: "video_maker", permissions: {} }); setError(""); setOpen(true); };
  const openEdit = (w: Worker) => { setEdit(w); setForm({ name: w.name, email: w.email, password: "", role: w.role, permissions: w.permissions || {} }); setError(""); setOpen(true); };

  const handleSave = async () => {
    if (!form.name || !form.email) { setError("Заповніть ім'я та email"); return; }
    setSaving(true); setError("");
    try {
      if (edit) {
        await supabase.from("workers").update({ name: form.name, role: form.role, permissions: form.permissions }).eq("id", edit.id);
      } else {
        if (!form.password) { setError("Введіть пароль"); setSaving(false); return; }
        const { data: authData, error: authErr } = await supabase.auth.signUp({ email: form.email, password: form.password });
        if (authErr) throw authErr;
        await supabase.from("workers").insert({ auth_id: authData.user?.id, name: form.name, email: form.email, role: form.role, permissions: form.permissions, is_active: true });
      }
      setOpen(false); load();
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Помилка"); } finally { setSaving(false); }
  };

  const toggleActive = async (w: Worker) => { await supabase.from("workers").update({ is_active: !w.is_active }).eq("id", w.id); load(); };
  const togglePerm = (key: string) => setForm(f => ({ ...f, permissions: { ...f.permissions, [key]: !f.permissions[key] } }));

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div><h1 className="text-xl font-bold text-[#f0f0f8]">Воркери</h1><p className="text-sm text-[#55556a] mt-0.5">Керування командою та доступами</p></div>
        <Button onClick={openCreate}><Plus size={16}/>Додати воркера</Button>
      </div>
      <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl overflow-hidden">
        {loading ? <div className="py-12 flex justify-center"><div className="w-5 h-5 border-2 border-[#f97316] border-t-transparent rounded-full animate-spin"/></div> : workers.length === 0 ? <div className="py-12 text-center text-[#55556a] text-sm">Воркерів поки немає</div> : (
          <table className="w-full">
            <thead><tr className="border-b border-[#2a2a3a]">{["Ім'я","Email","Роль","Статус","Доданий",""].map(h => <th key={h} className="px-4 py-3 text-left text-xs font-medium text-[#55556a] uppercase tracking-wider">{h}</th>)}</tr></thead>
            <tbody>
              {workers.map((w, i) => (
                <tr key={w.id} className={`border-b border-[#2a2a3a] hover:bg-[#1c1c28] transition-colors ${i === workers.length - 1 ? "border-0" : ""}`}>
                  <td className="px-4 py-3"><div className="flex items-center gap-2.5"><div className="w-8 h-8 rounded-full bg-[#f97316]/15 border border-[#f97316]/25 flex items-center justify-center"><span className="text-xs font-bold text-[#f97316]">{w.name.charAt(0).toUpperCase()}</span></div><span className="text-sm font-medium text-[#f0f0f8]">{w.name}</span></div></td>
                  <td className="px-4 py-3 text-sm text-[#8888aa]">{w.email}</td>
                  <td className="px-4 py-3"><Badge label={getRoleLabel(w.role)} color={ROLE_COLORS[w.role] || "#8888aa"}/></td>
                  <td className="px-4 py-3"><span className={`text-xs font-medium ${w.is_active ? "text-green-400" : "text-[#55556a]"}`}>{w.is_active ? "Активний" : "Вимкнений"}</span></td>
                  <td className="px-4 py-3 text-xs text-[#55556a]">{formatDate(w.created_at)}</td>
                  <td className="px-4 py-3"><div className="flex gap-1">
                    <button onClick={() => openEdit(w)} className="p-1.5 rounded hover:bg-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] transition-all"><Pencil size={14}/></button>
                    <button onClick={() => toggleActive(w)} className={`p-1.5 rounded transition-all ${w.is_active ? "hover:bg-red-500/10 text-[#8888aa] hover:text-red-400" : "hover:bg-green-500/10 text-[#55556a] hover:text-green-400"}`}><Power size={14}/></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={edit ? "Редагувати воркера" : "Новий воркер"}>
        <div className="space-y-4">
          <Input label="Ім'я" placeholder="Ім'я воркера" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}/>
          <Input label="Email" type="email" placeholder="email@example.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} disabled={!!edit}/>
          <Input label={edit ? "Новий пароль (залиш пустим)" : "Пароль"} type="password" placeholder="••••••••" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}/>
          <Select label="Роль" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
            <option value="video_maker">Відеомейкер</option>
            <option value="preview_maker">Прев'юмейкер</option>
            <option value="publisher">Публікатор</option>
            <option value="admin">Адмін</option>
          </Select>
          <div><p className="text-sm font-medium text-[#8888aa] mb-2">Додаткові доступи</p>
            {PERMS.map(p => (
              <label key={p.key} className="flex items-center gap-3 cursor-pointer mb-2">
                <div onClick={() => togglePerm(p.key)} className={`w-9 h-5 rounded-full transition-all cursor-pointer relative ${form.permissions[p.key] ? "bg-[#f97316]" : "bg-[#2a2a3a]"}`}>
                  <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${form.permissions[p.key] ? "left-4" : "left-0.5"}`}/>
                </div>
                <span className="text-sm text-[#8888aa]">{p.label}</span>
              </label>
            ))}
          </div>
          {error && <div className="px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>}
          <div className="flex gap-3 pt-2"><Button variant="secondary" className="flex-1" onClick={() => setOpen(false)}>Скасувати</Button><Button className="flex-1" onClick={handleSave} loading={saving}>Зберегти</Button></div>
        </div>
      </Modal>
    </div>
  );
}
