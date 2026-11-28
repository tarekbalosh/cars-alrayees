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
    title: dict.legal.privacyTitle,
    description: dict.legal.privacySubtitle,
    alternates: {
      languages: {
        'en-US': '/en/privacy',
        'ar-SA': '/ar/privacy',
      },
    },
  };
}

function getPrivacySections(
  locale: Locale,
  company: ResolvedLegalCompany
): LegalSectionItem[] {
  const { terms } = legalConfig;
  const brand = locale === 'ar' ? company.brandNameAr : company.brandNameEn;
  const dpoChannelsAr = [
    company.dpoEmail ? `البريد الإلكتروني (${company.dpoEmail})` : null,
    company.phoneDisplay ? `الهاتف (${company.phoneDisplay})` : null,
  ]
    .filter(Boolean)
    .join(' أو ');
  const dpoChannelsEn = [
    company.dpoEmail ? `email at ${company.dpoEmail}` : null,
    company.phoneDisplay ? `phone at ${company.phoneDisplay}` : null,
  ]
    .filter(Boolean)
    .join(' or by ');

  if (locale === 'ar') {
    return [
      {
        id: 'pdpa-commitment',
        heading: 'الالتزام بقانون حماية البيانات الشخصية الماليزي (PDPA 2010)',
        paragraphs: [
          `تلتزم ${brand} (${company.legalName}، رقم التسجيل: ${company.ssmNumber}) بحماية خصوصية عملائها ومعالجة البيانات الشخصية وفقًا لأحكام قانون حماية البيانات الشخصية الماليزي لعام 2010 (Personal Data Protection Act 2010 — PDPA).`,
          'توضح هذه السياسة أنواع البيانات التي نجمعها، وأغراض استخدامها، والأطراف الثالثة التي نشاركها معها، وحقوقك القانونية تجاه بياناتك.',
        ],
      },
      {
        id: 'data-collected',
        heading: 'البيانات الشخصية التي نجمعها',
        paragraphs: [
          'عند حجز مركبة أو طلب عرض تأجير طويل الأجل أو التواصل مع ورشة الصيانة، قد نجمع البيانات التالية:',
        ],
        bullets: [
          'بيانات الهوية والتواصل: الاسم الكامل، البريد الإلكتروني، رقم الهاتف / واتساب، والعنوان السكني أو التجاري.',
          'بيانات الحجز والخدمة: المركبة المختارة، تواريخ وأوقات الاستلام والتسليم، مواقع الاستلام، رقم الحجز المرجعي، وملاحظات العميل أو طلبات الورشة.',
          'بيانات التحقق من الأهلية (عند تسليم المركبة): تفاصيل بطاقة الهوية (MyKad) أو جواز السفر ورخصة القيادة السارية وفق ما يتطلبه عقد التأجير.',
          'بيانات المعاملة المالية: حالة الدفع والمبلغ والعملة ومعرّف المعاملة المرجعي الوارد من بوابة الدفع (دون أي بيانات للبطاقة البنكية).',
        ],
      },
      {
        id: 'purpose',
        heading: 'أغراض معالجة البيانات',
        bullets: [
          'إنشاء وتأكيد وإدارة حجوزات تأجير السيارات وعقود التأجير طويل الأجل.',
          'معالجة المدفوعات الإلكترونية، التحقق من حالة الدفع، وإدارة الاستردادات ومبالغ التأمين ومنع الاحتيال.',
          'جدولة وتنفيذ خدمات ورشة الإصلاح والصيانة الدورية والفحص الشامل للمركبات.',
          'التواصل معك بخصوص تفاصيل التسليم أو الدعم الفني أو الإجابة عن استفساراتك عبر البريد الإلكتروني أو الهاتف أو واتساب.',
          'الامتثال للالتزامات القانونية والمحاسبية والضريبية والمرورية في ماليزيا.',
        ],
      },
      {
        id: 'third-parties',
        heading: 'الإفصاح لأطراف ثالثة ونقل البيانات خارج ماليزيا',
        paragraphs: [
          'لا نبيع بياناتك الشخصية لأي طرف ثالث. نشارك فقط الحد الأدنى اللازم من البيانات مع مزودي الخدمات الموثوقين لتشغيل المنصة وتنفيذ طلبك:',
        ],
        bullets: [
          'Fiuu (Razer Merchant Services): لمعالجة المدفوعات الإلكترونية والتحقق الآمن من المعاملات.',
          'Vercel: لاستضافة وتشغيل التطبيق الإلكتروني والبنية السحابية.',
          'Neon (PostgreSQL): للاستضافة المشفرة لقاعدة بيانات الحجوزات والعملاء.',
          'Cloudinary: لاستضافة وإدارة صور أسطول المركبات.',
          'WhatsApp (Meta): عند اختيارك التواصل المباشر معنا أو حجز خدمات الورشة عبر واتساب.',
          'الجهات الرسمية أو شركات التأمين (مثل JPJ أو PDRM): فقط عند الضرورة القانونية فيما يتعلق بالمخالفات المرورية أو الحوادث أو المطالبات التأمينية.',
        ],
        note: 'قد يقوم بعض مزودي البنية السحابية (مثل Vercel وNeon وCloudinary وMeta/WhatsApp) بمعالجة البيانات أو تخزينها على خوادم خارج ماليزيا ضمن ضوابط أمنية وتعاقدية متوافقة مع متطلبات PDPA 2010.',
      },
      {
        id: 'payment-security',
        heading: 'أمان البيانات وعدم تخزين بيانات البطاقات البنكية',
        paragraphs: [
          'نطبق تدابير تقنية وتنظيمية لحماية بياناتك الشخصية من الوصول غير المصرح به أو الفقدان أو التعديل، بما في ذلك التشفير أثناء النقل (HTTPS/TLS) وضوابط صلاحيات الوصول.',
          `لا تجمع ${brand} ولا تخزن أرقام البطاقات الائتمانية أو بطاقات الخصم أو تواريخ انتهائها أو رموز الأمان (CVV). تُدخل جميع بيانات الدفع مباشرة عبر بوابة Fiuu المتوافقة مع معايير PCI-DSS.`,
        ],
      },
      {
        id: 'retention',
        heading: 'مدة الاحتفاظ بالبيانات',
        paragraphs: [
          `نحتفظ ببيانات الحجوزات والفواتير والمعاملات والسجلات التعاقدية لمدة تصل إلى ${terms.dataRetentionYears} سنوات التزامًا بالمتطلبات التجارية والضريبية والقانونية في ماليزيا، ما لم يتطلب القانون مدة أطول. وبعد انتهاء الحاجة إليها يتم حذفها أو إخفاء هويتها بشكل آمن.`,
        ],
      },
      {
        id: 'your-rights',
        heading: 'حقوقك بموجب قانون PDPA 2010',
        bullets: [
          'الحق في طلب الاطلاع والوصول إلى بياناتك الشخصية المحفوظة لدينا.',
          'الحق في طلب تصحيح أو تحديث أي بيانات شخصية غير دقيقة أو غير مكتملة أو قديمة.',
          'الحق في سحب موافقتك أو تقييد معالجة بياناتك لأغراض التواصل غير الأساسية، مع مراعاة الالتزامات التعاقدية والقانونية القائمة.',
        ],
      },
      {
        id: 'cookies',
        heading: 'ملفات تعريف الارتباط (Cookies)',
        paragraphs: [
          'يستخدم موقعنا ملفات تعريف ارتباط ضرورية لعمل الموقع بشكل صحيح، مثل حفظ تفضيل اللغة (العربية/الإنجليزية) وإدارة جلسات الأمان. يمكنك ضبط إعدادات المتصفح لتعطيل ملفات تعريف الارتباط، علماً أن تعطيل الملفات الأساسية قد يؤثر على بعض وظائف الموقع.',
        ],
      },
      {
        id: 'dpo-contact',
        heading: 'التواصل مع مسؤول حماية البيانات',
        paragraphs: [
          dpoChannelsAr
            ? `لممارسة أي من حقوقك بموجب PDPA 2010 أو لتقديم استفسار أو شكوى حول الخصوصية، يرجى التواصل مع مسؤول حماية البيانات عبر ${dpoChannelsAr}.`
            : 'لممارسة أي من حقوقك بموجب PDPA 2010 أو لتقديم استفسار أو شكوى حول الخصوصية، يرجى التواصل مع مسؤول حماية البيانات عبر صفحة اتصل بنا.',
        ],
      },
    ];
  }

  return [
    {
      id: 'pdpa-commitment',
      heading: 'Compliance with Malaysia PDPA 2010',
      paragraphs: [
        `${brand} (${company.legalName}, Registration No.: ${company.ssmNumber}) is committed to safeguarding your personal data in compliance with Malaysia’s Personal Data Protection Act 2010 (PDPA 2010).`,
        'This Privacy Policy explains what personal data we collect, why we collect it, how it is shared and protected, and how you can exercise your rights under the PDPA.',
      ],
    },
    {
      id: 'data-collected',
      heading: 'Personal Data We Collect',
      paragraphs: [
        'When you book a vehicle, request a long-term lease, or inquire about workshop services, we may collect the following categories of personal data:',
      ],
      bullets: [
        'Identity & Contact Information: full name, email address, phone/WhatsApp number, and residential or business address.',
        'Booking & Service Records: selected vehicle, pickup and return dates/times, pickup/return locations, booking reference number, customer notes, and workshop service inquiries.',
        'Verification Details (for vehicle handover): NRIC (MyKad) or passport details and valid driving license information where required to execute a rental agreement.',
        'Transaction Metadata: payment status, amount, currency, and transaction reference IDs returned by our payment gateway (never your raw payment card details).',
      ],
    },
    {
      id: 'purpose',
      heading: 'Purpose of Processing',
      bullets: [
        'Creating, confirming, and fulfilling car rental bookings and long-term leasing agreements.',
        'Processing online payments, verifying transaction integrity, managing security deposit refunds, and preventing fraud.',
        'Scheduling and delivering workshop repair, periodic servicing, and vehicle inspection services.',
        'Communicating booking updates, handover instructions, and customer support via email, phone, or WhatsApp.',
        'Complying with Malaysian legal, regulatory, accounting, tax, and road-traffic requirements.',
      ],
    },
    {
      id: 'third-parties',
      heading: 'Third-Party Disclosures & Cross-Border Data Transfers',
      paragraphs: [
        'We do not sell your personal data. We disclose personal data only to trusted service providers strictly as necessary to operate our platform and deliver your requested services:',
      ],
      bullets: [
        'Fiuu (formerly Razer Merchant Services): licensed payment gateway processing online payments and transaction verification.',
        'Vercel: cloud web hosting and edge delivery infrastructure.',
        'Neon (PostgreSQL): encrypted managed database hosting for booking and customer records.',
        'Cloudinary: media storage for vehicle imagery.',
        'WhatsApp (Meta): direct customer and workshop messaging when you initiate a WhatsApp conversation.',
        'Relevant insurers or Malaysian authorities (such as JPJ or PDRM): solely where legally required for traffic summonses, accidents, or statutory compliance.',
      ],
      note: 'Certain cloud infrastructure providers (including Vercel, Neon, Cloudinary, and Meta/WhatsApp) may process or store data on servers located outside Malaysia. Where cross-border transfers occur, we rely on reputable providers maintaining appropriate security safeguards in line with PDPA 2010.',
    },
    {
      id: 'payment-security',
      heading: 'Data Security & No Card Storage',
      paragraphs: [
        'We implement appropriate technical and organizational safeguards—including HTTPS/TLS encryption in transit, role-based administrative access controls, and server-side validation—to protect personal data against unauthorized access, loss, or misuse.',
        `${brand} does NOT collect, process, or store your credit/debit card numbers, expiration dates, or CVV security codes. All card and online banking credentials are submitted directly to Fiuu’s PCI-DSS compliant hosted payment page.`,
      ],
    },
    {
      id: 'retention',
      heading: 'Data Retention',
      paragraphs: [
        `We retain booking, invoice, payment, and contractual records for up to ${terms.dataRetentionYears} years to satisfy Malaysian commercial, accounting, tax, and legal compliance obligations, unless a longer retention period is required by law. When data is no longer required, it is securely deleted or anonymized.`,
      ],
    },
    {
      id: 'your-rights',
      heading: 'Your Rights Under PDPA 2010',
      bullets: [
        'Right of Access: request confirmation and a copy of the personal data we hold about you.',
        'Right of Correction: request correction or updating of personal data that is inaccurate, incomplete, misleading, or out of date.',
        'Right to Limit Processing / Withdraw Consent: withdraw consent for non-essential communications or request processing limitations, subject to active contractual and statutory obligations.',
      ],
    },
    {
      id: 'cookies',
      heading: 'Cookies & Essential Technologies',
      paragraphs: [
        'Our website uses strictly necessary cookies and local browser state to support core functionality such as language selection (English/Arabic) and secure session handling. You may configure your browser to block cookies, though disabling essential cookies may affect site functionality.',
      ],
    },
    {
      id: 'dpo-contact',
      heading: 'Contacting Our Data Protection Officer',
      paragraphs: [
        dpoChannelsEn
          ? `To exercise your PDPA 2010 rights or raise any privacy inquiry or complaint, please contact our Data Protection Officer by ${dpoChannelsEn}.`
          : 'To exercise your PDPA 2010 rights or raise any privacy inquiry or complaint, please contact our Data Protection Officer via our Contact Us page.',
      ],
    },
  ];
}

export default async function PrivacyPolicyPage({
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
      activePage="privacy"
      title={dict.legal.privacyTitle}
      subtitle={dict.legal.privacySubtitle}
      sections={getPrivacySections(locale, company)}
    />
  );
}
