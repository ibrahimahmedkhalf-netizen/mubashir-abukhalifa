import Link from "next/link";
import { Mail, MapPin, MessageSquareWarning, Phone } from "lucide-react";
import { getDataAdapter } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const db = await getDataAdapter().readAll();
  const { settings } = db;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <h1 className="text-3xl font-black">اتصل بنا</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {settings.address?.trim() && (
          <div className="p-6 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-2">
            <MapPin className="w-6 h-6 text-[#D4AF37]" />
            <h2 className="font-extrabold">العنوان</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{settings.address}</p>
          </div>
        )}
        {settings.contactPhone?.trim() && (
          <div className="p-6 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-2">
            <Phone className="w-6 h-6 text-[#D4AF37]" />
            <h2 className="font-extrabold">الهاتف</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300" dir="ltr">
              {settings.contactPhone}
            </p>
          </div>
        )}
        {settings.contactEmail?.trim() && (
          <div className="p-6 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-2">
            <Mail className="w-6 h-6 text-[#D4AF37]" />
            <h2 className="font-extrabold">البريد الإلكتروني</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{settings.contactEmail}</p>
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-[#0A192F] text-white p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <MessageSquareWarning className="w-7 h-7 text-[#F5D061]" />
          <div>
            <h3 className="font-extrabold">هل لديك شكوى أو مقترح أو طلب إعلان؟</h3>
            <p className="text-xs text-slate-300">يمكنك إرسال رسالتك مباشرة إلى لوحة الإدارة.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            href="/complaints"
            className="px-4 py-2.5 rounded-xl bg-[#DC2626] text-white text-xs font-bold"
          >
            الشكاوى والمقترحات
          </Link>
          <Link
            href="/advertise"
            className="px-4 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A192F] text-xs font-extrabold"
          >
            طلب إعلان
          </Link>
        </div>
      </div>
    </div>
  );
}
