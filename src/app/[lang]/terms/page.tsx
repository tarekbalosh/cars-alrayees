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
    title: dict.legal.termsTitle,
    description: dict.legal.termsSubtitle,
    alternates: {
      languages: {
        'en-US': '/en/terms',
        'ar-SA': '/ar/terms',
      },
    },
  };
}

function getTermsSections(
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

  if (locale === 'ar') {
    return [
      {
        id: 'introduction',
        heading: 'مقدمة وتعريف مقدم الخدمة',
        paragraphs: [
          `تحكم هذه الشروط والأحكام استخدامك للموقع الإلكتروني ${company.websiteUrl} وجميع خدمات تأجير السيارات قصير وطويل الأجل وخدمات ورشة إصلاح وصيانة المركبات المقدمة من ${entityWithRegAr} في ${company.countryAr}.`,
          'بإتمامك أي حجز إلكتروني أو تأكيد الموافقة في صفحة الدفع، فإنك تقر بقراءتك وفهمك وموافقتك الكاملة على هذه الشروط والأحكام، وعلى سياسة الإلغاء والاسترداد وسياسة الخصوصية.',
        ],
      },
      {
        id: 'pricing-currency',
        heading: 'الأسعار والعملة',
        paragraphs: [
          `تُعرض وتُحصّل جميع أسعار تأجير السيارات اليومية والأسبوعية والشهرية ومبالغ التأمين عبر الموقع بعملة ${company.currency} (الرينغيت الماليزي).`,
        ],
        bullets: [
          'يعرض ملخص الحجز قبل الدفع تفاصيل سعر الإيجار ومبلغ التأمين وأي رسوم مطبقة بشفافية تامة.',
          'تُحسب القيمة النهائية للحجز تلقائيًا على الخادم بناءً على التواريخ المختارة وسعر المركبة المعتمد قبل التحويل إلى بوابة الدفع.',
          'تخضع أسعار التأجير طويل الأجل للشركات وخدمات الورشة لتقدير وعرض سعر واضح يُعتمد من العميل مسبقًا.',
        ],
      },
      {
        id: 'bookings-verification',
        heading: 'الحجوزات والتوفر والتحقق والقبول',
        paragraphs: [
          'تخضع جميع الحجوزات الإلكترونية لتوفر المركبة والتحقق من بيانات المستأجر وقبول الدفع بنجاح:',
        ],
        bullets: [
          'لا يُعد الحجز مؤكدًا نهائيًا إلا بعد استلام تأكيد الدفع من بوابة الدفع المعتمدة وإصدار رقم الحجز المرجعي.',
          'يجب على المستأجر تقديم بطاقة هوية ماليزية (MyKad) أو جواز سفر سارٍ، بالإضافة إلى رخصة قيادة سارية المفعول ومعترف بها قانونيًا في ماليزيا عند الاستلام.',
          'نحتفظ بحق رفض أو إلغاء أي حجز مع رد المبلغ المدفوع بالكامل في حال تعذر التحقق من الأهلية القانونية للقيادة أو عند وجود خطأ تقني واضح في السعر أو التوفر.',
        ],
      },
      {
        id: 'payments-fiuu',
        heading: 'الدفع الإلكتروني عبر بوابة Fiuu',
        paragraphs: [
          `تُعالج المدفوعات الإلكترونية عبر بوابة الدفع المرخصة Fiuu (Razer Merchant Services سابقًا) في ماليزيا بعملة ${company.currency}، وتشمل وسائل الدفع المدعومة (مثل FPX، بطاقات الائتمان والخصم، والمحافظ الإلكترونية المتاحة على البوابة).`,
        ],
        bullets: [
          `لا تقوم ${brand} بتخزين أرقام البطاقات البنكية أو رموز الأمان (CVV)، إذ تتم معالجة بيانات الدفع مباشرة عبر صفحة Fiuu المشفرة.`,
          'في حال فشل العملية أو انتهاء الجلسة دون تأكيد الدفع، لا يتم تأكيد الحجز ويمكنك إعادة المحاولة أو التواصل مع فريق الدعم.',
          `تعمل Fiuu كمزود تقني لبوابة الدفع فقط؛ ولذلك يجب توجيه أي استفسارات أو شكاوى أو طلبات إلغاء أو منازعات متعلقة بالحجز أو الخدمة مباشرةً إلى فريق خدمة عملاء ${brand} أولاً.`,
        ],
      },
      {
        id: 'service-fulfillment',
        heading: 'تنفيذ الخدمة وتسليم واستلام المركبة (سياسة التسليم)',
        paragraphs: [
          'نظراً لطبيعة خدماتنا المتمثلة في تأجير السيارات وخدمات صيانة المركبات (دون شحن بضائع بريدية)، يتم تنفيذ الطلب وتسليم الخدمة إلكترونياً وحضورياً وفق الجدول المؤكد:',
        ],
        bullets: [
          'تأكيد الحجز الفوري: فور إتمام الدفع بنجاح عبر بوابة Fiuu، يصدر تأكيد الحجز الإلكتروني متضمناً الرقم المرجعي فوراً، ويتواصل معك فريقنا عبر البريد الإلكتروني أو واتساب لتأكيد ترتيبات التسليم.',
          'تسليم واستلام المركبة: يتم تسليم المركبة في فرعنا في كوالالمبور في التاريخ والوقت المحددين بالحجز، أو توصيلها إلى الموقع المتفق عليه مسبقاً (داخل كوالالمبور وسيلانغور أو المطار) وفق التنسيق المسبق.',
          'تنفيذ خدمات الورشة: تُنفّذ مواعيد الفحص والصيانة والإصلاح حضورياً في مقر الورشة خلال الموعد المجدول مع العميل.',
        ],
      },
      {
        id: 'handover-usage',
        heading: 'استلام المركبة، الاستخدام، التسليم والمسؤوليات',
        paragraphs: [
          'يلتزم المستأجر بالضوابط التالية طوال فترة حيازته للمركبة:',
        ],
        bullets: [
          'استخدام المركبة لأغراض مشروعة فقط وداخل الحدود الجغرافية المسموح بها في ماليزيا، وعدم تأجيرها من الباطن أو استخدامها في السباقات أو الأنشطة غير القانونية.',
          'تحمل المسؤولية الكاملة عن أي مخالفات مرورية (PDRM/JPJ)، أو رسوم طرق (Tolls)، أو رسوم مواقف سيارات خلال فترة الإيجار.',
          `إعادة المركبة في الموعد والموقع المتفق عليهما، وبمستوى الوقود وحالة النظافة والسلامة المتفق عليها. تخضع أي ملاحظات أو شكاوى عند الاستلام لمهلة الإبلاغ (${terms.issueReportHours} ساعة).`,
          'الالتزام بدفع أي رسوم إضافية ناتجة عن التأخير غير المتفق عليه، أو فقدان المفاتيح، أو الأضرار الناتجة عن الإهمال أو مخالفة شروط العقد.',
        ],
      },
      {
        id: 'workshop-terms',
        heading: 'شروط خدمات ورشة الإصلاح والصيانة',
        paragraphs: [
          'بالنسبة لخدمات الإصلاح الميكانيكي والكهربائي والصيانة الدورية والفحص الشامل للمركبات:',
        ],
        bullets: [
          'يتم تزويد العميل بتقدير واضح للتكلفة ونطاق العمل قبل تنفيذ الإصلاحات أو طلب قطع الغيار.',
          'لا يتم استبدال أي قطع إضافية خارج نطاق التقدير المعتمد إلا بعد الحصول على موافقة العميل.',
          'تخضع قطع الغيار الخاصة المطلوبة حسب الطلب وأعمال الصيانة المنفذة للأحكام الموضحة في سياسة الإلغاء والاسترداد.',
        ],
      },
      {
        id: 'liability',
        heading: 'حدود المسؤولية والقوة القاهرة',
        paragraphs: [
          `إلى أقصى حد يسمح به القانون الماليزي، لا تتحمل ${brand} مسؤولية أي أضرار غير مباشرة أو خسائر تبعية أو متعلقات شخصية تُترك داخل المركبة بعد تسليمها أو أثناء تواجدها في الورشة.`,
          'لا نتحمل مسؤولية التأخير أو تعذر تنفيذ الالتزامات الناتج عن ظروف خارجة عن إرادتنا المعقولة (القوة القاهرة) مثل الكوارث الطبيعية أو القيود الحكومية أو انقطاع خدمات الاتصالات أو بوابات الدفع.',
        ],
      },
      {
        id: 'governing-law',
        heading: 'القانون الحاكم والاختصاص القضائي',
        paragraphs: [
          `تخضع هذه الشروط والأحكام وتُفسّر وفقًا لقوانين ${company.countryAr}، وتختص المحاكم الماليزية بالنظر في أي نزاع ينشأ عنها.`,
          'نحتفظ بحق تحديث هذه الشروط عند الحاجة، ويُسجّل تاريخ آخر تحديث ورقم الإصدار في أعلى الصفحة، وتُطبق النسخة السارية وقت تأكيد الحجز.',
        ],
      },
    ];
  }

  return [
    {
      id: 'introduction',
      heading: 'Introduction & Company Identity',
      paragraphs: [
        `These Terms & Conditions govern your access to ${company.websiteUrl} and your use of all short-term vehicle hire, long-term vehicle leasing, and motor vehicle repair and maintenance workshop services provided by ${entityWithRegEn} in ${company.countryEn}.`,
        'By placing a booking online or ticking the consent checkbox at checkout, you confirm that you have read, understood, and agreed to be bound by these Terms & Conditions, our Refund & Return Policy, and our Privacy Policy.',
      ],
    },
    {
      id: 'pricing-currency',
      heading: 'Pricing & Currency',
      paragraphs: [
        `All online car rental rates (daily, weekly, monthly) and security deposits are displayed and charged in ${company.currency} (Malaysian Ringgit).`,
      ],
      bullets: [
        'Full pricing details—including rental rate, security deposit, and estimated total—are shown transparently prior to payment.',
        'Final payable amounts are calculated and validated on our server based on your selected pickup/return dates and current vehicle pricing before redirecting to the payment gateway.',
        'Corporate/long-term leasing quotes and workshop repair estimates are confirmed in writing prior to service execution.',
      ],
    },
    {
      id: 'bookings-verification',
      heading: 'Bookings, Availability & Verification',
      paragraphs: [
        'All online booking requests are subject to vehicle availability, renter eligibility verification, and successful payment confirmation:',
      ],
      bullets: [
        'A booking is confirmed only upon successful payment confirmation from our payment gateway and issuance of a booking reference number.',
        'Renters must present a valid Malaysian NRIC (MyKad) or passport together with a valid driving license recognized in Malaysia at vehicle handover.',
        'We reserve the right to verify renter identity and to decline or cancel a booking (with a full refund of amounts paid) where eligibility requirements are not met or in the event of a manifest technical or availability error.',
      ],
    },
    {
      id: 'payments-fiuu',
      heading: 'Online Payments via Fiuu',
      paragraphs: [
        `Online payments are processed securely in ${company.currency} via Fiuu (formerly Razer Merchant Services), a licensed Malaysian payment gateway supporting available payment channels such as FPX online banking, credit/debit cards, and e-wallets.`,
      ],
      bullets: [
        `${brand} does not collect or store your payment card numbers, expiry dates, or CVV codes; payment credentials are entered directly on Fiuu’s encrypted checkout page.`,
        'Bookings remain pending until payment confirmation is received. Unpaid or failed payment sessions do not reserve a vehicle.',
        `Fiuu acts strictly as the payment gateway operator; any booking inquiries, service complaints, cancellation requests, or billing disputes must be raised directly with ${brand} customer support in the first instance.`,
      ],
    },
    {
      id: 'service-fulfillment',
      heading: 'Service Fulfillment, Delivery & Vehicle Handover',
      paragraphs: [
        'Because our online transactions cover vehicle hire, leasing, and automotive workshop services rather than physical postal shipping, fulfillment is completed digitally and in person according to your confirmed schedule:',
      ],
      bullets: [
        'Instant Booking Confirmation: Immediately upon successful payment confirmation via Fiuu, an online booking confirmation and unique booking reference number are issued, followed by team coordination via email or WhatsApp.',
        'Vehicle Pickup & Delivery: Vehicles are handed over at our Kuala Lumpur branch on the confirmed pickup date and time, or delivered to an agreed location (such as Klang Valley locations or KLIA) where arranged in advance.',
        'Workshop Service Fulfillment: Diagnostic, periodic servicing, and repair appointments are fulfilled in person at our workshop facility at the scheduled appointment time.',
      ],
    },
    {
      id: 'handover-usage',
      heading: 'Vehicle Pickup, Permitted Use & Return',
      paragraphs: [
        'During the rental period, the renter agrees to the following obligations:',
      ],
      bullets: [
        'Operate the vehicle lawfully within Malaysia only, and refrain from sub-leasing, off-road misuse, racing, carrying illegal goods, or allowing unauthorized drivers to operate the vehicle.',
        'Assume full responsibility for any traffic summonses (JPJ/PDRM), highway tolls, parking fees, or fines incurred during the rental period.',
        `Return the vehicle at the agreed date, time, and location in the same condition as handed over (fair wear and tear excepted). Any handover discrepancies must be reported within ${terms.issueReportHours} hours of pickup.`,
        'Settle any applicable charges for unauthorized late returns, lost keys/accessories, fuel replenishment, or damage resulting from negligence or breach of these terms.',
      ],
    },
    {
      id: 'workshop-terms',
      heading: 'Motor Vehicle Repair & Maintenance Workshop Terms',
      paragraphs: [
        'For mechanical and electrical repairs, periodic servicing, and comprehensive vehicle inspections:',
      ],
      bullets: [
        'Scope of work and estimated charges are communicated for customer approval before repair work or parts procurement begins.',
        'Additional work discovered during diagnostics will not be carried out without prior customer authorization.',
        'Special-order parts, completed labor, and workmanship re-inspection windows are governed by our Refund & Return Policy.',
      ],
    },
    {
      id: 'liability',
      heading: 'Limitation of Liability & Force Majeure',
      paragraphs: [
        `To the fullest extent permitted by Malaysian law, ${brand} shall not be liable for indirect, incidental, or consequential losses, or for personal belongings left inside a rental or workshop vehicle.`,
        'Neither party shall be liable for delays or failures caused by events beyond reasonable control (force majeure), including severe weather, natural disasters, regulatory restrictions, or third-party telecommunications/payment network outages.',
      ],
    },
    {
      id: 'governing-law',
      heading: 'Governing Law & Amendments',
      paragraphs: [
        `These Terms & Conditions are governed by and construed in accordance with the laws of ${company.countryEn}, and any disputes shall be subject to the exclusive jurisdiction of the courts of Malaysia.`,
        'We may update these Terms & Conditions periodically. The effective version number and last updated date are displayed at the top of this page, and the version accepted at the time of booking governs that transaction.',
      ],
    },
  ];
}

export default async function TermsPage({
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
      activePage="terms"
      title={dict.legal.termsTitle}
      subtitle={dict.legal.termsSubtitle}
      sections={getTermsSections(locale, company)}
    />
  );
}
