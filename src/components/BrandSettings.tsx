"use client";

import {
  Check,
  ChevronLeft,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { BrandRecord } from "@/lib/brands";
import { formatNumber, type VehicleRecord } from "@/lib/vehicle-data";

type Props = {
  brands: BrandRecord[];
  vehicles: VehicleRecord[];
  onBrandsChange: (brands: BrandRecord[]) => void;
  notify: (message: string, type?: "success" | "error") => void;
};

export default function BrandSettings({ brands, vehicles, onBrandsChange, notify }: Props) {
  const [name, setName] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editNameEn, setEditNameEn] = useState("");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BrandRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const usage = useMemo(() => {
    const counts = new Map<string, number>();
    for (const vehicle of vehicles) {
      if (vehicle.make) counts.set(vehicle.make, (counts.get(vehicle.make) ?? 0) + 1);
    }
    return counts;
  }, [vehicles]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return brands.filter((brand) => !query || brand.name.toLowerCase().includes(query) || brand.nameEn.toLowerCase().includes(query));
  }, [brands, search]);

  async function addBrand() {
    const trimmed = name.trim() || nameEn.trim();
    if (!trimmed) {
      setError("حداقل نام فارسی یا انگلیسی برند را وارد کنید.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/brands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed, nameEn: nameEn.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "افزودن برند انجام نشد.");
      onBrandsChange([...brands, result.brand].sort((a, b) => a.name.localeCompare(b.name, "fa")));
      setName("");
      setNameEn("");
      notify(`برند «${result.brand.name}» به فهرست برندها اضافه شد.`);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "افزودن برند انجام نشد.");
    } finally {
      setSaving(false);
    }
  }

  async function saveEdit(id: number) {
    const trimmed = editName.trim() || editNameEn.trim();
    if (!trimmed) {
      setError("حداقل نام فارسی یا انگلیسی برند را وارد کنید.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/brands/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed, nameEn: editNameEn.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "ویرایش برند انجام نشد.");
      onBrandsChange(brands.map((brand) => brand.id === id ? result.brand : brand));
      setEditingId(null);
      notify("نام برند با موفقیت به‌روزرسانی شد.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "ویرایش برند انجام نشد.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteBrand() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/brands/${deleteTarget.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "حذف برند انجام نشد.");
      onBrandsChange(brands.filter((brand) => brand.id !== deleteTarget.id));
      setDeleteTarget(null);
      notify(`برند «${deleteTarget.name}» از فهرست برندها حذف شد.`);
    } catch (issue) {
      notify(issue instanceof Error ? issue.message : "حذف برند انجام نشد.", "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">تنظیمات پنل نمایشگاه</div>
          <h1>برندهای خودرو</h1>
          <p>فهرست برندهایی که هنگام ثبت خودرو قابل انتخاب هستند را مدیریت کنید.</p>
        </div>
        <div className="settings-summary">
          <span className="settings-summary-icon"><Tags size={18} /></span>
          <div><strong>{formatNumber(brands.length)} برند فعال</strong><small>در فهرست انتخاب برند</small></div>
        </div>
      </div>

      <div className="settings-grid">
        <div className="settings-side">
          <div className="settings-card">
            <div className="settings-card-head"><span className="settings-card-icon"><Plus size={19} /></span><div><h2>افزودن برند جدید</h2><p>برندی که در فهرست نیست را اضافه کنید</p></div></div>
            <div className="settings-form">
              <label className="form-field"><span>نام برند (فارسی)</span><input value={name} onChange={(event) => { setName(event.target.value); setError(""); }} placeholder="مثلاً ایران‌خودرو" maxLength={60} /></label>
              <label className="form-field"><span>نام انگلیسی برند</span><input dir="ltr" value={nameEn} onChange={(event) => setNameEn(event.target.value)} placeholder="Iran Khodro" maxLength={60} /></label>
              {error && <div className="form-error compact-error" role="alert"><X size={15} /><span>{error}</span></div>}
              <button className="button button-dark settings-add-button" type="button" disabled={saving} onClick={addBrand}>
                {saving ? <LoaderCircle size={17} className="spin" /> : <Plus size={17} />} افزودن به فهرست
              </button>
            </div>
          </div>
          <div className="settings-note">
            <h3>نکته</h3>
            <p>حذف یک برند فقط از فهرست انتخاب حذف می‌شود و خودروهای ثبت‌شده با آن برند، بدون تغییر باقی می‌مانند.</p>
          </div>
        </div>

        <div className="settings-main">
          <div className="settings-card">
            <div className="settings-card-head">
              <div><h2>فهرست برندها</h2><p>برای ویرایش یا حذف هر برند از گزینه‌های کنار آن استفاده کنید</p></div>
              <label className="settings-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جستجوی برند..." aria-label="جستجوی برند" /></label>
            </div>
            {filtered.length ? (
              <div className="brand-table-wrap">
                <table className="brand-table">
                  <thead><tr><th>نام برند</th><th>نام انگلیسی</th><th>خودروهای ثبت‌شده</th><th>عملیات</th></tr></thead>
                  <tbody>
                    {filtered.map((brand) => (
                      <tr key={brand.id}>
                        {editingId === brand.id ? (
                          <>
                            <td><input className="brand-edit-input" value={editName} onChange={(event) => setEditName(event.target.value)} maxLength={60} /></td>
                            <td><input className="brand-edit-input" dir="ltr" value={editNameEn} onChange={(event) => setEditNameEn(event.target.value)} maxLength={60} /></td>
                            <td><span className="brand-count">{formatNumber(usage.get(brand.name) ?? 0)}</span></td>
                            <td>
                              <div className="row-actions">
                                <button type="button" title="ذخیره تغییرات" disabled={saving} onClick={() => saveEdit(brand.id)}>{saving ? <LoaderCircle size={15} className="spin" /> : <Check size={15} />}</button>
                                <button type="button" title="انصراف" onClick={() => setEditingId(null)}><X size={15} /></button>
                              </div>
                            </td>
                          </>
                        ) : (
                          <>
                            <td><strong className="brand-name">{brand.name}</strong></td>
                            <td><span dir="ltr" className="brand-name-en">{brand.nameEn || "—"}</span></td>
                            <td><span className="brand-count">{formatNumber(usage.get(brand.name) ?? 0)} خودرو</span></td>
                            <td>
                              <div className="row-actions">
                                <button type="button" title="ویرایش برند" onClick={() => { setEditingId(brand.id); setEditName(brand.name); setEditNameEn(brand.nameEn); setError(""); }}><Pencil size={15} /></button>
                                <button type="button" className="delete-action" title="حذف برند" onClick={() => setDeleteTarget(brand)}><Trash2 size={15} /></button>
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="table-empty">
                <div className="empty-icon"><Search size={26} strokeWidth={1.5} /></div>
                <h3>برندی پیدا نشد.</h3>
                <p>نام دیگری را جستجو کنید یا برند جدیدی اضافه کنید.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {deleteTarget && (
        <div className="modal-backdrop confirm-backdrop" onMouseDown={() => !deleting && setDeleteTarget(null)}>
          <div className="confirm-modal" role="alertdialog" aria-modal="true" aria-label="تأیید حذف برند" onMouseDown={(event) => event.stopPropagation()}>
            <div className="confirm-icon"><Trash2 size={25} /></div>
            <h2>حذف برند؟</h2>
            <p>آیا از حذف برند <strong>«{deleteTarget.name}»</strong> از فهرست انتخاب مطمئن هستید؟{(usage.get(deleteTarget.name) ?? 0) > 0 && <><br />این برند روی {formatNumber(usage.get(deleteTarget.name) ?? 0)} خودروی ثبت‌شده استفاده شده و خودروها بدون تغییر باقی می‌مانند.</>}</p>
            <div className="confirm-actions">
              <button type="button" className="button button-outline" disabled={deleting} onClick={() => setDeleteTarget(null)}>انصراف</button>
              <button type="button" className="button button-danger" disabled={deleting} onClick={deleteBrand}>{deleting ? "در حال حذف..." : "بله، حذف شود"}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
