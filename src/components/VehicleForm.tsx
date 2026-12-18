"use client";

import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Camera,
  CarFront,
  Check,
  ChevronLeft,
  ClipboardCheck,
  FileText,
  Film,
  Handshake,
  ImagePlus,
  Info,
  LoaderCircle,
  Phone,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  UserRound,
  Video,
  Wallet,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import type { ContactRecord } from "@/lib/contact-data";
import { normalizePhone } from "@/lib/contact-data";
import {
  BODY_CONDITIONS,
  COMMON_COLORS,
  FUEL_TYPES,
  formatNumber,
  formatShortPrice,
  GREEN_CARD_STATUSES,
  INSURANCE_TYPES,
  normalizeDigits,
  OWNERSHIP_TYPES,
  STATUS_OPTIONS,
  TRANSMISSIONS,
  type VehicleRecord,
} from "@/lib/vehicle-data";

type FormState = {
  make: string;
  model: string;
  productionYear: string;
  trim: string;
  vin: string;
  exteriorColor: string;
  interiorColor: string;
  mileage: string;
  fuelType: string;
  transmission: string;
  bodyConditions: string[];
  engineHealth: number | null;
  gearboxHealth: number | null;
  suspensionHealth: number | null;
  lastServiceDate: string;
  price: string;
  ownershipType: string;
  insuranceType: string;
  insuranceExpiry: string;
  greenCardStatus: string;
  description: string;
  images: string[];
  videos: string[];
  sourceType: "" | "showroom" | "partner";
  partnerId: string;
  ownerName: string;
  ownerPhone: string;
  status: string;
};

type Props = {
  vehicle: VehicleRecord | null;
  brands: { id: number; name: string; nameEn: string }[];
  contacts: ContactRecord[];
  onContactsChange: (contacts: ContactRecord[]) => void;
  onCancel: () => void;
  onSaved: (vehicle: VehicleRecord, ownerContact?: ContactRecord | null) => void;
  notify: (message: string, type?: "success" | "error") => void;
};

const emptyForm: FormState = {
  make: "",
  model: "",
  productionYear: "",
  trim: "",
  vin: "",
  exteriorColor: "",
  interiorColor: "",
  mileage: "",
  fuelType: "",
  transmission: "",
  bodyConditions: [],
  engineHealth: null,
  gearboxHealth: null,
  suspensionHealth: null,
  lastServiceDate: "",
  price: "",
  ownershipType: "",
  insuranceType: "",
  insuranceExpiry: "",
  greenCardStatus: "",
  description: "",
  images: [],
  videos: [],
  sourceType: "",
  partnerId: "",
  ownerName: "",
  ownerPhone: "",
  status: "available",
};

function stateFromVehicle(vehicle: VehicleRecord): FormState {
  return {
    make: vehicle.make,
    model: vehicle.model,
    productionYear: vehicle.productionYear !== null ? String(vehicle.productionYear) : "",
    trim: vehicle.trim,
    vin: vehicle.vin ?? "",
    exteriorColor: vehicle.exteriorColor,
    interiorColor: vehicle.interiorColor,
    mileage: vehicle.mileage !== null ? String(vehicle.mileage) : "",
    fuelType: vehicle.fuelType,
    transmission: vehicle.transmission,
    bodyConditions: vehicle.bodyConditions,
    engineHealth: vehicle.engineHealth,
    gearboxHealth: vehicle.gearboxHealth,
    suspensionHealth: vehicle.suspensionHealth,
    lastServiceDate: vehicle.lastServiceDate ?? "",
    price: vehicle.price !== null ? String(vehicle.price) : "",
    ownershipType: vehicle.ownershipType,
    insuranceType: vehicle.insuranceType,
    insuranceExpiry: vehicle.insuranceExpiry ?? "",
    greenCardStatus: vehicle.greenCardStatus,
    description: vehicle.description,
    images: vehicle.images,
    videos: vehicle.videos ?? [],
    sourceType: (vehicle.sourceType === "partner" || vehicle.sourceType === "showroom" ? vehicle.sourceType : "") as FormState["sourceType"],
    partnerId: vehicle.partnerId ? String(vehicle.partnerId) : "",
    ownerName: vehicle.ownerName ?? "",
    ownerPhone: vehicle.ownerPhone ?? "",
    status: vehicle.status,
  };
}

const steps = [
  { label: "مشخصات خودرو", helper: "هویت و ویژگی‌های ظاهری", icon: CarFront },
  { label: "وضعیت و سلامت", helper: "کارکرد و بررسی فنی", icon: ClipboardCheck },
  { label: "فروش، مالک و رسانه", helper: "قیمت، مدارک، مالک و فایل‌ها", icon: Wallet },
];

function HealthRating({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  const labels = ["", "نیاز به تعمیر", "نیاز به بررسی", "متوسط", "خوب", "عالی"];
  return (
    <div className="health-rating">
      <div className="health-rating-head">
        <span>{label}</span>
        <span className={`health-rating-label ${value !== null && value <= 2 ? "health-low" : ""}`}>
          {value !== null ? labels[value] : "ثبت نشده"}
        </span>
      </div>
      <div className="health-stars" role="group" aria-label={`امتیاز ${label}`}>
        {[1, 2, 3, 4, 5].map((score) => (
          <button
            key={score}
            type="button"
            className={value !== null && score <= value ? "star-button active" : "star-button"}
            aria-label={`${formatNumber(score)} از ۵`}
            aria-pressed={score === value}
            onClick={() => onChange(score === value ? null : score)}
          >
            <Star size={21} fill={value !== null && score <= value ? "currentColor" : "none"} strokeWidth={1.8} />
          </button>
        ))}
        <span className="health-score" dir="ltr">
          {value !== null ? `${formatNumber(value)} / ${formatNumber(5)}` : "—"}
        </span>
      </div>
    </div>
  );
}

export default function VehicleForm({ vehicle, brands, contacts, onContactsChange, onCancel, onSaved, notify }: Props) {
  const [form, setForm] = useState<FormState>(() => vehicle ? stateFromVehicle(vehicle) : { ...emptyForm });
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [customBrand, setCustomBrand] = useState(false);
  const [addingPartner, setAddingPartner] = useState(false);
  const [partnerName, setPartnerName] = useState("");
  const [partnerPhone, setPartnerPhone] = useState("");
  const [partnerSaving, setPartnerSaving] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const brandIsCustom = form.make.trim() !== "" && !brands.some((brand) => brand.name === form.make.trim());
  const uploading = uploadingImage || uploadingVideo;

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
    if (error) setError("");
  }

  function toggleCondition(condition: string) {
    const selected = form.bodyConditions.includes(condition);
    if (condition === "بی‌رنگ") {
      update("bodyConditions", selected ? [] : ["بی‌رنگ"]);
      return;
    }
    const withoutClean = form.bodyConditions.filter((item) => item !== "بی‌رنگ");
    update("bodyConditions", selected ? withoutClean.filter((item) => item !== condition) : [...withoutClean, condition]);
  }

  function goToStep(next: number) {
    setError("");
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function uploadFiles(files: File[], kind: "image" | "video") {
    if (!files.length) return;
    const current = kind === "image" ? form.images : form.videos;
    const max = kind === "image" ? 8 : 4;
    const room = max - current.length;
    if (room <= 0) {
      notify(`حداکثر ${formatNumber(max)} ${kind === "image" ? "تصویر" : "ویدیو"} می‌توانید برای هر خودرو ثبت کنید.`, "error");
      return;
    }
    if (files.length > room) notify(`فقط ${formatNumber(room)} فایل دیگر قابل افزودن است.`, "error");
    if (kind === "image") setUploadingImage(true); else setUploadingVideo(true);
    const added: string[] = [];
    try {
      for (const file of files.slice(0, room)) {
        const isVideo = file.type.startsWith("video/");
        const allowed = kind === "image"
          ? ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)
          : ["video/mp4", "video/webm", "video/quicktime", "video/x-m4v", "video/ogg"].includes(file.type);
        if (!allowed) throw new Error(kind === "image" ? "فرمت تصویر باید JPG، PNG، WEBP یا GIF باشد." : "فرمت ویدیو باید MP4، WEBM یا MOV باشد.");
        const limit = isVideo ? 30 * 1024 * 1024 : 5 * 1024 * 1024;
        if (file.size > limit) throw new Error(isVideo ? "حجم هر ویدیو باید کمتر از ۳۰ مگابایت باشد." : "حجم هر تصویر باید کمتر از ۵ مگابایت باشد.");
        const body = new FormData();
        body.append("file", file);
        const response = await fetch("/api/uploads", { method: "POST", body });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "آپلود فایل انجام نشد.");
        added.push(result.url);
      }
      if (added.length) notify(`${formatNumber(added.length)} ${kind === "image" ? "تصویر" : "ویدیو"} با موفقیت آپلود شد.`);
    } catch (issue) {
      notify(issue instanceof Error ? issue.message : "آپلود فایل انجام نشد.", "error");
    } finally {
      if (added.length) {
        setForm((previous) => ({
          ...previous,
          images: kind === "image" ? [...previous.images, ...added] : previous.images,
          videos: kind === "video" ? [...previous.videos, ...added] : previous.videos,
        }));
      }
      if (kind === "image") {
        setUploadingImage(false);
        if (imageInputRef.current) imageInputRef.current.value = "";
      } else {
        setUploadingVideo(false);
        if (videoInputRef.current) videoInputRef.current.value = "";
      }
    }
  }

  async function addPartner() {
    const phone = normalizePhone(partnerPhone);
    setPartnerSaving(true);
    setError("");
    try {
      const response = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: partnerName.trim(), phone, contactType: "partner" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "افزودن همکار انجام نشد.");
      onContactsChange([...contacts, result.contact as ContactRecord]);
      setForm((previous) => ({ ...previous, partnerId: String(result.contact.id), sourceType: "partner" }));
      setPartnerName("");
      setPartnerPhone("");
      setAddingPartner(false);
      notify(`همکار ${result.contact.fullName ? `«${result.contact.fullName}» ` : ""}به مخاطبان اضافه شد.`);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "افزودن همکار انجام نشد.");
    } finally {
      setPartnerSaving(false);
    }
  }

  async function submit() {
    setSaving(true);
    setError("");
    try {
      const yearClean = normalizeDigits(form.productionYear).replace(/[,٬،\s]/g, "").trim();
      const mileageClean = normalizeDigits(form.mileage).replace(/[,٬،\s]/g, "").trim();
      const priceClean = normalizeDigits(form.price).replace(/[,٬،\s]/g, "").trim();
      const payload = {
        ...form,
        productionYear: yearClean ? Number(yearClean) : null,
        vin: normalizeDigits(form.vin).trim().toUpperCase() || null,
        mileage: mileageClean ? Number(mileageClean) : null,
        price: priceClean ? Number(priceClean) : null,
        lastServiceDate: form.lastServiceDate || null,
        insuranceExpiry: form.insuranceExpiry || null,
        ownerName: form.ownerName.trim(),
        ownerPhone: normalizePhone(form.ownerPhone),
        partnerId: form.sourceType === "partner" && form.partnerId ? Number(form.partnerId) : null,
      };
      const response = await fetch(vehicle ? `/api/vehicles/${vehicle.id}` : "/api/vehicles", {
        method: vehicle ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "ذخیره خودرو انجام نشد.");
      onSaved(result.vehicle as VehicleRecord, (result.ownerContact as ContactRecord | null) ?? null);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "ذخیره خودرو انجام نشد.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  }

  const modelTitle = [form.make, form.model].filter(Boolean).join(" ") || "خودروی جدید";
  const priceClean = normalizeDigits(form.price).replace(/[,٬،\s]/g, "").trim();
  const priceValue = priceClean ? Number(priceClean) : NaN;
  const previewMedia = form.images[0] ?? form.videos[0] ?? "";

  return (
    <div className="form-page">
      <div className="page-heading form-page-heading">
        <div>
          <div className="eyebrow">مدیریت خودروها <ChevronLeft size={14} /> {vehicle ? "ویرایش خودرو" : "ثبت خودروی جدید"}</div>
          <h1>{vehicle ? "ویرایش مشخصات خودرو" : "ثبت خودروی جدید"}</h1>
          <p>هیچ فیلدی اجباری نیست؛ هر بخش را که مایل بودید تکمیل و در هر مرحله ذخیره کنید.</p>
        </div>
        <button className="button button-outline heading-back" type="button" onClick={onCancel}>
          <X size={17} /> انصراف
        </button>
      </div>

      <div className="form-layout">
        <div className="form-main">
          <div className="stepper" aria-label="مراحل ثبت خودرو">
            {steps.map((item, index) => {
              const Icon = item.icon;
              return (
                <button key={item.label} type="button" className={`stepper-item ${step === index ? "current" : ""} ${step > index ? "completed" : ""}`} onClick={() => goToStep(index)}>
                  <span className="stepper-icon">{step > index ? <Check size={19} /> : <Icon size={19} strokeWidth={1.9} />}</span>
                  <span className="stepper-text"><strong>{item.label}</strong><small>{item.helper}</small></span>
                </button>
              );
            })}
          </div>

          {error && <div className="form-error" role="alert"><Info size={18} /> <span>{error}</span><button type="button" aria-label="بستن خطا" onClick={() => setError("")}><X size={16} /></button></div>}

          <div className="form-card">
            <div className="form-card-header">
              <div className={`form-section-icon section-icon-${step}`}>
                {step === 0 ? <CarFront size={23} /> : step === 1 ? <ShieldCheck size={23} /> : <Wallet size={23} />}
              </div>
              <div>
                <span className="form-step-number">بخش {formatNumber(step + 1)} از {formatNumber(3)} (همه فیلدها اختیاری)</span>
                <h2>{["اطلاعات پایه و شناسایی خودرو", "اطلاعات فنی و وضعیت سلامت", "اطلاعات تجاری، مالک و فایل‌ها"][step]}</h2>
                <p>{["مشخصات دلخواه خودرو را وارد کنید؛ در صورت ورود شماره شاسی، از ثبت تکراری جلوگیری می‌شود.", "وضعیت فنی و بدنه خودرو را در صورت تمایل ثبت کنید.", "قیمت، مالک، منبع فایل و تصاویر و ویدیوهای خودرو را اضافه کنید."][step]}</p>
              </div>
            </div>

            {step === 0 && (
              <div className="form-fields">
                <div className="form-grid">
                  <label className="form-field"><span>برند خودرو</span><select className="brand-select" value={brandIsCustom || customBrand ? "__other__" : form.make} onChange={(event) => { const value = event.target.value; if (value === "__other__") { setCustomBrand(true); update("make", ""); } else { setCustomBrand(false); update("make", value); } }}><option value="">انتخاب برند خودرو...</option>{brands.map((brand) => <option value={brand.name} key={brand.id}>{brand.name}{brand.nameEn ? ` — ${brand.nameEn}` : ""}</option>)}{(brandIsCustom || customBrand) && form.make.trim() && <option value="__other__">{form.make.trim()} (برند دلخواه)</option>}<option value="__other__">سایر برندها...</option></select>{brands.length === 0 && <small className="field-help">فهرست برندها خالی است؛ می‌توانید از بخش «تنظیمات برندها» برند اضافه کنید.</small>}</label>{(customBrand || brandIsCustom) && <label className="form-field"><span>نام برند دلخواه</span><input value={form.make} onChange={(event) => update("make", event.target.value)} placeholder="نام برند را وارد کنید" maxLength={100} /><small className="field-help">این برند هنوز در تنظیمات ثبت نشده است.</small></label>}
                  <label className="form-field"><span>مدل خودرو</span><input value={form.model} onChange={(event) => update("model", event.target.value)} placeholder="مثلاً سانتافه، ۲۰۶، S 500" maxLength={100} /></label>
                  <label className="form-field"><span>سال ساخت</span><input value={form.productionYear} onChange={(event) => update("productionYear", event.target.value)} placeholder="مثلاً ۱۴۰۲ یا ۲۰۲۲" inputMode="numeric" maxLength={4} /></label>
                  <label className="form-field"><span>تیپ / کلاس</span><input value={form.trim} onChange={(event) => update("trim", event.target.value)} placeholder="مثلاً فول آپشن، GLX، Long" maxLength={120} /></label>
                  <label className="form-field form-field-full"><span>شماره شاسی (VIN)</span><input className="vin-input" dir="ltr" value={form.vin} onChange={(event) => update("vin", event.target.value.toUpperCase())} placeholder="اختیاری — در صورت ثبت، یکتا بررسی می‌شود" maxLength={32} autoCapitalize="characters" /><small className="field-help"><Info size={14} /> اختیاری است؛ اگر وارد شود برای جلوگیری از ثبت تکراری خودرو بررسی می‌شود.</small></label>
                  <label className="form-field"><span>رنگ بدنه</span><input value={form.exteriorColor} onChange={(event) => update("exteriorColor", event.target.value)} list="exterior-colors" placeholder="مثلاً سفید" maxLength={80} /><datalist id="exterior-colors">{COMMON_COLORS.map((item) => <option value={item} key={item} />)}</datalist></label>
                  <label className="form-field"><span>رنگ تودوزی</span><input value={form.interiorColor} onChange={(event) => update("interiorColor", event.target.value)} list="interior-colors" placeholder="مثلاً مشکی" maxLength={80} /><datalist id="interior-colors">{COMMON_COLORS.map((item) => <option value={item} key={item} />)}</datalist></label>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="form-fields">
                <div className="form-grid">
                  <label className="form-field"><span>کارکرد خودرو (کیلومتر)</span><div className="input-suffix"><input value={form.mileage} onChange={(event) => update("mileage", event.target.value)} placeholder="مثلاً ۴۵۰۰۰" inputMode="numeric" /><span>کیلومتر</span></div></label>
                  <label className="form-field"><span>نوع سوخت</span><select value={form.fuelType} onChange={(event) => update("fuelType", event.target.value)}><option value="">انتخاب نشده</option>{FUEL_TYPES.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
                  <label className="form-field"><span>نوع گیربکس</span><select value={form.transmission} onChange={(event) => update("transmission", event.target.value)}><option value="">انتخاب نشده</option>{TRANSMISSIONS.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
                  <label className="form-field"><span>تاریخ آخرین سرویس دوره‌ای</span><input className="date-input" type="date" value={form.lastServiceDate} onChange={(event) => update("lastServiceDate", event.target.value)} /></label>
                </div>
                <div className="form-divider" />
                <div className="field-group-heading"><h3>وضعیت بدنه</h3><p>اختیاری است؛ می‌توانید یک یا چند مورد را انتخاب کنید.</p></div>
                <div className="condition-options">
                  {BODY_CONDITIONS.map((condition) => <button key={condition} type="button" className={`condition-chip ${form.bodyConditions.includes(condition) ? "selected" : ""}`} onClick={() => toggleCondition(condition)}><span className="condition-check">{form.bodyConditions.includes(condition) && <Check size={13} strokeWidth={3} />}</span>{condition}</button>)}
                </div>
                <div className="form-divider" />
                <div className="field-group-heading"><h3>امتیاز سلامت فنی</h3><p>اختیاری است؛ برای حذف امتیاز دوباره روی همان ستاره کلیک کنید.</p></div>
                <div className="health-grid">
                  <HealthRating label="موتور" value={form.engineHealth} onChange={(value) => update("engineHealth", value)} />
                  <HealthRating label="گیربکس" value={form.gearboxHealth} onChange={(value) => update("gearboxHealth", value)} />
                  <HealthRating label="جلوبندی" value={form.suspensionHealth} onChange={(value) => update("suspensionHealth", value)} />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="form-fields">
                <div className="form-grid">
                  <label className="form-field form-field-full"><span>قیمت پیشنهادی فروش</span><div className="input-suffix"><input value={form.price} onChange={(event) => update("price", event.target.value)} placeholder="مثلاً ۳۵۰۰۰۰۰۰۰۰ (اختیاری)" inputMode="numeric" /><span>تومان</span></div>{Number.isFinite(priceValue) && priceValue >= 0 && <small className="field-help">{formatNumber(priceValue)} تومان</small>}</label>
                  <label className="form-field"><span>نوع مالکیت</span><select value={form.ownershipType} onChange={(event) => update("ownershipType", event.target.value)}><option value="">انتخاب نشده</option>{OWNERSHIP_TYPES.map((item) => <option key={item}>{item}</option>)}</select></label>
                  <label className="form-field"><span>وضعیت فروش</span><select value={form.status} onChange={(event) => update("status", event.target.value)}>{STATUS_OPTIONS.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label>
                  <label className="form-field"><span>نوع بیمه</span><select value={form.insuranceType} onChange={(event) => update("insuranceType", event.target.value)}><option value="">انتخاب نشده</option>{INSURANCE_TYPES.map((item) => <option key={item}>{item}</option>)}</select></label>
                  <label className="form-field"><span>تاریخ انقضای بیمه</span><input className="date-input" type="date" value={form.insuranceExpiry} onChange={(event) => update("insuranceExpiry", event.target.value)} /></label>
                  <label className="form-field form-field-full"><span>وضعیت برگ سبز</span><select value={form.greenCardStatus} onChange={(event) => update("greenCardStatus", event.target.value)}><option value="">انتخاب نشده</option>{GREEN_CARD_STATUSES.map((item) => <option key={item}>{item}</option>)}</select></label>
                  <label className="form-field form-field-full"><span>توضیحات تکمیلی و آپشن‌ها</span><textarea value={form.description} onChange={(event) => update("description", event.target.value)} placeholder="مثلاً سانروف، دوربین ۳۶۰ درجه، گرمکن صندلی و سایر توضیحات مهم..." rows={4} maxLength={3000} /><small className="field-help">آپشن‌ها و نکات مهم خودرو را برای اطلاع خریدار بنویسید.</small></label>
                </div>

                <div className="form-divider" />
                <div className="field-group-heading"><h3>مالک خودرو</h3><p>اختیاری است؛ در صورت وارد کردن نام یا شماره، مالک به‌صورت خودکار در بخش مخاطبان ذخیره می‌شود.</p></div>
                <div className="form-grid">
                  <label className="form-field"><span>نام و نام خانوادگی مالک</span><input value={form.ownerName} onChange={(event) => update("ownerName", event.target.value)} placeholder="مثلاً علی رضایی" maxLength={120} /></label>
                  <label className="form-field"><span>شماره تماس مالک</span><input className="phone-input" dir="ltr" value={form.ownerPhone} onChange={(event) => update("ownerPhone", event.target.value)} placeholder="09121234567" inputMode="tel" maxLength={20} /><small className="field-help"><UserRound size={14} /> در صورت تکمیل، در فهرست مخاطبان ذخیره می‌شود.</small></label>
                </div>

                <div className="form-divider" />
                <div className="field-group-heading"><h3>منبع فایل</h3><p>اختیاری است؛ مشخص کنید خودرو از نمایشگاه خودتان ثبت شده یا از سوی یک همکار.</p></div>
                <div className="source-options">
                  <button type="button" className={`source-option ${form.sourceType === "showroom" ? "selected" : ""}`} onClick={() => update("sourceType", form.sourceType === "showroom" ? "" : "showroom")}><span className="source-option-icon"><Building2 size={21} /></span><span><strong>نمایشگاه خودم</strong><small>خودرو متعلق به موجودی نمایشگاه شماست</small></span><span className="source-radio">{form.sourceType === "showroom" && <Check size={13} strokeWidth={3} />}</span></button>
                  <button type="button" className={`source-option ${form.sourceType === "partner" ? "selected" : ""}`} onClick={() => update("sourceType", form.sourceType === "partner" ? "" : "partner")}><span className="source-option-icon"><Handshake size={21} /></span><span><strong>همکار</strong><small>خودرو از سوی یکی از همکاران ثبت شده است</small></span><span className="source-radio">{form.sourceType === "partner" && <Check size={13} strokeWidth={3} />}</span></button>
                </div>
                {form.sourceType === "partner" && (
                  <div className="partner-panel">
                    <div className="partner-select-row">
                      <label className="form-field form-field-full"><span>انتخاب همکار از مخاطبان</span><select value={form.partnerId} onChange={(event) => update("partnerId", event.target.value)}><option value="">انتخاب همکار (اختیاری)...</option>{contacts.map((contact) => <option value={String(contact.id)} key={contact.id}>{[contact.fullName, contact.phone].filter(Boolean).join(" — ") || `مخاطب #${formatNumber(contact.id)}`}</option>)}</select>{contacts.length === 0 && <small className="field-help">هنوز مخاطبی ثبت نشده است؛ از دکمه کنار همکار جدید اضافه کنید.</small>}</label>
                      <button type="button" className="button button-outline add-partner-button" onClick={() => setAddingPartner(!addingPartner)}><Plus size={16} /> افزودن همکار</button>
                    </div>
                    {addingPartner && (
                      <div className="partner-add-box">
                        <label className="form-field"><span>نام همکار</span><input value={partnerName} onChange={(event) => setPartnerName(event.target.value)} placeholder="نام و نام خانوادگی" maxLength={120} /></label>
                        <label className="form-field"><span>شماره تماس</span><input className="phone-input" dir="ltr" value={partnerPhone} onChange={(event) => setPartnerPhone(event.target.value)} placeholder="09121234567" inputMode="tel" maxLength={20} /></label>
                        <button type="button" className="button button-dark partner-save-button" disabled={partnerSaving} onClick={addPartner}>{partnerSaving ? <LoaderCircle size={16} className="spin" /> : <Check size={16} />} ذخیره همکار</button>
                      </div>
                    )}
                  </div>
                )}

                <div className="form-divider" />
                <div className="field-group-heading image-group-heading"><div><h3>تصاویر خودرو</h3><p>اولین تصویر به‌عنوان تصویر اصلی خودرو نمایش داده می‌شود.</p></div><span>{formatNumber(form.images.length)} از {formatNumber(8)} تصویر</span></div>
                <input ref={imageInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={(event) => uploadFiles(Array.from(event.target.files ?? []), "image")} />
                <div className={`upload-zone ${dragging ? "dragging" : ""}`} role="button" tabIndex={0} onClick={() => imageInputRef.current?.click()} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); imageInputRef.current?.click(); } }} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); uploadFiles(Array.from(event.dataTransfer.files).filter((file) => !file.type.startsWith("video/")), "image"); }}>
                  <span className="upload-icon">{uploadingImage ? <LoaderCircle size={26} className="spin" /> : <ImagePlus size={28} strokeWidth={1.7} />}</span>
                  <strong>{uploadingImage ? "در حال آپلود تصاویر..." : "تصاویر را اینجا رها کنید یا کلیک کنید"}</strong>
                  <span>فرمت‌های JPG، PNG، WEBP یا GIF · حداکثر ۵ مگابایت برای هر تصویر</span>
                </div>
                {form.images.length > 0 && <div className="uploaded-images">{form.images.map((src, index) => <div className="uploaded-image" key={`${src}-${index}`}><img src={src} alt={`تصویر ${formatNumber(index + 1)} خودرو`} />{index === 0 && <span className="cover-tag">تصویر اصلی</span>}<button type="button" aria-label="حذف تصویر" onClick={(event) => { event.stopPropagation(); update("images", form.images.filter((_, imageIndex) => imageIndex !== index)); }}><Trash2 size={15} /></button></div>)}</div>}

                <div className="form-divider" />
                <div className="field-group-heading image-group-heading"><div><h3>ویدیوهای خودرو</h3><p>برای نمایش بهتر، ویدیوی کوتاه از بدنه و داخل خودرو اضافه کنید.</p></div><span>{formatNumber(form.videos.length)} از {formatNumber(4)} ویدیو</span></div>
                <input ref={videoInputRef} type="file" accept="video/mp4,video/webm,video/quicktime,video/ogg" multiple hidden onChange={(event) => uploadFiles(Array.from(event.target.files ?? []), "video")} />
                <div className="upload-zone video-zone" role="button" tabIndex={0} onClick={() => videoInputRef.current?.click()} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); videoInputRef.current?.click(); } }} onDragOver={(event) => { event.preventDefault(); event.currentTarget.classList.add("dragging"); }} onDragLeave={(event) => event.currentTarget.classList.remove("dragging")} onDrop={(event) => { event.preventDefault(); event.currentTarget.classList.remove("dragging"); uploadFiles(Array.from(event.dataTransfer.files).filter((file) => file.type.startsWith("video/")), "video"); }}>
                  <span className="upload-icon">{uploadingVideo ? <LoaderCircle size={26} className="spin" /> : <Video size={28} strokeWidth={1.7} />}</span>
                  <strong>{uploadingVideo ? "در حال آپلود ویدیوها..." : "ویدیوها را اینجا رها کنید یا کلیک کنید"}</strong>
                  <span>فرمت‌های MP4، WEBM یا MOV · حداکثر ۳۰ مگابایت برای هر ویدیو</span>
                </div>
                {form.videos.length > 0 && <div className="uploaded-images video-list">{form.videos.map((src, index) => <div className="uploaded-image video-thumb" key={`${src}-${index}`}><video src={src} muted playsInline preload="metadata" /><span className="cover-tag video-tag"><Film size={11} /> ویدیو {formatNumber(index + 1)}</span><button type="button" aria-label="حذف ویدیو" onClick={(event) => { event.stopPropagation(); update("videos", form.videos.filter((_, videoIndex) => videoIndex !== index)); }}><Trash2 size={15} /></button></div>)}</div>}
              </div>
            )}
          </div>

          <div className="form-actions">
            <button className="button button-outline" type="button" onClick={step === 0 ? onCancel : () => goToStep(step - 1)}><ArrowRight size={18} /> {step === 0 ? "انصراف" : "بخش قبل"}</button>
            <div className="form-actions-end">
              {step < 2 && <button className="button button-dark" type="button" onClick={() => goToStep(step + 1)}>بخش بعد <ArrowLeft size={18} /></button>}
              <button className="button button-gold" type="button" disabled={saving || uploading} onClick={submit}>{saving ? <LoaderCircle size={18} className="spin" /> : <Check size={19} />} {saving ? "در حال ذخیره..." : vehicle ? "ذخیره تغییرات" : "ثبت خودرو در نمایشگاه"}</button>
            </div>
          </div>
        </div>

        <aside className="form-aside">
          <div className="preview-card">
            <div className="preview-image">
              {previewMedia ? (form.images[0] ? <img src={previewMedia} alt="پیش‌نمایش خودرو" /> : <video src={previewMedia} muted playsInline preload="metadata" />) : <div className="preview-image-empty"><CarFront size={55} strokeWidth={1.2} /><span>پیش‌نمایش رسانه خودرو</span></div>}
            </div>
            <div className="preview-content">
              <div className="preview-kicker"><Camera size={15} /> پیش‌نمایش آگهی خودرو</div>
              <h3>{modelTitle}</h3>
              <p>{[form.trim, form.productionYear ? `مدل ${normalizeDigits(form.productionYear)}` : ""].filter(Boolean).join(" · ") || "مشخصات اختیاری است"}</p>
              <div className="preview-price">{Number.isFinite(priceValue) && priceValue > 0 ? formatShortPrice(priceValue) : "قیمت ثبت نشده"} <small>{Number.isFinite(priceValue) && priceValue > 0 ? "تومان" : ""}</small></div>
              <div className="preview-meta">
                <span><Phone size={13} /> {form.ownerPhone ? normalizePhone(form.ownerPhone) : "شماره مالک ثبت نشده"}</span>
                <span>{form.sourceType === "partner" ? <Handshake size={13} /> : <Building2 size={13} />} {form.sourceType === "partner" ? "منبع: همکار" : form.sourceType === "showroom" ? "منبع: نمایشگاه خودم" : "منبع: ثبت نشده"}</span>
                <span><Video size={13} /> {formatNumber(form.images.length)} تصویر · {formatNumber(form.videos.length)} ویدیو</span>
              </div>
            </div>
          </div>
          <div className="form-tip"><div className="tip-icon"><Info size={19} /></div><h3>ثبت سریع و بدون اجبار</h3><p>هیچ فیلدی در این فرم اجباری نیست. می‌توانید حتی با اطلاعات ناقص خودرو را ثبت کنید و هر زمان خواستید بقیه مشخصات را تکمیل نمایید.</p></div>
          <div className="form-help"><FileText size={18} /><span>اطلاعات شما پس از ثبت، هر زمان قابل ویرایش است.</span></div>
        </aside>
      </div>
    </div>
  );
}
