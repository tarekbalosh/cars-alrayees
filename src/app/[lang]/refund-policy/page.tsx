import type { Metadata } from 'next';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n';
import { legalConfig } from '@/config/legal';
import {
  getCompanySettings,
  resolveLegalCompanyFromSettings,
  type ResolvedLegalCompany,
} from '@/lib/company-settings';
import {
  LegalDocumentLayout,
  type LegalSectionItem,
} from '@/components/features/legal/LegalDocumentLayout';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = lang as Locale;
  const dict = await getDictionary(locale);

  return {
    title: dict.legal.refundTitle,
    description: dict.legal.refundSubtitle,
    alternates: {
      languages: {
        'en-US': '/en/refund-policy',
        'ar-SA': '/ar/refund-policy',
      },
    },
  };
}

function getRefundSections(
  locale: Locale,
  company: ResolvedLegalCompany
): LegalSectionItem[] {
  const { terms } = legalConfig;
  const brand = locale === 'ar' ? company.brandNameAr : company.brandNameEn;
  const isSameEntity =
    brand.trim().toLowerCase() === company.legalName.trim().toLowerCase();
  const entityWithRegAr = isSameEntity
    ? `${company.legalName} (رقم التسجيل: ${company.ssmNumber})`
    : `${brand} (${company.legalName}، رقم التسجيل: ${company.ssmNumber})`;
  const entityWithRegEn = isSameEntity
    ? `${company.legalName} (Registration No.: ${company.ssmNumber})`
    : `${brand} (${company.legalName}, Registration No.: ${company.ssmNumber})`;
  const supportChannelsAr = [
    company.email ? `البريد الإلكتروني (${company.email})` : null,
    company.phoneDisplay ? `الهاتف (${company.phoneDisplay})` : null,
  ]
    .filter(Boolean)
    .join(' أو ');
  const supportChannelsEn = [
    company.email ? `email at ${company.email}` : null,
    company.phoneDisplay ? `phone at ${company.phoneDisplay}` : null,
  ]
    .filter(Boolean)
    .join(' or ');

  if (locale === 'ar') {
    return [
      {
        id: 'scope',
        heading: 'نطاق السياسة',
        paragraphs: [
          `توضح هذه السياسة شروط الإلغاء، واسترداد المبالغ، وإعادة مبلغ التأمين لدى ${entityWithRegAr} لجميع حجوزات تأجير السيارات عبر الإنترنت، وعقود التأجير طويل الأجل، وخدمات ورشة إصلاح وصيانة المركبات داخل ${company.countryAr}.`,
          `تُحتسب جميع المدفوعات والاستردادات عبر الموقع بعملة ${company.currency}.`,
        ],
      },
      {
        id: 'pre-pickup-cancellation',
        heading: 'الإلغاء قبل موعد استلام المركبة',
        paragraphs: [
          'يمكن للعملاء طلب إلغاء حجز تأجير السيارة قبل موعد الاستلام المحدد وفق المهل التالية:',
        ],
        bullets: [
          `إلغاء قبل ${terms.freeCancellationHours} ساعة أو أكثر من موعد الاستلام: استرداد كامل (100%) لمبلغ الحجز ومبلغ التأمين المدفوعين.`,
          `إلغاء خلال فترة تتراوح بين ${terms.partialRefundMinHours} إلى ${terms.freeCancellationHours} ساعة قبل موعد الاستلام: استرداد مبلغ الحجز بعد خصم رسوم إلغاء بنسبة ${terms.partialCancellationFeePercent}%، مع استرداد كامل مبلغ التأمين.`,
          `إلغاء قبل أقل من ${terms.partialRefundMinHours} ساعة من موعد الاستلام أو عدم الحضور (No-Show): لا يُسترد مبلغ الإيجار، بينما يُعاد مبلغ التأمين إن كان مدفوعًا مسبقًا.`,
        ],
        note: 'يمكن طلب تعديل موعد الحجز لمرة واحدة وفق توفر الأسطول قبل بدء موعد الإيجار.',
      },
      {
        id: 'handover-inspection',
        heading: 'فحص المركبة عند الاستلام والإبلاغ عن أي ملاحظات',
        paragraphs: [
          `يتم فحص المركبة وتوثيق حالتها عند التسليم بمشاركة العميل. في حال وجود أي خلل فني، أو عيب مؤثر على السلامة، أو عدم تطابق في فئة المركبة المحجوزة، يرجى إبلاغ فريقنا فورًا أو خلال ${terms.issueReportHours} ساعة كحد أقصى مع تزويدنا بصور أو مقطع فيديو واضح.`,
        ],
        bullets: [
          `في حال ثبوت عيب فني أو خطأ ناتج عن ${brand}، نوفر مركبة بديلة مماثلة أو استردادًا تناسبيًا للمدة المتأثرة.`,
          'بمجرد بدء مدة الإيجار واستلام المركبة بحالة سليمة، لا تُسترد قيمة الأيام غير المستخدمة عند الإرجاع المبكر إلا إذا كان السبب عطلًا ميكانيكيًا ناتجًا عنا.',
        ],
      },
      {
        id: 'security-deposit',
        heading: 'استرداد مبلغ التأمين (Security Deposit)',
        paragraphs: [
          `يُحتفظ بمبلغ التأمين كضمان طوال فترة الإيجار ويُعاد خلال ${terms.depositReleaseBusinessDays} يوم عمل بعد إعادة المركبة وفحصها والتأكد من استيفاء شروط التسليم:`,
        ],
        bullets: [
          'إعادة المركبة بحالتها الأصلية دون أضرار جديدة أو أعطال ناتجة عن سوء الاستخدام.',
          'التسوية الكاملة لأي مخالفات مرورية أو رسوم طرق (Touch ’n Go / رسوم العبور) أو رسوم تأخير في الإرجاع أو فروقات وقود.',
          'في حال وجود مستحقات مثبتة بفواتير أو إشعارات رسمية، تُخصم القيمة الفعلية فقط ويُعاد الرصيد المتبقي للعميل.',
        ],
      },
      {
        id: 'workshop-and-custom',
        heading: 'خدمات ورشة الإصلاح والصيانة والقطع المطلوبة حسب الطلب',
        paragraphs: [
          'تخضع خدمات الورشة (الإصلاحات الميكانيكية والكهربائية، الصيانة الدورية، والفحص الشامل) للضوابط التالية:',
        ],
        bullets: [
          'رسوم الفحص والتشخيص وأجور اليد العاملة للخدمات التي تم تنفيذها بالفعل غير قابلة للاسترداد بعد إتمام العمل بموافقة العميل.',
          'القطع الخاصة أو المطلوبة خصيصًا حسب الطلب (Special / Custom-Ordered Parts) غير قابلة للإرجاع أو الاسترداد بعد تأكيد طلبها أو تركيبها، إلا في حال ثبوت عيب مصنعي.',
          `إذا ظهرت مشكلة مرتبطة بجودة العمل المنفذ في ورشتنا، يرجى إبلاغنا خلال ${terms.workshopWarrantyDays} يومًا لإعادة الفحص والمعالجة الفنية دون تكلفة عمل إضافية في حال ثبوت مسؤولية الورشة.`,
          'حجوزات المواعيد في الورشة يمكن إلغاؤها أو إعادة جدولتها دون رسوم قبل بدء العمل أو طلب قطع غيار خاصة.',
        ],
      },
      {
        id: 'refund-method',
        heading: 'طريقة الاسترداد ومدة المعالجة',
        paragraphs: [
          `تُعالج المبالغ المستحقة للاسترداد خلال ${terms.refundProcessingBusinessDays} يوم عمل من تاريخ اعتماد طلب الإلغاء أو اكتمال فحص إعادة المركبة.`,
        ],
        bullets: [
          'تُعاد المبالغ المدفوعة عبر بوابة الدفع Fiuu (البطاقات البنكية أو FPX أو المحافظ الإلكترونية) إلى وسيلة الدفع الأصلية كلما أمكن ذلك تقنيًا.',
          'في الحالات التي لا تدعم فيها القناة الأصلية الاسترداد المباشر (أو لاسترداد مبلغ التأمين)، يُحول المبلغ عبر تحويل مصرفي مباشر إلى الحساب البنكي المسجل باسم العميل نفسه.',
          'قد يختلف وقت ظهور المبلغ في كشف الحساب حسب سياسة البنك المصدر للبطاقة أو البنك المستلم.',
        ],
      },
      {
        id: 'how-to-request',
        heading: 'كيفية تقديم طلب إلغاء أو استرداد',
        paragraphs: [
          supportChannelsAr
            ? `لتقديم طلب إلغاء أو استرداد أو متابعة مبلغ التأمين، يرجى التواصل معنا عبر ${supportChannelsAr} مع تزويدنا برقم الحجز المرجعي، الاسم الكامل، وسبب الطلب وأي صور أو مستندات داعمة.`
            : 'لتقديم طلب إلغاء أو استرداد أو متابعة مبلغ التأمين، يرجى التواصل معنا عبر صفحة اتصل بنا مع تزويدنا برقم الحجز المرجعي، الاسم الكامل، وسبب الطلب وأي صور أو مستندات داعمة.',
        ],
      },
    ];
  }

  return [
    {
      id: 'scope',
      heading: 'Scope of Policy',
      paragraphs: [
        `This Refund & Return Policy sets out the cancellation, refund, security deposit release, and workshop service terms for ${entityWithRegEn} covering online car rental bookings, long-term vehicle leasing, and motor vehicle repair and maintenance workshop services in ${company.countryEn}.`,
        `All online payments and refunds processed through our website are denominated in ${company.currency}.`,
      ],
    },
    {
      id: 'pre-pickup-cancellation',
      heading: 'Cancellation Before Vehicle Pickup',
      paragraphs: [
        'Customers who cancel a confirmed online car rental booking prior to the scheduled pickup time are eligible for refunds according to the following notice windows:',
      ],
      bullets: [
        `Cancelled ${terms.freeCancellationHours} hours or more before scheduled pickup: 100% full refund of the rental amount and security deposit paid.`,
        `Cancelled between ${terms.partialRefundMinHours} and ${terms.freeCancellationHours} hours before scheduled pickup: rental refund subject to a ${terms.partialCancellationFeePercent}% cancellation fee; any pre-paid security deposit is refunded in full.`,
        `Cancelled less than ${terms.partialRefundMinHours} hours before scheduled pickup or in the event of a No-Show: the rental amount is non-refundable; any pre-paid security deposit is refunded in full.`,
      ],
      note: 'Subject to fleet availability, customers may request a one-time date modification prior to pickup instead of cancelling.',
    },
    {
      id: 'handover-inspection',
      heading: 'Vehicle Inspection at Handover & Issue Reporting',
      paragraphs: [
        `Every rental vehicle is jointly inspected at handover. If you identify a mechanical defect, safety issue, or discrepancy from your confirmed booking, you must notify us immediately and no later than ${terms.issueReportHours} hours from pickup with supporting photographs or video evidence.`,
      ],
      bullets: [
        `Where a verified mechanical fault or booking error is attributable to ${brand}, we will provide a comparable replacement vehicle or issue a pro-rated refund for the affected period.`,
        'Once a vehicle has been handed over in roadworthy condition and the rental period has commenced, early returns and unused rental days are non-refundable unless caused by a verified fault on our part.',
      ],
    },
    {
      id: 'security-deposit',
      heading: 'Security Deposit Refund Policy',
      paragraphs: [
        `Security deposits collected for rentals are refundable and are released within ${terms.depositReleaseBusinessDays} business days following vehicle return, inspection, and clearance of all rental obligations:`,
      ],
      bullets: [
        'The vehicle is returned in the same condition as documented at handover (fair wear and tear excepted).',
        'No outstanding traffic summonses, unpaid highway tolls, parking fines, fuel shortfalls, or late-return charges apply.',
        'If verifiable charges apply, only the documented cost will be deducted and the remaining balance will be refunded with an itemized summary.',
      ],
    },
    {
      id: 'workshop-and-custom',
      heading: 'Workshop Services & Custom-Ordered Parts',
      paragraphs: [
        'The following terms apply to our Motor Vehicle Repair & Maintenance Workshop (mechanical & electrical repairs, periodic servicing, and vehicle inspections):',
      ],
      bullets: [
        'Completed diagnostic inspections, labor charges, and installed consumables (such as engine oil and filters) are non-refundable once the authorized service has been performed.',
        'Custom-ordered, special-order, or specially fabricated spare parts requested for a specific vehicle are non-returnable and non-refundable once ordered or fitted, except in the event of a verified manufacturing defect.',
        `If you experience an issue directly related to our workshop workmanship, please report it within ${terms.workshopWarrantyDays} days so our technicians can re-inspect and rectify the workmanship issue.`,
        'Workshop appointments may be cancelled or rescheduled without charge prior to work commencement or special-order parts procurement.',
      ],
    },
    {
      id: 'refund-method',
      heading: 'Refund Method & Processing Time',
      paragraphs: [
        `Approved refunds are processed within ${terms.refundProcessingBusinessDays} business days from cancellation confirmation or completion of vehicle return clearance.`,
      ],
      bullets: [
        'Refunds for payments made via Fiuu (credit/debit card, FPX, or supported e-wallets) are returned to the original payment method wherever supported by the payment channel.',
        'Where the original channel does not support automated reversal (or for security deposit releases), refunds are issued via direct bank transfer to a Malaysian bank account in the customer’s own name.',
        'Actual posting times depend on your issuing bank or payment provider.',
      ],
    },
    {
      id: 'how-to-request',
      heading: 'How to Request a Cancellation or Refund',
      paragraphs: [
        supportChannelsEn
          ? `To submit a cancellation, refund, or deposit inquiry, please contact our team by ${supportChannelsEn}, quoting your booking reference number, full name, and any supporting photographs or documentation.`
          : 'To submit a cancellation, refund, or deposit inquiry, please contact our team via our Contact Us page, quoting your booking reference number, full name, and any supporting photographs or documentation.',
      ],
    },
  ];
}

export default async function RefundPolicyPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = lang as Locale;
  const [dict, rawSettings] = await Promise.all([
    getDictionary(locale),
    getCompanySettings(),
  ]);
  const company = resolveLegalCompanyFromSettings(rawSettings);

  return (
    <LegalDocumentLayout
      lang={locale}
      dict={dict}
      company={company}
      activePage="refund-policy"
      title={dict.legal.refundTitle}
      subtitle={dict.legal.refundSubtitle}
      sections={getRefundSections(locale, company)}
    />
  );
}
