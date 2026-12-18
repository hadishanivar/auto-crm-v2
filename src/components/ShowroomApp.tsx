"use client";

import {
  Activity,
  ArrowLeft,
  ArrowUpLeft,
  BarChart3,
  Bell,
  CalendarDays,
  CarFront,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  CircleAlert,
  Clock3,
  Download,
  Eye,
  FileCheck2,
  Film,
  Fuel,
  Gauge,
  Grid2X2,
  ImageIcon,
  LayoutDashboard,
  List,
  Menu,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  TrendingUp,
  UserRound,
  Users,
  Video,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import BrandSettings from "@/components/BrandSettings";
import ContactsPanel from "@/components/ContactsPanel";
import VehicleForm from "@/components/VehicleForm";
import type { BrandRecord } from "@/lib/brands";
import type { ContactRecord } from "@/lib/contact-data";
import {
  formatNumber,
  formatPersianDate,
  formatPrice,
  formatShortPrice,
  getHealthLabel,
  getStatusLabel,
  normalizeDigits,
  STATUS_OPTIONS,
  type VehicleRecord,
} from "@/lib/vehicle-data";

type View = "dashboard" | "vehicles" | "form" | "reports" | "contacts" | "settings";
type DisplayMode = "cards" | "table";
type Notification = { message: string; type: "success" | "error" };

const navItems: { id: View; label: string; icon: LucideIcon }[] = [
  { id: "dashboard", label: "داشبورد", icon: LayoutDashboard },
  { id: "vehicles", label: "خودروهای نمایشگاه", icon: CarFront },
  { id: "form", label: "ثبت خودروی جدید", icon: Plus },
  { id: "contacts", label: "مخاطبان", icon: Users },
  { id: "reports", label: "گزارش‌ها و آمار", icon: BarChart3 },
  { id: "settings", label: "تنظیمات برندها", icon: Settings },
];

function getVehicleTitle(vehicle: VehicleRecord): string {
  return [vehicle.make, vehicle.model].filter(Boolean).join(" ") || `خودروی شماره ${formatNumber(vehicle.id)}`;
}

function getVehicleSubtitle(vehicle: VehicleRecord): string {
  return (
    [vehicle.trim, vehicle.productionYear !== null ? `مدل ${formatNumber(vehicle.productionYear)}` : ""]
      .filter(Boolean)
      .join(" · ") || "مشخصات تکمیل نشده"
  );
}

function formatVinMasked(vin: string | null): string {
  if (!vin) return "ثبت نشده";
  return vin.length > 11 ? `${vin.slice(0, 7)}••••${vin.slice(-4)}` : vin;
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge status-${status}`}><span className="status-dot" />{getStatusLabel(status)}</span>;
}

function CarImage({ vehicle, className = "" }: { vehicle: VehicleRecord; className?: string }) {
  const title = getVehicleTitle(vehicle);
  if (vehicle.images[0]) return <img className={className} src={vehicle.images[0]} alt={title} />;
  if (vehicle.videos?.[0]) return <video className={className} src={vehicle.videos[0]} muted playsInline preload="metadata" />;
  return <span className={`car-image-placeholder ${className}`}><CarFront size={28} strokeWidth={1.5} /></span>;
}

function StatCard({ label, value, caption, icon: Icon, tone, onClick }: {
  label: string;
  value: string;
  caption: string;
  icon: LucideIcon;
  tone: string;
  onClick: () => void;
}) {
  return (
    <button className="stat-card" type="button" onClick={onClick}>
      <span className={`stat-icon stat-icon-${tone}`}><Icon size={23} strokeWidth={1.8} /></span>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      <span className="stat-caption">{caption} <ArrowUpLeft size={14} /></span>
    </button>
  );
}

function EmptyState({ message, description = "با تغییر جستجو یا فیلترها، دوباره بررسی کنید.", action }: {
  message: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="table-empty">
      <div className="empty-icon"><CarFront size={29} strokeWidth={1.5} /></div>
      <h3>{message}</h3>
      <p>{description}</p>
      {action && <div className="empty-extra">{action}</div>}
    </div>
  );
}

function VehicleTable({ rows, onView, onEdit, onDelete, emptyMessage = "خودرویی یافت نشد.", emptyDescription }: {
  rows: VehicleRecord[];
  onView: (vehicle: VehicleRecord) => void;
  onEdit: (vehicle: VehicleRecord) => void;
  onDelete: (vehicle: VehicleRecord) => void;
  emptyMessage?: string;
  emptyDescription?: string;
}) {
  if (!rows.length) return <EmptyState message={emptyMessage} description={emptyDescription} />;
  return (
    <div className="table-scroll">
      <table className="vehicle-table">
        <thead><tr><th>خودرو</th><th>شماره شاسی</th><th>کارکرد</th><th>وضعیت</th><th>قیمت پیشنهادی</th><th>عملیات</th></tr></thead>
        <tbody>
          {rows.map((vehicle) => {
            const title = getVehicleTitle(vehicle);
            return (
              <tr key={vehicle.id}>
                <td>
                  <button type="button" className="vehicle-cell" onClick={() => onView(vehicle)}>
                    <span className="vehicle-thumb"><CarImage vehicle={vehicle} /></span>
                    <span className="vehicle-cell-copy"><strong>{title}</strong><small>{getVehicleSubtitle(vehicle)}</small></span>
                  </button>
                </td>
                <td><span className="vin-cell" dir={vehicle.vin ? "ltr" : undefined}>{formatVinMasked(vehicle.vin)}</span></td>
                <td><span className="mileage-cell">{vehicle.mileage !== null ? <>{formatNumber(vehicle.mileage)} <small>کیلومتر</small></> : <small>ثبت نشده</small>}</span></td>
                <td><StatusBadge status={vehicle.status} /></td>
                <td><span className="price-cell">{vehicle.price !== null ? <>{formatNumber(vehicle.price)} <small>تومان</small></> : <small>توافقی / ثبت نشده</small>}</span></td>
                <td><div className="row-actions"><button type="button" title="مشاهده جزئیات" aria-label={`مشاهده ${title}`} onClick={() => onView(vehicle)}><Eye size={17} /></button><button type="button" title="ویرایش خودرو" aria-label={`ویرایش ${title}`} onClick={() => onEdit(vehicle)}><Pencil size={16} /></button><button type="button" className="delete-action" title="حذف خودرو" aria-label={`حذف ${title}`} onClick={() => onDelete(vehicle)}><Trash2 size={16} /></button></div></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function VehicleCards({ rows, onView, onEdit, onDelete, emptyMessage = "خودرویی یافت نشد.", emptyDescription }: {
  rows: VehicleRecord[];
  onView: (vehicle: VehicleRecord) => void;
  onEdit: (vehicle: VehicleRecord) => void;
  onDelete: (vehicle: VehicleRecord) => void;
  emptyMessage?: string;
  emptyDescription?: string;
}) {
  if (!rows.length) return <EmptyState message={emptyMessage} description={emptyDescription} />;
  return (
    <div className="vehicle-card-grid">
      {rows.map((vehicle) => {
        const title = getVehicleTitle(vehicle);
        return (
          <article className="vehicle-card" key={vehicle.id}>
            <button type="button" className="vehicle-card-media" onClick={() => onView(vehicle)} aria-label={`مشاهده ${title}`}>
              <CarImage vehicle={vehicle} />
              <span className="vehicle-card-status"><StatusBadge status={vehicle.status} /></span>
              {(vehicle.images.length > 0 || (vehicle.videos?.length ?? 0) > 0) && <span className="vehicle-card-photos"><ImageIcon size={13} /> {formatNumber(vehicle.images.length)} <Video size={12} /> {formatNumber(vehicle.videos?.length ?? 0)}</span>}
            </button>
            <div className="vehicle-card-body">
              <button type="button" className="vehicle-card-title" onClick={() => onView(vehicle)}>
                <h3>{title}</h3>
                <p>{getVehicleSubtitle(vehicle)}</p>
              </button>
              <div className="vehicle-card-specs">
                <span><Gauge size={14} /> {vehicle.mileage !== null ? `${formatNumber(vehicle.mileage)} کیلومتر` : "کارکرد ثبت نشده"}</span>
                <span><Fuel size={14} /> {vehicle.fuelType || "سوخت ثبت نشده"}</span>
                <span><CarFront size={14} /> {vehicle.transmission || "گیربکس ثبت نشده"}</span>
                <span><Wallet size={14} /> {vehicle.ownershipType || "مالکیت ثبت نشده"}</span>
              </div>
              <div className="vehicle-card-body-bottom">
                <div className="vehicle-card-price">
                  {vehicle.price !== null
                    ? <><strong>{formatNumber(vehicle.price)}</strong><small>تومان</small></>
                    : <strong className="price-unset">توافقی</strong>}
                </div>
                <div className="vehicle-card-actions">
                  <button type="button" title="مشاهده جزئیات" aria-label={`مشاهده ${title}`} onClick={() => onView(vehicle)}><Eye size={17} /></button>
                  <button type="button" title="ویرایش خودرو" aria-label={`ویرایش ${title}`} onClick={() => onEdit(vehicle)}><Pencil size={16} /></button>
                  <button type="button" className="delete-action" title="حذف خودرو" aria-label={`حذف ${title}`} onClick={() => onDelete(vehicle)}><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function DetailItem({ label, value, ltr = false }: { label: string; value: string; ltr?: boolean }) {
  return <div className="detail-item"><span>{label}</span><strong dir={ltr ? "ltr" : undefined}>{value}</strong></div>;
}

function formatHealthText(score: number | null): string {
  return score !== null ? `${getHealthLabel(score)} (${formatNumber(score)} از ۵)` : "ثبت نشده";
}

function VehicleDetails({ vehicle, contacts, onClose, onEdit, onDelete }: {
  vehicle: VehicleRecord;
  contacts: ContactRecord[];
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [activeImage, setActiveImage] = useState(0);
  const title = getVehicleTitle(vehicle);
  const partner = contacts.find((contact) => contact.id === vehicle.partnerId);
  const partnerLabel = partner ? ([partner.fullName, partner.phone].filter(Boolean).join(" — ") || `مخاطب #${formatNumber(partner.id)}`) : "";
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="detail-modal" role="dialog" aria-modal="true" aria-label={`جزئیات ${title}`} onMouseDown={(event) => event.stopPropagation()}>
        <div className="detail-image-area">
          {vehicle.images.length ? <img src={vehicle.images[activeImage]} alt={title} /> : vehicle.videos?.length ? <video className="detail-video-main" src={vehicle.videos[0]} controls preload="metadata" /> : <div className="detail-no-image"><CarFront size={70} strokeWidth={1} /><span>رسانه‌ای ثبت نشده است</span></div>}
          <button type="button" className="modal-close over-image" aria-label="بستن" onClick={onClose}><X size={20} /></button>
          <span className="detail-image-count"><ImageIcon size={15} /> {formatNumber(vehicle.images.length)} تصویر <Video size={14} /> {formatNumber(vehicle.videos?.length ?? 0)} ویدیو</span>
        </div>
        {vehicle.images.length > 1 && <div className="detail-thumbnails">{vehicle.images.map((image, index) => <button key={`${image}-${index}`} type="button" className={index === activeImage ? "active" : ""} onClick={() => setActiveImage(index)}><img src={image} alt={`تصویر ${formatNumber(index + 1)}`} /></button>)}</div>}
        <div className="detail-body">
          <div className="detail-title-row"><div><div className="detail-eyebrow">خودروی شماره {formatNumber(vehicle.id)} <span>·</span> ثبت‌شده در {formatPersianDate(vehicle.createdAt)}</div><h2>{title}</h2><p>{getVehicleSubtitle(vehicle)}</p></div><StatusBadge status={vehicle.status} /></div>
          <div className="detail-price-box"><span>قیمت پیشنهادی فروش</span><strong>{vehicle.price !== null ? formatPrice(vehicle.price) : "توافقی / ثبت نشده"}</strong></div>
          <div className="detail-section"><h3><CarFront size={18} /> هویت خودرو</h3><div className="detail-grid"><DetailItem label="برند" value={vehicle.make || "ثبت نشده"} /><DetailItem label="مدل" value={vehicle.model || "ثبت نشده"} /><DetailItem label="سال ساخت" value={vehicle.productionYear !== null ? formatNumber(vehicle.productionYear) : "ثبت نشده"} /><DetailItem label="تیپ / کلاس" value={vehicle.trim || "ثبت نشده"} /><DetailItem label="رنگ بدنه" value={vehicle.exteriorColor || "ثبت نشده"} /><DetailItem label="رنگ تودوزی" value={vehicle.interiorColor || "ثبت نشده"} /><DetailItem label="شماره شاسی (VIN)" value={vehicle.vin || "ثبت نشده"} ltr={Boolean(vehicle.vin)} /></div></div>
          <div className="detail-section"><h3><Activity size={18} /> وضعیت فنی و سلامت</h3><div className="detail-grid"><DetailItem label="کارکرد" value={vehicle.mileage !== null ? `${formatNumber(vehicle.mileage)} کیلومتر` : "ثبت نشده"} /><DetailItem label="نوع سوخت" value={vehicle.fuelType || "ثبت نشده"} /><DetailItem label="گیربکس" value={vehicle.transmission || "ثبت نشده"} /><DetailItem label="آخرین سرویس" value={formatPersianDate(vehicle.lastServiceDate)} /><DetailItem label="سلامت موتور" value={formatHealthText(vehicle.engineHealth)} /><DetailItem label="سلامت گیربکس" value={formatHealthText(vehicle.gearboxHealth)} /><DetailItem label="سلامت جلوبندی" value={formatHealthText(vehicle.suspensionHealth)} /></div><div className="detail-conditions"><span>وضعیت بدنه</span><div>{vehicle.bodyConditions.length ? vehicle.bodyConditions.map((condition) => <span key={condition}>{condition}</span>) : <span>ثبت نشده</span>}</div></div></div>
          <div className="detail-section"><h3><FileCheck2 size={18} /> اطلاعات فروش و مدارک</h3><div className="detail-grid"><DetailItem label="نوع مالکیت" value={vehicle.ownershipType || "ثبت نشده"} /><DetailItem label="نوع بیمه" value={vehicle.insuranceType || "ثبت نشده"} /><DetailItem label="انقضای بیمه" value={formatPersianDate(vehicle.insuranceExpiry)} /><DetailItem label="وضعیت برگ سبز" value={vehicle.greenCardStatus || "ثبت نشده"} /></div></div>
          <div className="detail-section"><h3><UserRound size={18} /> مالک و منبع فایل</h3><div className="detail-grid"><DetailItem label="نام مالک خودرو" value={vehicle.ownerName || "ثبت نشده"} /><DetailItem label="شماره تماس مالک" value={vehicle.ownerPhone || "ثبت نشده"} ltr={Boolean(vehicle.ownerPhone)} /><DetailItem label="منبع فایل" value={vehicle.sourceType === "partner" ? "همکار" : vehicle.sourceType === "showroom" ? "نمایشگاه خودم" : "ثبت نشده"} /><DetailItem label="همکار معرف" value={vehicle.sourceType === "partner" ? (partnerLabel || "ثبت نشده") : "—"} /></div>{vehicle.description && <div className="detail-description"><span>توضیحات و آپشن‌ها</span><p>{vehicle.description}</p></div>}</div>
          {Boolean(vehicle.videos?.length) && <div className="detail-section"><h3><Film size={18} /> ویدیوهای خودرو</h3><div className="detail-videos">{vehicle.videos.map((src, index) => <div className="detail-video-item" key={`${src}-${index}`}><video src={src} controls preload="metadata" /><span><Video size={13} /> ویدیو {formatNumber(index + 1)}</span></div>)}</div></div>}
        </div>
        <div className="detail-footer"><button type="button" className="button button-outline danger-outline" onClick={onDelete}><Trash2 size={17} /> حذف خودرو</button><button type="button" className="button button-dark" onClick={onEdit}><Pencil size={17} /> ویرایش خودرو</button></div>
      </div>
    </div>
  );
}

export default function ShowroomApp({ initialVehicles, initialBrands, initialContacts }: { initialVehicles: VehicleRecord[]; initialBrands: BrandRecord[]; initialContacts: ContactRecord[] }) {
  const [vehicles, setVehicles] = useState(initialVehicles);
  const [brands, setBrands] = useState<BrandRecord[]>(initialBrands);
  const [contacts, setContacts] = useState<ContactRecord[]>(initialContacts);
  const [view, setView] = useState<View>("dashboard");
  const [editing, setEditing] = useState<VehicleRecord | null>(null);
  const [selected, setSelected] = useState<VehicleRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VehicleRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [brandFilter, setBrandFilter] = useState("all");
  const [fuelFilter, setFuelFilter] = useState("all");
  const [transmissionFilter, setTransmissionFilter] = useState("all");
  const [ownershipFilter, setOwnershipFilter] = useState("all");
  const [yearFrom, setYearFrom] = useState("");
  const [yearTo, setYearTo] = useState("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [displayMode, setDisplayMode] = useState<DisplayMode>("cards");
  const [sortBy, setSortBy] = useState("newest");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toast, setToast] = useState<Notification | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") { setSelected(null); setDeleteTarget(null); setNotificationsOpen(false); setMobileNavOpen(false); }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const notify = (message: string, type: "success" | "error" = "success") => setToast({ message, type });
  const counts = useMemo(() => ({
    all: vehicles.length,
    available: vehicles.filter((vehicle) => vehicle.status === "available").length,
    reserved: vehicles.filter((vehicle) => vehicle.status === "reserved").length,
    sold: vehicles.filter((vehicle) => vehicle.status === "sold").length,
  }), [vehicles]);
  const inventoryValue = vehicles
    .filter((vehicle) => vehicle.status !== "sold" && vehicle.price !== null)
    .reduce((sum, vehicle) => sum + (vehicle.price ?? 0), 0);
  const vehicleBrands = useMemo(
    () => [...new Set(vehicles.map((vehicle) => vehicle.make).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fa")),
    [vehicles],
  );
  const currentDate = new Date();
  const expiringInsurance = vehicles.filter((vehicle) => {
    if (!vehicle.insuranceExpiry || vehicle.status === "sold") return false;
    const days = (new Date(`${vehicle.insuranceExpiry}T12:00:00`).getTime() - currentDate.getTime()) / 86_400_000;
    return days >= 0 && days <= 60;
  });

  const vehiclesWithMileage = vehicles.filter((vehicle) => vehicle.mileage !== null);
  const averageMileage = vehiclesWithMileage.length
    ? Math.round(vehiclesWithMileage.reduce((sum, vehicle) => sum + (vehicle.mileage ?? 0), 0) / vehiclesWithMileage.length)
    : 0;

  const activeFilterCount = [
    brandFilter !== "all", fuelFilter !== "all", transmissionFilter !== "all", ownershipFilter !== "all",
    Boolean(yearFrom.trim()), Boolean(yearTo.trim()), Boolean(priceMin.trim()), Boolean(priceMax.trim()),
  ].filter(Boolean).length;

  function clearFilters() {
    setBrandFilter("all");
    setFuelFilter("all");
    setTransmissionFilter("all");
    setOwnershipFilter("all");
    setYearFrom("");
    setYearTo("");
    setPriceMin("");
    setPriceMax("");
    setStatusFilter("all");
    setSearch("");
  }

  const filteredVehicles = useMemo(() => {
    const query = normalizeDigits(search).trim().toLowerCase();
    const fromYearStr = normalizeDigits(yearFrom).replace(/\D/g, "");
    const toYearStr = normalizeDigits(yearTo).replace(/\D/g, "");
    const minPriceStr = normalizeDigits(priceMin).replace(/\D/g, "");
    const maxPriceStr = normalizeDigits(priceMax).replace(/\D/g, "");
    const fromYear = fromYearStr ? Number(fromYearStr) : null;
    const toYear = toYearStr ? Number(toYearStr) : null;
    const minPrice = minPriceStr ? Number(minPriceStr) * 1_000_000 : null;
    const maxPrice = maxPriceStr ? Number(maxPriceStr) * 1_000_000 : null;

    return vehicles.filter((vehicle) => {
      const haystack = normalizeDigits(
        `${vehicle.make} ${vehicle.model} ${vehicle.trim} ${vehicle.vin ?? ""} ${vehicle.productionYear ?? ""} ${vehicle.exteriorColor} ${vehicle.ownerName} ${vehicle.ownerPhone}`,
      ).toLowerCase();
      return (!query || haystack.includes(query))
        && (statusFilter === "all" || vehicle.status === statusFilter)
        && (brandFilter === "all" || vehicle.make === brandFilter)
        && (fuelFilter === "all" || vehicle.fuelType === fuelFilter)
        && (transmissionFilter === "all" || vehicle.transmission === transmissionFilter)
        && (ownershipFilter === "all" || vehicle.ownershipType === ownershipFilter)
        && (fromYear === null || (vehicle.productionYear !== null && vehicle.productionYear >= fromYear))
        && (toYear === null || (vehicle.productionYear !== null && vehicle.productionYear <= toYear))
        && (minPrice === null || (vehicle.price !== null && vehicle.price >= minPrice))
        && (maxPrice === null || (vehicle.price !== null && vehicle.price <= maxPrice));
    }).sort((a, b) => {
      if (sortBy === "price-high") return (b.price ?? -1) - (a.price ?? -1);
      if (sortBy === "price-low") return (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER);
      if (sortBy === "mileage-low") return (a.mileage ?? Number.MAX_SAFE_INTEGER) - (b.mileage ?? Number.MAX_SAFE_INTEGER);
      if (sortBy === "year-new") return (b.productionYear ?? -1) - (a.productionYear ?? -1);
      if (sortBy === "oldest") return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [vehicles, search, statusFilter, brandFilter, fuelFilter, transmissionFilter, ownershipFilter, yearFrom, yearTo, priceMin, priceMax, sortBy]);

  function navigate(next: View) {
    if (next === "form") setEditing(null);
    setView(next);
    setMobileNavOpen(false);
    setNotificationsOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openEdit(vehicle: VehicleRecord) {
    setEditing(vehicle);
    setSelected(null);
    setView("form");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function onSaved(vehicle: VehicleRecord, ownerContact?: ContactRecord | null) {
    const wasEditing = Boolean(editing);
    setVehicles((previous) => previous.some((item) => item.id === vehicle.id)
      ? previous.map((item) => item.id === vehicle.id ? vehicle : item)
      : [vehicle, ...previous]);
    if (ownerContact) {
      setContacts((previous) => previous.some((item) => item.id === ownerContact.id)
        ? previous.map((item) => item.id === ownerContact.id ? ownerContact : item)
        : [...previous, ownerContact]);
    }
    setEditing(null);
    setView("vehicles");
    notify(`${getVehicleTitle(vehicle)} با موفقیت ${wasEditing ? "ویرایش" : "ثبت"} شد.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteVehicle() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/vehicles/${deleteTarget.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "حذف خودرو انجام نشد.");
      setVehicles((previous) => previous.filter((vehicle) => vehicle.id !== deleteTarget.id));
      setSelected(null);
      setDeleteTarget(null);
      notify("خودرو با موفقیت از نمایشگاه حذف شد.");
    } catch (issue) {
      notify(issue instanceof Error ? issue.message : "حذف خودرو انجام نشد.", "error");
    } finally {
      setDeleting(false);
    }
  }

  function downloadCsv() {
    if (!vehicles.length) { notify("خودرویی برای خروجی گرفتن ثبت نشده است.", "error"); return; }
    const header = ["برند", "مدل", "سال ساخت", "تیپ", "VIN", "رنگ بدنه", "رنگ تودوزی", "کارکرد", "سوخت", "گیربکس", "وضعیت بدنه", "سلامت موتور", "سلامت گیربکس", "سلامت جلوبندی", "آخرین سرویس", "قیمت (تومان)", "مالکیت", "نوع بیمه", "انقضای بیمه", "برگ سبز", "نام مالک", "تلفن مالک", "منبع فایل", "وضعیت فروش", "توضیحات"];
    const safeCell = (value: string | number | null | undefined) => {
      const string = String(value ?? "");
      const safe = /^[=+@-]/.test(string) ? `'${string}` : string;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const rows = vehicles.map((vehicle) => [
      vehicle.make,
      vehicle.model,
      vehicle.productionYear ?? "",
      vehicle.trim,
      vehicle.vin ?? "",
      vehicle.exteriorColor,
      vehicle.interiorColor,
      vehicle.mileage ?? "",
      vehicle.fuelType,
      vehicle.transmission,
      vehicle.bodyConditions.join("، "),
      vehicle.engineHealth ?? "",
      vehicle.gearboxHealth ?? "",
      vehicle.suspensionHealth ?? "",
      vehicle.lastServiceDate ?? "",
      vehicle.price ?? "",
      vehicle.ownershipType,
      vehicle.insuranceType,
      vehicle.insuranceExpiry ?? "",
      vehicle.greenCardStatus,
      vehicle.ownerName,
      vehicle.ownerPhone,
      vehicle.sourceType === "partner" ? "همکار" : vehicle.sourceType === "showroom" ? "نمایشگاه خودم" : "",
      getStatusLabel(vehicle.status),
      vehicle.description,
    ]);
    const csv = "\uFEFF" + [header, ...rows].map((row) => row.map(safeCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `auto-crm-vehicles-${new Date().toISOString().slice(0, 10)}.csv`;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Keep the object URL alive until the browser has started the download.
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    notify("فایل گزارش خودروها دانلود شد.");
  }

  const dateLabel = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  const pageLabel = view === "form" ? (editing ? "ویرایش خودرو" : "ثبت خودرو") : view === "vehicles" ? "خودروهای نمایشگاه" : view === "contacts" ? "مخاطبان" : view === "reports" ? "گزارش‌ها و آمار" : view === "settings" ? "تنظیمات برندها" : "داشبورد";

  return (
    <div className="app-shell" dir="rtl">
      {mobileNavOpen && <button className="mobile-nav-overlay" aria-label="بستن منو" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${mobileNavOpen ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-symbol"><CarFront size={26} strokeWidth={1.8} /></div><div className="brand-copy"><strong>اتو CRM</strong><span>پنل مدیریت نمایشگاه</span></div></div>
        <div className="sidebar-separator" />
        <nav className="sidebar-nav" aria-label="منوی اصلی"><p className="nav-caption">منوی اصلی</p>{navItems.map((item) => { const Icon = item.icon; return <button key={item.id} type="button" onClick={() => navigate(item.id)} className={`nav-link ${view === item.id ? "active" : ""}`}><Icon size={20} strokeWidth={1.8} /><span>{item.label}</span>{item.id === "vehicles" && <small>{formatNumber(vehicles.length)}</small>}{item.id === "contacts" && <small>{formatNumber(contacts.length)}</small>}{item.id === "settings" && <small>{formatNumber(brands.length)}</small>}</button>; })}</nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-promo"><div className="promo-icon"><Sparkles size={21} /></div><strong>فروش بهتر، مدیریت آسان‌تر</strong><p>همه اطلاعات خودروهای نمایشگاهتان را یکجا و منظم نگهداری کنید.</p><button type="button" onClick={() => navigate("form")}>ثبت خودروی جدید <ArrowLeft size={15} /></button></div>
        <div className="sidebar-profile"><div className="profile-avatar">ا</div><div><strong>مدیر نمایشگاه</strong><span>حساب مدیریت</span></div><span className="profile-online" /></div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-breadcrumb"><button type="button" className="mobile-menu-button" aria-label="باز کردن منو" onClick={() => setMobileNavOpen(true)}><Menu size={23} /></button><span>پنل مدیریت</span><ChevronLeft size={15} /><strong>{pageLabel}</strong></div>
          <div className="topbar-tools"><label className="global-search"><Search size={18} /><input value={search} onChange={(event) => { setSearch(event.target.value); setView("vehicles"); }} onFocus={() => setView("vehicles")} placeholder="جستجوی خودرو یا شماره شاسی..." aria-label="جستجوی خودرو" /><span className="search-shortcut">جستجو</span></label><span className="topbar-divider" /><div className="notification-anchor"><button type="button" className="icon-button notification-button" title="اعلان‌ها" aria-label="اعلان‌ها" onClick={() => setNotificationsOpen(!notificationsOpen)}><Bell size={20} strokeWidth={1.8} />{(counts.reserved > 0 || expiringInsurance.length > 0) && <span className="notification-dot" />}</button>{notificationsOpen && <div className="notification-popover"><div className="popover-heading"><strong>اعلان‌ها</strong><span>{formatNumber(Number(counts.reserved > 0) + Number(expiringInsurance.length > 0))} مورد</span></div>{counts.reserved > 0 && <button type="button" onClick={() => { setStatusFilter("reserved"); navigate("vehicles"); }}><span className="popover-icon amber"><Clock3 size={17} /></span><span><strong>{formatNumber(counts.reserved)} خودروی رزرو شده</strong><small>برای مشاهده روی این اعلان کلیک کنید</small></span></button>}{expiringInsurance.length > 0 && <button type="button" onClick={() => navigate("vehicles")}><span className="popover-icon blue"><ShieldCheck size={17} /></span><span><strong>بیمه {formatNumber(expiringInsurance.length)} خودرو در حال انقضاست</strong><small>تا ۶۰ روز آینده</small></span></button>}{counts.reserved === 0 && expiringInsurance.length === 0 && <p className="no-notification">اعلان جدیدی ندارید.</p>}</div>}</div><div className="topbar-avatar" title="مدیر نمایشگاه">ا</div></div>
        </header>

        <div className="page-content">
          {view === "dashboard" && <>
            <div className="page-heading dashboard-heading"><div><div className="eyebrow">نمای کلی نمایشگاه</div><h1>داشبورد</h1><p>آمار و اطلاعات واقعی خودروهای ثبت‌شده در نمایشگاه شما.</p></div><div className="date-pill"><CalendarDays size={17} /> {dateLabel}</div></div>
            <section className="hero-banner"><div className="hero-copy"><span className="hero-kicker"><span className="hero-kicker-line" /> مدیریت هوشمند نمایشگاه</span><h2>خودروهای شما،<br /><em>همیشه یک قدم جلوتر.</em></h2><p>از ثبت مشخصات تا مدیریت فروش، همه‌چیز اینجاست.</p><button type="button" className="button button-gold hero-button" onClick={() => navigate("form")}>ثبت خودروی جدید <ArrowLeft size={18} /></button></div><div className="hero-decoration" aria-hidden="true"><CarFront size={76} strokeWidth={1.1} /><span>AUTO CRM</span><span>مدیریت منظم نمایشگاه</span></div></section>
            <div className="stats-grid"><StatCard label="کل خودروها" value={formatNumber(counts.all)} caption="خودروی ثبت‌شده" icon={CarFront} tone="blue" onClick={() => { setStatusFilter("all"); navigate("vehicles"); }} /><StatCard label="آماده فروش" value={formatNumber(counts.available)} caption="خودروی فعال" icon={CheckCircle2} tone="green" onClick={() => { setStatusFilter("available"); navigate("vehicles"); }} /><StatCard label="رزرو شده" value={formatNumber(counts.reserved)} caption="در انتظار فروش" icon={Clock3} tone="amber" onClick={() => { setStatusFilter("reserved"); navigate("vehicles"); }} /><StatCard label="ارزش موجودی" value={formatShortPrice(inventoryValue)} caption="تومان · بدون فروخته‌شده‌ها" icon={Wallet} tone="purple" onClick={() => navigate("reports")} /></div>
            <section className="dashboard-inventory"><div className="section-heading"><div><h2>آخرین خودروهای ثبت‌شده</h2><p>جدیدترین خودروهای واقعی ثبت‌شده در نمایشگاه</p></div><button type="button" className="text-link" onClick={() => { setStatusFilter("all"); navigate("vehicles"); }}>مشاهده همه خودروها <ArrowLeft size={17} /></button></div><div className="table-card"><VehicleTable rows={[...vehicles].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5)} onView={setSelected} onEdit={openEdit} onDelete={setDeleteTarget} emptyMessage="هنوز خودرویی ثبت نشده است." emptyDescription="اولین خودروی نمایشگاه خود را ثبت کنید تا آمار و فهرست اینجا نمایش داده شود." />{!vehicles.length && <div className="empty-extra"><button className="button button-dark" type="button" onClick={() => navigate("form")}><Plus size={17} /> ثبت اولین خودرو</button></div>}</div></section>
            <div className="dashboard-bottom"><div className="bottom-insight"><div className="bottom-insight-icon"><TrendingUp size={22} /></div><div><strong>نمایشگاهتان را با داده‌های واقعی مدیریت کنید</strong><p>با ثبت هر خودرو، آمار داشبورد و گزارش‌ها به‌صورت زنده به‌روزرسانی می‌شوند.</p></div><button type="button" onClick={() => navigate("reports")}>مشاهده گزارش‌ها <ArrowLeft size={16} /></button></div></div>
          </>}

          {view === "vehicles" && <>
            <div className="page-heading inventory-heading"><div><div className="eyebrow">مدیریت موجودی</div><h1>خودروهای نمایشگاه</h1><p>فهرست خودروها را مشاهده، جستجو و مدیریت کنید.</p></div><button type="button" className="button button-dark heading-add" onClick={() => navigate("form")}><Plus size={18} /> ثبت خودروی جدید</button></div>
            <div className="inventory-summary"><span className="inventory-summary-icon"><CarFront size={21} /></span><div><strong>{formatNumber(vehicles.length)} خودرو در نمایشگاه شما</strong><p>اطلاعات خودروها همیشه در دسترس و قابل ویرایش است.</p></div><span className="inventory-summary-tail"><CheckCircle2 size={17} /> اطلاعات واقعی پایگاه داده</span></div>
            <div className="inventory-panel">
              <div className="inventory-tabs"><button type="button" className={statusFilter === "all" ? "active" : ""} onClick={() => setStatusFilter("all")}>همه خودروها <span>{formatNumber(counts.all)}</span></button>{STATUS_OPTIONS.map((option) => <button key={option.value} type="button" className={statusFilter === option.value ? "active" : ""} onClick={() => setStatusFilter(option.value)}>{option.label} <span>{formatNumber(counts[option.value])}</span></button>)}</div>
              <div className="inventory-toolbar">
                <label className="inventory-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جستجو بر اساس برند، مدل، رنگ، مالک یا شماره شاسی..." aria-label="جستجوی خودروها" /></label>
                <div className="inventory-filters">
                  <label className="select-wrap"><SlidersHorizontal size={16} /><select value={brandFilter} onChange={(event) => setBrandFilter(event.target.value)} aria-label="فیلتر برند"><option value="all">همه برندها</option>{vehicleBrands.map((brand) => <option key={brand} value={brand}>{brand}</option>)}</select><ChevronDown size={15} /></label>
                  <label className="select-wrap"><select value={fuelFilter} onChange={(event) => setFuelFilter(event.target.value)} aria-label="فیلتر نوع سوخت"><option value="all">همه سوخت‌ها</option>{["بنزینی", "هیبریدی", "دیزلی", "برقی", "دوگانه‌سوز"].map((fuel) => <option key={fuel}>{fuel}</option>)}</select><ChevronDown size={15} /></label>
                  <label className="select-wrap"><select value={transmissionFilter} onChange={(event) => setTransmissionFilter(event.target.value)} aria-label="فیلتر گیربکس"><option value="all">همه گیربکس‌ها</option><option>اتوماتیک</option><option>دستی</option></select><ChevronDown size={15} /></label>
                  <label className="select-wrap"><select value={sortBy} onChange={(event) => setSortBy(event.target.value)} aria-label="مرتب‌سازی"><option value="newest">جدیدترین</option><option value="oldest">قدیمی‌ترین</option><option value="year-new">مدل بالاتر</option><option value="price-high">گران‌ترین</option><option value="price-low">ارزان‌ترین</option><option value="mileage-low">کم‌کارکردترین</option></select><ChevronDown size={15} /></label>
                  <button type="button" className={`filter-more-button ${showAdvanced ? "active" : ""}`} onClick={() => setShowAdvanced(!showAdvanced)}><SlidersHorizontal size={15} /> فیلترهای بیشتر{activeFilterCount > 0 && <span>{formatNumber(activeFilterCount)}</span>}</button>
                  <div className="display-toggle" role="group" aria-label="نوع نمایش">
                    <button type="button" className={displayMode === "cards" ? "active" : ""} title="نمایش کارتی" aria-label="نمایش کارتی" onClick={() => setDisplayMode("cards")}><Grid2X2 size={16} /></button>
                    <button type="button" className={displayMode === "table" ? "active" : ""} title="نمایش جدولی" aria-label="نمایش جدولی" onClick={() => setDisplayMode("table")}><List size={17} /></button>
                  </div>
                </div>
              </div>
              {showAdvanced && (
                <div className="advanced-filters">
                  <label className="form-field"><span>سال ساخت از</span><input value={yearFrom} onChange={(event) => setYearFrom(event.target.value)} placeholder="مثلاً ۱۳۹۵" inputMode="numeric" maxLength={4} /></label>
                  <label className="form-field"><span>سال ساخت تا</span><input value={yearTo} onChange={(event) => setYearTo(event.target.value)} placeholder="مثلاً ۱۴۰۳" inputMode="numeric" maxLength={4} /></label>
                  <label className="form-field"><span>حداقل قیمت (میلیون تومان)</span><input value={priceMin} onChange={(event) => setPriceMin(event.target.value)} placeholder="مثلاً ۵۰۰" inputMode="numeric" /></label>
                  <label className="form-field"><span>حداکثر قیمت (میلیون تومان)</span><input value={priceMax} onChange={(event) => setPriceMax(event.target.value)} placeholder="مثلاً ۵۰۰۰" inputMode="numeric" /></label>
                  <label className="form-field"><span>نوع مالکیت</span><select value={ownershipFilter} onChange={(event) => setOwnershipFilter(event.target.value)}><option value="all">همه مالکیت‌ها</option><option>شخصی</option><option>نمایشگاه</option><option>امانی</option></select></label>
                  <button type="button" className="clear-filters-button" onClick={clearFilters}><X size={15} /> پاک کردن فیلترها</button>
                </div>
              )}
              <div className="inventory-results">نمایش {formatNumber(filteredVehicles.length)} خودرو{activeFilterCount > 0 && <span className="active-filter-note"> · {formatNumber(activeFilterCount)} فیلتر فعال</span>}</div>
              {displayMode === "table"
                ? <VehicleTable rows={filteredVehicles} onView={setSelected} onEdit={openEdit} onDelete={setDeleteTarget} emptyMessage={vehicles.length ? "خودرویی با این مشخصات پیدا نشد." : "هنوز خودرویی ثبت نشده است."} emptyDescription={vehicles.length ? "با تغییر جستجو یا فیلترها، دوباره بررسی کنید." : "اولین خودروی نمایشگاه خود را ثبت کنید تا در این فهرست نمایش داده شود."} />
                : <VehicleCards rows={filteredVehicles} onView={setSelected} onEdit={openEdit} onDelete={setDeleteTarget} emptyMessage={vehicles.length ? "خودرویی با این مشخصات پیدا نشد." : "هنوز خودرویی ثبت نشده است."} emptyDescription={vehicles.length ? "با تغییر جستجو یا فیلترها، دوباره بررسی کنید." : "اولین خودروی نمایشگاه خود را ثبت کنید تا در این فهرست نمایش داده شود."} />}
              {!vehicles.length && <div className="empty-extra"><button className="button button-dark" type="button" onClick={() => navigate("form")}><Plus size={17} /> ثبت اولین خودرو</button></div>}
            </div>
          </>}

          {view === "form" && <VehicleForm key={editing?.id ?? "new"} brands={brands} contacts={contacts} onContactsChange={setContacts} vehicle={editing} onCancel={() => navigate("vehicles")} onSaved={onSaved} notify={notify} />}

          {view === "contacts" && <ContactsPanel contacts={contacts} vehicles={vehicles} onContactsChange={setContacts} notify={notify} />}

          {view === "settings" && <BrandSettings brands={brands} vehicles={vehicles} onBrandsChange={setBrands} notify={notify} />}

          {view === "reports" && <>
            <div className="page-heading reports-heading"><div><div className="eyebrow">تحلیل عملکرد نمایشگاه</div><h1>گزارش‌ها و آمار</h1><p>نگاهی دقیق‌تر به وضعیت موجودی و فروش خودروها.</p></div><button type="button" className="button button-outline export-button" onClick={downloadCsv}><Download size={18} /> خروجی اکسل / CSV</button></div>
            <div className="report-stats"><div className="report-stat"><span className="report-stat-icon gold"><Wallet size={22} /></span><span>ارزش خودروهای موجود</span><strong>{formatShortPrice(inventoryValue)} <small>تومان</small></strong><p>مجموع خودروهای آماده فروش و رزرو شده</p></div><div className="report-stat"><span className="report-stat-icon blue"><Gauge size={22} /></span><span>میانگین کارکرد</span><strong>{formatNumber(averageMileage)} <small>کیلومتر</small></strong><p>بر اساس خودروهای دارای کارکرد ثبت‌شده</p></div><div className="report-stat"><span className="report-stat-icon green"><CheckCircle2 size={22} /></span><span>خودروهای فروخته‌شده</span><strong>{formatNumber(counts.sold)} <small>خودرو</small></strong><p>از مجموع {formatNumber(counts.all)} خودروی ثبت‌شده</p></div></div>
            <div className="reports-grid"><div className="report-panel"><div className="report-panel-heading"><div><h2>خودروها بر اساس برند</h2><p>تعداد خودروهای ثبت‌شده از هر برند</p></div><span className="panel-heading-icon"><BarChart3 size={20} /></span></div>{vehicleBrands.length ? <div className="brand-chart">{vehicleBrands.map((brandName) => { const count = vehicles.filter((vehicle) => vehicle.make === brandName).length; const max = Math.max(...vehicleBrands.map((item) => vehicles.filter((vehicle) => vehicle.make === item).length)); return <div className="chart-row" key={brandName}><span>{brandName}</span><div className="chart-track"><div style={{ width: `${Math.max(9, (count / max) * 100)}%` }} /></div><strong>{formatNumber(count)}</strong></div>; })}</div> : <div className="report-empty">هنوز داده‌ای برای نمایش گزارش وجود ندارد.</div>}</div><div className="report-panel status-panel"><div className="report-panel-heading"><div><h2>وضعیت موجودی</h2><p>توزیع خودروها بر اساس وضعیت فروش</p></div><span className="panel-heading-icon"><Activity size={20} /></span></div><div className="donut-wrap"><div className="donut-chart" style={{ background: counts.all ? `conic-gradient(#C9A46B 0% ${(counts.available / counts.all) * 100}%, #90A4B5 ${(counts.available / counts.all) * 100}% ${((counts.available + counts.reserved) / counts.all) * 100}%, #D8DEE4 ${((counts.available + counts.reserved) / counts.all) * 100}% 100%)` : "#e9edf1" }}><div className="donut-center"><strong>{formatNumber(counts.all)}</strong><span>کل خودروها</span></div></div></div><div className="donut-legend"><div><span className="legend-dot available" />آماده فروش <strong>{formatNumber(counts.available)}</strong></div><div><span className="legend-dot reserved" />رزرو شده <strong>{formatNumber(counts.reserved)}</strong></div><div><span className="legend-dot sold" />فروخته شده <strong>{formatNumber(counts.sold)}</strong></div></div></div></div>
            <div className="report-panel insurance-panel"><div className="report-panel-heading"><div><h2>وضعیت بیمه خودروها</h2><p>خودروهایی که بیمه آن‌ها تا ۶۰ روز آینده منقضی می‌شود</p></div><span className="panel-heading-icon"><ShieldCheck size={20} /></span></div>{expiringInsurance.length ? <div className="insurance-list">{expiringInsurance.map((vehicle) => <button key={vehicle.id} type="button" onClick={() => setSelected(vehicle)}><span className="insurance-car"><CarImage vehicle={vehicle} /></span><span><strong>{getVehicleTitle(vehicle)}</strong><small>{vehicle.insuranceType || "بیمه ثبت نشده"}</small></span><span className="insurance-date">{formatPersianDate(vehicle.insuranceExpiry)}</span><ChevronLeft size={17} /></button>)}</div> : <div className="insurance-good"><CheckCircle2 size={22} /> در حال حاضر بیمه هیچ خودرویی تا ۶۰ روز آینده منقضی نمی‌شود.</div>}</div>
          </>}
        </div>
      </main>

      {selected && <VehicleDetails key={selected.id} vehicle={selected} contacts={contacts} onClose={() => setSelected(null)} onEdit={() => openEdit(selected)} onDelete={() => setDeleteTarget(selected)} />}
      {deleteTarget && <div className="modal-backdrop confirm-backdrop" onMouseDown={() => !deleting && setDeleteTarget(null)}><div className="confirm-modal" role="alertdialog" aria-modal="true" aria-label="تأیید حذف خودرو" onMouseDown={(event) => event.stopPropagation()}><div className="confirm-icon"><Trash2 size={25} /></div><h2>حذف خودرو؟</h2><p>آیا از حذف <strong>{getVehicleTitle(deleteTarget)}</strong> مطمئن هستید؟ این کار قابل بازگشت نیست و فایل‌های آپلودشدهٔ آن نیز حذف می‌شوند.</p><div className="confirm-actions"><button type="button" className="button button-outline" disabled={deleting} onClick={() => setDeleteTarget(null)}>انصراف</button><button type="button" className="button button-danger" disabled={deleting} onClick={deleteVehicle}>{deleting ? "در حال حذف..." : "بله، حذف شود"}</button></div></div></div>}
      {toast && <div className={`toast toast-${toast.type}`} role="status">{toast.type === "success" ? <CheckCircle2 size={20} /> : <CircleAlert size={20} />}<span>{toast.message}</span><button type="button" aria-label="بستن پیام" onClick={() => setToast(null)}><X size={16} /></button></div>}
    </div>
  );
}
