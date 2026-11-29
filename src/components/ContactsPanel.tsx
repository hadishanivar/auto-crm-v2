"use client";

import {
  Building2,
  Check,
  Handshake,
  LoaderCircle,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { CONTACT_TYPES, normalizePhone, type ContactRecord } from "@/lib/contact-data";
import { formatNumber, type VehicleRecord } from "@/lib/vehicle-data";

type Props = {
  contacts: ContactRecord[];
  vehicles: VehicleRecord[];
  onContactsChange: (contacts: ContactRecord[]) => void;
  notify: (message: string, type?: "success" | "error") => void;
};

const emptyDraft = { fullName: "", phone: "", contactType: "partner", company: "" };

export default function ContactsPanel({ contacts, vehicles, onContactsChange, notify }: Props) {
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState({ ...emptyDraft });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState({ ...emptyDraft });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ContactRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const counts = useMemo(() => ({
    all: contacts.length,
    partner: contacts.filter((contact) => contact.contactType === "partner").length,
    owner: contacts.filter((contact) => contact.contactType === "owner").length,
  }), [contacts]);

  const vehicleCount = useMemo(() => {
    const map = new Map<number, number>();
    for (const vehicle of vehicles) {
      const ids = [vehicle.ownerId, vehicle.partnerId].filter((id): id is number => Boolean(id));
      for (const id of ids) map.set(id, (map.get(id) ?? 0) + 1);
    }
    return map;
  }, [vehicles]);

  const filtered = useMemo(() => {
    const query = normalizePhone(search.trim());
    const text = search.trim().toLowerCase();
    return contacts.filter((contact) => {
      const matchesTab = tab === "all" || contact.contactType === tab;
      const matchesQuery =
        !text ||
        contact.fullName.toLowerCase().includes(text) ||
        (query !== "" && contact.phone.includes(query)) ||
        contact.company.toLowerCase().includes(text);
      return matchesTab && matchesQuery;
    });
  }, [contacts, tab, search]);

  function typeLabel(value: string) {
    return CONTACT_TYPES.find((type) => type.value === value)?.label ?? value;
  }

  async function addContact() {
    const phone = normalizePhone(draft.phone);
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, fullName: draft.fullName.trim(), phone }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "افزودن مخاطب انجام نشد.");
      onContactsChange([...contacts, result.contact as ContactRecord]);
      setDraft({ ...emptyDraft });
      notify(`مخاطب ${result.contact.fullName ? `«${result.contact.fullName}» ` : ""}با موفقیت ثبت شد.`);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "افزودن مخاطب انجام نشد.");
    } finally {
      setSaving(false);
    }
  }

  async function saveEdit(id: number) {
    const phone = normalizePhone(editDraft.phone);
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/contacts/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...editDraft, fullName: editDraft.fullName.trim(), phone }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "ویرایش مخاطب انجام نشد.");
      onContactsChange(contacts.map((contact) => contact.id === id ? result.contact as ContactRecord : contact));
      setEditingId(null);
      notify("اطلاعات مخاطب به‌روزرسانی شد.");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "ویرایش مخاطب انجام نشد.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteContact() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/contacts/${deleteTarget.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "حذف مخاطب انجام نشد.");
      onContactsChange(contacts.filter((contact) => contact.id !== deleteTarget.id));
      setDeleteTarget(null);
      notify(`مخاطب ${deleteTarget.fullName ? `«${deleteTarget.fullName}» ` : ""}حذف شد.`);
    } catch (issue) {
      notify(issue instanceof Error ? issue.message : "حذف مخاطب انجام نشد.", "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">دفترچه تماس نمایشگاه</div>
          <h1>مخاطبان</h1>
          <p>همکاران و مالکان خودروها را اینجا ثبت کنید تا هنگام ثبت خودرو از بین آن‌ها انتخاب کنید.</p>
        </div>
        <div className="settings-summary">
          <span className="settings-summary-icon"><Users size={18} /></span>
          <div><strong>{formatNumber(contacts.length)} مخاطب ثبت‌شده</strong><small>{formatNumber(counts.partner)} همکار · {formatNumber(counts.owner)} مالک</small></div>
        </div>
      </div>

      <div className="contacts-layout">
        <div className="contacts-main">
          <div className="inventory-panel">
            <div className="inventory-tabs">
              <button type="button" className={tab === "all" ? "active" : ""} onClick={() => setTab("all")}>همه مخاطبان <span>{formatNumber(counts.all)}</span></button>
              <button type="button" className={tab === "partner" ? "active" : ""} onClick={() => setTab("partner")}>همکاران <span>{formatNumber(counts.partner)}</span></button>
              <button type="button" className={tab === "owner" ? "active" : ""} onClick={() => setTab("owner")}>مالکان خودرو <span>{formatNumber(counts.owner)}</span></button>
            </div>
            <div className="inventory-toolbar">
              <label className="inventory-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جستجوی نام، شماره تماس یا شرکت..." aria-label="جستجوی مخاطب" /></label>
            </div>
            <div className="inventory-results">نمایش {formatNumber(filtered.length)} مخاطب</div>
            {filtered.length ? (
              <div className="table-scroll">
                <table className="vehicle-table contact-table">
                  <thead><tr><th>مخاطب</th><th>شماره تماس</th><th>نوع</th><th>خودروهای مرتبط</th><th>عملیات</th></tr></thead>
                  <tbody>
                    {filtered.map((contact) => (
                      <tr key={contact.id}>
                        {editingId === contact.id ? (
                          <>
                            <td><input className="brand-edit-input" value={editDraft.fullName} onChange={(event) => setEditDraft({ ...editDraft, fullName: event.target.value })} maxLength={120} placeholder="نام مخاطب" /></td>
                            <td><input className="brand-edit-input phone-input" dir="ltr" value={editDraft.phone} onChange={(event) => setEditDraft({ ...editDraft, phone: event.target.value })} maxLength={20} placeholder="شماره تماس" /></td>
                            <td>
                              <select className="brand-edit-input" value={editDraft.contactType} onChange={(event) => setEditDraft({ ...editDraft, contactType: event.target.value })}>
                                {CONTACT_TYPES.map((type) => <option value={type.value} key={type.value}>{type.label}</option>)}
                              </select>
                            </td>
                            <td><span className="brand-count">{formatNumber(vehicleCount.get(contact.id) ?? 0)} خودرو</span></td>
                            <td><div className="row-actions"><button type="button" title="ذخیره تغییرات" disabled={saving} onClick={() => saveEdit(contact.id)}>{saving ? <LoaderCircle size={15} className="spin" /> : <Check size={15} />}</button><button type="button" title="انصراف" onClick={() => setEditingId(null)}><X size={15} /></button></div></td>
                          </>
                        ) : (
                          <>
                            <td>
                              <div className="contact-cell">
                                <span className={`contact-avatar ${contact.contactType === "partner" ? "partner" : ""}`}>{contact.contactType === "partner" ? <Handshake size={16} /> : <UserRound size={16} />}</span>
                                <span><strong>{contact.fullName || "بدون نام"}</strong><small>{contact.company || "بدون شرکت"}</small></span>
                              </div>
                            </td>
                            <td><span className="vin-cell" dir="ltr">{contact.phone || "ثبت نشده"}</span></td>
                            <td><span className={`contact-type-badge type-${contact.contactType}`}>{typeLabel(contact.contactType)}</span></td>
                            <td><span className="brand-count">{formatNumber(vehicleCount.get(contact.id) ?? 0)} خودرو</span></td>
                            <td>
                              <div className="row-actions">
                                <button type="button" title="ویرایش مخاطب" onClick={() => { setEditingId(contact.id); setEditDraft({ fullName: contact.fullName, phone: contact.phone, contactType: contact.contactType, company: contact.company }); setError(""); }}><Pencil size={15} /></button>
                                <button type="button" className="delete-action" title="حذف مخاطب" onClick={() => setDeleteTarget(contact)}><Trash2 size={15} /></button>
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
                <div className="empty-icon"><Users size={27} strokeWidth={1.5} /></div>
                <h3>{contacts.length ? "مخاطبی با این مشخصات پیدا نشد." : "هنوز مخاطبی ثبت نشده است."}</h3>
                <p>از فرم کنار صفحه همکار یا مالک جدید اضافه کنید، یا هنگام ثبت خودرو مالک را وارد نمایید.</p>
              </div>
            )}
          </div>
        </div>

        <div className="contacts-side">
          <div className="settings-card">
            <div className="settings-card-head"><span className="settings-card-icon"><Plus size={19} /></span><div><h2>افزودن مخاطب جدید</h2><p>همه فیلدها اختیاری هستند</p></div></div>
            <div className="settings-form">
              <label className="form-field"><span>نام و نام خانوادگی</span><input value={draft.fullName} onChange={(event) => { setDraft({ ...draft, fullName: event.target.value }); setError(""); }} placeholder="مثلاً محمد احمدی" maxLength={120} /></label>
              <label className="form-field"><span>شماره تماس</span><input className="phone-input" dir="ltr" value={draft.phone} onChange={(event) => { setDraft({ ...draft, phone: event.target.value }); setError(""); }} placeholder="09121234567" inputMode="tel" maxLength={20} /></label>
              <label className="form-field"><span>نوع مخاطب</span><select value={draft.contactType} onChange={(event) => setDraft({ ...draft, contactType: event.target.value })}>{CONTACT_TYPES.map((type) => <option value={type.value} key={type.value}>{type.label}</option>)}</select></label>
              <label className="form-field"><span>نام شرکت یا نمایشگاه</span><input value={draft.company} onChange={(event) => setDraft({ ...draft, company: event.target.value })} placeholder="اختیاری" maxLength={120} /></label>
              {error && <div className="form-error compact-error" role="alert"><X size={15} /><span>{error}</span></div>}
              <button className="button button-dark settings-add-button" type="button" disabled={saving} onClick={addContact}>
                {saving ? <LoaderCircle size={17} className="spin" /> : <Plus size={17} />} افزودن مخاطب
              </button>
            </div>
          </div>
          <div className="settings-note">
            <h3>چطور استفاده کنیم؟</h3>
            <p>هنگام ثبت خودرو، در بخش «منبع فایل» می‌توانید یک همکار را از همین فهرست انتخاب کنید. مالک خودرو هم در صورت وارد کردن نام یا شماره، به‌صورت خودکار به این فهرست اضافه می‌شود.</p>
          </div>
          <div className="contacts-quick">
            <div><Handshake size={16} /> همکاران</div><strong>{formatNumber(counts.partner)}</strong>
            <div><Building2 size={16} /> مالکان</div><strong>{formatNumber(counts.owner)}</strong>
            <div><Phone size={16} /> شماره‌های ذخیره‌شده</div><strong>{formatNumber(contacts.filter((c) => Boolean(c.phone)).length)}</strong>
          </div>
        </div>
      </div>

      {deleteTarget && (
        <div className="modal-backdrop confirm-backdrop" onMouseDown={() => !deleting && setDeleteTarget(null)}>
          <div className="confirm-modal" role="alertdialog" aria-modal="true" aria-label="تأیید حذف مخاطب" onMouseDown={(event) => event.stopPropagation()}>
            <div className="confirm-icon"><Trash2 size={25} /></div>
            <h2>حذف مخاطب؟</h2>
            <p>آیا از حذف <strong>«{deleteTarget.fullName || deleteTarget.phone || "این مخاطب"}»</strong> مطمئن هستید؟ خودروهای ثبت‌شده با این مخاطب، بدون تغییر باقی می‌مانند.</p>
            <div className="confirm-actions">
              <button type="button" className="button button-outline" disabled={deleting} onClick={() => setDeleteTarget(null)}>انصراف</button>
              <button type="button" className="button button-danger" disabled={deleting} onClick={deleteContact}>{deleting ? "در حال حذف..." : "بله، حذف شود"}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
