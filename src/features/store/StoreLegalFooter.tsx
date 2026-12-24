import { Link } from 'react-router-dom';
import { Lock, ShieldCheck, FileText, Building2 } from 'lucide-react';
import { useLangStore } from '@/hooks/useLang';
import { toLocalizedPath } from '@/lib/langRoutes';
import { COMPANY_LEGAL_INFO } from './config';

export function PaymentCardBadges({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${compact ? '' : 'justify-center sm:justify-start'}`}>
      <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-white border border-taam-blue/15 text-[11px] font-extrabold tracking-wider text-[#1A1F71] shadow-xs">
        VISA
      </span>
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-taam-blue/15 text-[11px] font-bold text-taam-charcoal shadow-xs">
        <span className="inline-flex items-center">
          <span className="w-2.5 h-2.5 rounded-full bg-[#EB001B]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#F79E1B] -ml-1 opacity-90" />
        </span>
        Mastercard
      </span>
      <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-white border border-taam-blue/15 text-[11px] font-extrabold tracking-wider text-[#0099D8] shadow-xs">
        TROY
      </span>
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800">
        <ShieldCheck className="w-3.5 h-3.5" />
        3D Secure
      </span>
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-taam-blue/5 border border-taam-blue/15 text-[11px] font-bold text-taam-blue">
        <Lock className="w-3 h-3" />
        256-Bit SSL
      </span>
    </div>
  );
}

export default function StoreLegalFooter() {
  const { lang } = useLangStore();
  const isEn = lang === 'en';

  const legalLinks = [
    {
      label: isEn ? 'Distance Sales Agreement' : 'Mesafeli Satış Sözleşmesi',
      href: toLocalizedPath('/mesafeli-satis-sozlesmesi', lang),
    },
    {
      label: isEn ? 'Pre-Information Form' : 'Ön Bilgilendirme Formu',
      href: toLocalizedPath('/on-bilgilendirme-formu', lang),
    },
    {
      label: isEn ? 'Cancellation, Return & Delivery' : 'İptal, İade ve Teslimat Koşulları',
      href: toLocalizedPath('/iptal-ve-iade-kosullari', lang),
    },
    {
      label: isEn ? 'Privacy & KVKK Policy' : 'Gizlilik ve KVKK Politikası',
      href: toLocalizedPath('/gizlilik-ve-kvkk', lang),
    },
    {
      label: isEn ? 'Order Tracking' : 'Sipariş Takip',
      href: toLocalizedPath('/siparis-takip', lang),
    },
  ];

  return (
    <section className="mt-14 border-t border-taam-blue/15 bg-white">
      <div className="container-taam py-10 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 pb-6 border-b border-taam-blue/10">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-taam-blue/70">
              <FileText className="w-4 h-4 text-taam-red" />
              <span>{isEn ? 'Store Policies & Contracts' : 'Alışveriş Sözleşmeleri ve Politikalar'}</span>
            </div>
            <nav aria-label="Mağaza yasal sözleşmeleri" className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
              {legalLinks.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  className="text-xs sm:text-sm font-semibold text-taam-blue hover:text-taam-red underline underline-offset-4 transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-taam-blue/60">
              {isEn ? 'Secure Online Payment' : 'Güvenli Ödeme Altyapısı'}
            </p>
            <PaymentCardBadges compact />
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 text-xs text-taam-blue/70">
          <div className="flex items-start gap-2.5">
            <Building2 className="w-4 h-4 text-taam-blue shrink-0 mt-0.5" />
            <div className="space-y-0.5 leading-relaxed">
              <p className="font-bold text-taam-blue">{COMPANY_LEGAL_INFO.tradeName}</p>
              <p>{COMPANY_LEGAL_INFO.address}</p>
              <p>
                Vergi Dairesi: {COMPANY_LEGAL_INFO.taxOffice} • VKN: {COMPANY_LEGAL_INFO.taxNumber} • MERSİS:{' '}
                {COMPANY_LEGAL_INFO.mersis} • Ticaret Sicil No: {COMPANY_LEGAL_INFO.tradeRegistryNo} (İTO)
              </p>
            </div>
          </div>
          <div className="text-xs text-taam-blue/70 space-y-0.5 md:text-right shrink-0">
            <p>
              Müşteri Hizmetleri:{' '}
              <a href="tel:+905393891537" className="font-bold text-taam-blue hover:text-taam-red">
                {COMPANY_LEGAL_INFO.phone}
              </a>
            </p>
            <p>
              E-posta:{' '}
              <a href={`mailto:${COMPANY_LEGAL_INFO.email}`} className="font-bold text-taam-blue hover:text-taam-red">
                {COMPANY_LEGAL_INFO.email}
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
