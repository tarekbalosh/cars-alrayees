import type { Locale } from '@/i18n';
import { legalConfig } from '@/config/legal';
import type { ResolvedLegalCompany } from '@/lib/company-settings';
import type { LegalSectionItem } from '@/components/features/legal/LegalDocumentLayout';

export function getPrivacySections(
  locale: Locale,
  company: ResolvedLegalCompany
): LegalSectionItem[] {
  const { terms } = legalConfig;
  const brand = locale === 'ar' ? company.brandNameAr : company.brandNameEn;
  const isSameEntity =
    brand.trim().toLowerCase() === company.legalName.trim().toLowerCase();
  const entityLabel = isSameEntity
    ? company.legalName
    : `${brand} (${company.legalName})`;
  const privacyChannelsAr = [
    company.dpoEmail ? `البريد الإلكتروني (${company.dpoEmail})` : null,
    company.phoneDisplay ? `الهاتف (${company.phoneDisplay})` : null,
  ]
    .filter(Boolean)
    .join(' أو ');
  const privacyChannelsEn = [
    company.dpoEmail ? `email at ${company.dpoEmail}` : null,
    company.phoneDisplay ? `phone at ${company.phoneDisplay}` : null,
  ]
    .filter(Boolean)
    .join(' or by ');

  if (locale === 'ar') {
    return [
      {
        id: 'pdpa-commitment',
        heading: 'الالتزام بقانون حماية البيانات الشخصية الماليزي (PDPA) وتسجيل الشركة',
        paragraphs: [
          isSameEntity
            ? `تعمل شركة ${company.legalName} (رقم التسجيل لدى هيئة الشركات الماليزية SSM: ${company.ssmNumber})، وهي شركة مسجلة في ماليزيا وفق قانون الشركات لعام 2016، بصفتها «متحكماً في البيانات» (Data Controller) وفق أحكام قانون حماية البيانات الشخصية الماليزي لعام 2010 (Act 709) وتعديلاته بموجب قانون تعديل حماية البيانات الشخصية لعام 2024 (Act A1727).`
            : `تُدار منصة ${brand} بواسطة شركة ${company.legalName} (رقم التسجيل لدى هيئة الشركات الماليزية SSM: ${company.ssmNumber})، وهي شركة مسجلة في ماليزيا وفق قانون الشركات لعام 2016 وتعمل بصفتها «متحكماً في البيانات» (Data Controller) وفق أحكام قانون حماية البيانات الشخصية الماليزي لعام 2010 (Act 709) وتعديلاته بموجب قانون تعديل حماية البيانات الشخصية لعام 2024 (Act A1727).`,
          'بموجب المادة 14 من قانون PDPA (أمر فئات مستخدمي/متحكمي البيانات)، لا تندرج أنشطة تأجير وتجارة السيارات وورش الصيانة ضمن الفئات الملزمة باستخراج شهادة تسجيل خاصة لمتحكم البيانات لدى إدارة حماية البيانات الشخصية (JPDP)، مع التزامنا الكامل بجميع مبادئ وضوابط القانون وإرشاداته التنفيذية.',
        ],
      },
      {
        id: 'data-collected',
        heading: 'البيانات الشخصية التي نجمعها',
        paragraphs: [
          'نقتصر في جمع البيانات الشخصية على الحد الأدنى اللازم لتنفيذ حجزك أو طلبك (سواء في تأجير السيارات أو بيعها وشرائها أو خدمات الورشة):',
        ],
        bullets: [
          'بيانات الهوية والتواصل (عبر الموقع): الاسم الأول والأخير، البريد الإلكتروني، ورقم الهاتف / واتساب، بالإضافة إلى موضوع ومحتوى الرسالة عند التواصل معنا عبر نموذج الاتصال.',
          'بيانات الحجز والورشة وتجارة السيارات: المركبة المختارة، تواريخ وأوقات ومواقع الاستلام والتسليم، رقم الحجز المرجعي، توثيق الموافقة على الشروط ورقم إصدار السياسة، أو تفاصيل استفسارات الصيانة وطلبات بيع أو شراء أو تقييم المركبات.',
          'عدم رفع الهوية أو رخصة القيادة عبر الموقع: لا يطلب موقعنا الإلكتروني ولا يتيح رفع أو تخزين نسخ مصورة أو ممسوحة ضوئياً من بطاقة الهوية الماليزية (MyKad) أو جواز السفر أو رخصة القيادة. يتم الاطلاع والتحقق من أصل الهوية ورخصة القيادة حضورياً فقط عند تسليم المركبة أو عند إتمام إجراءات نقل الملكية رسمياً.',
          'بيانات المعاملة المالية: حالة الدفع، المبلغ، العملة (MYR)، قناة الدفع، والمعرّفات المرجعية للمعاملة الواردة من بوابة الدفع Fiuu (دون جمع أو تخزين بيانات البطاقات البنكية).',
          'البيانات التقنية وبيانات التصفح: عنوان البروتوكول (IP) لأغراض الأمان وتقييد المحاولات، نوع المتصفح والجهاز، تفضيل اللغة، وإحصاءات الزيارات المجمّعة عبر ملفات تعريف الارتباط التحليلية (Google Analytics).',
        ],
      },
      {
        id: 'purpose',
        heading: 'أغراض معالجة البيانات',
        bullets: [
          'إنشاء وتأكيد وإدارة حجوزات تأجير السيارات قصير الأجل وعقود التأجير الشهري وتأجير الشركات.',
          'تنفيذ عمليات بيع وشراء وتجارة السيارات الجديدة والمستعملة، وإجراء التقييم والفحص الفني لما قبل الشراء، وإبرام عقود البيع وإتمام إجراءات نقل الملكية (Tukar Hak Milik عبر JPJ وPUSPAKOM).',
          'جدولة وتنفيذ خدمات ورشة الإصلاح الميكانيكي والكهربائي والصيانة الدورية والفحص الشامل للمركبات.',
          'معالجة المدفوعات الإلكترونية بعملة الرينغيت الماليزي (MYR)، والتحقق من صحة إشعارات الدفع، وإدارة مبالغ التأمين والاستردادات ومنع الاحتيال.',
          'التواصل معك بشأن تأكيدات الحجز أو ترتيبات التسليم أو عروض الأسعار أو الدعم الفني عبر البريد الإلكتروني أو الهاتف أو واتساب.',
          'قياس أداء الموقع وتحليل حركة الزيارات بصورة إحصائية مجمّعة لتحسين جودة خدماتنا الرقمية وتعزيز أمان المنصة.',
          'الامتثال للالتزامات القانونية والمحاسبية والضريبية (LHDN) والمرورية (JPJ / PDRM) المعمول بها في ماليزيا.',
        ],
      },
      {
        id: 'third-parties',
        heading: 'مزودو الخدمة الفعليون ونقل البيانات خارج ماليزيا',
        paragraphs: [
          'لا نبيع بياناتك الشخصية لأي جهة. نفصح فقط عن القدر اللازم من البيانات لمزودي الخدمة الفعليين المشاركين في تشغيل المنصة أو إتمام معاملتك:',
        ],
        bullets: [
          'Fiuu (Razer Merchant Services سابقاً — ماليزيا): بوابة الدفع الإلكتروني المرخصة؛ تُرسل إليها بيانات الدافع الأساسية (الاسم، البريد الإلكتروني، رقم الهاتف، رقم الحجز، والمبلغ بعملة MYR) لإتمام الدفع والتحقق من المعاملة.',
          'Vercel Inc. وNeon Inc.: لتشغيل البنية السحابية للموقع الإلكتروني واستضافة قاعدة بيانات PostgreSQL المُدارة التي تُحفظ فيها سجلات الحجوزات وبيانات التواصل وحالات الدفع.',
          'Google LLC (Google Analytics وGoogle Maps): لجمع إحصاءات الاستخدام المجمّعة عبر Google Analytics، ولعرض الخريطة التفاعلية والاتجاهات في صفحة «اتصل بنا» عبر Google Maps.',
          'WhatsApp (Meta Platforms, Inc.): عند مبادرتك بالتواصل المباشر مع فريق التأجير أو المبيعات أو الورشة عبر روابط المحادثة (wa.me).',
          'الجهات الرسمية وهيئات الفحص وشركات التأمين في ماليزيا (مثل JPJ وPDRM وPUSPAKOM وLHDN وشركات التأمين المرخصة): حصراً عند وجود التزام قانوني (كالمخالفات المرورية أو الحوادث أو المتطلبات الضريبية) أو بناءً على طلبك لإتمام فحص المركبة ونقل ملكيتها عند البيع أو الشراء.',
        ],
        note: 'لا تُرسل أي بيانات شخصية للعملاء إلى خدمات عرض صور أسطول المركبات. وحيثما يقوم بعض مزودي البنية السحابية أو التحليلات أو المراسلة (مثل Vercel وNeon وGoogle وMeta/WhatsApp) بمعالجة البيانات على خوادم خارج ماليزيا، يتم ذلك وفق المادة 129 من قانون PDPA المعدّل عبر مزودين يطبقون التزامات تعاقدية وضوابط أمنية تكفل مستوى حماية مكافئاً لمتطلبات القانون الماليزي.',
      },
      {
        id: 'payment-security',
        heading: 'أمان البيانات وضوابط Fiuu وNeon',
        paragraphs: [
          'نطبق ضوابط تقنية وتنظيمية لحماية البيانات على مستوى التطبيق، تشمل تشفير الاتصالات عبر HTTPS/TLS، والتحقق الخادمي من الأسعار والتواقيع الرقمية لإشعارات الدفع ومطابقة المبلغ والعملة قبل تحديث حالة الحجز، وتقييد معدل الطلبات (Rate Limiting)، وحصر الوصول إلى لوحة الإدارة عبر جلسات مشفرة ومحمية (HttpOnly).',
          `حدود معالجة الدفع عبر Fiuu: لا تجمع ${brand} ولا تطلع على ولا تخزن أرقام البطاقات البنكية أو تواريخ انتهائها أو رموز الأمان (CVV) أو بيانات الدخول البنكي (FPX). ينتقل العميل مباشرةً عبر اتصال آمن إلى صفحة الدفع المستضافة لدى بوابة Fiuu التي تدير أمن بيانات وسائل الدفع بشكل مستقل وفق تراخيصها ومعايير PCI-DSS الخاصة بها، ويقتصر ما يستقبله نظامنا على نتيجة العملية ومعرّفها المرجعي.`,
          'استضافة قاعدة البيانات لدى Neon: تُخزّن سجلات الحجوزات والعملاء في قاعدة بيانات PostgreSQL سحابية مُدارة لدى Neon باستخدام اتصالات TLS مشفرة أثناء النقل وتشفير البنية التخزينية أثناء السكون (Encryption at Rest) المُدار من المزود، مع حفظ مفاتيح الاتصال في بيئة الخادم المعزولة فقط دون كشفها للمتصفح (علماً أننا لا نطبّق تشفيراً مخصصاً إضافياً على مستوى الحقول داخل التطبيق).',
        ],
      },
      {
        id: 'retention',
        heading: 'مدة الاحتفاظ بالبيانات',
        paragraphs: [
          'نلتزم بمبدأ عدم الاحتفاظ بالبيانات الشخصية لمدة تتجاوز الغرض الذي جُمعت من أجله (المادة 10 من قانون PDPA)، ونطبق مدد الاحتفاظ التالية قبل الحذف الآمن أو إخفاء الهوية:',
        ],
        bullets: [
          `سجلات الحجوزات وعقود بيع وشراء المركبات والفواتير والمدفوعات (${terms.dataRetentionYears} سنوات): يُحتفظ بها لمدة ${terms.dataRetentionYears} سنوات من تاريخ المعاملة امتثالاً لقانون ضريبة الدخل الماليزي لعام 1967 (المادة 82) وقانون الشركات الماليزي لعام 2016 (المادة 245).`,
          `سجلات الحوادث الأمنية وتقييم خروقات البيانات (سنتان — ${terms.breachLogRetentionYears} سنوات): يُحتفظ بالسجل التوثيقي الداخلي للحوادث الأمنية لمدة لا تقل عن سنتين وفق إرشادات إدارة حماية البيانات الشخصية الماليزية (JPDP).`,
          `الاستفسارات العامة وعروض الأسعار غير المؤكدة (حتى ${terms.inquiryRetentionMonths} شهراً): تُحفظ رسائل التواصل والاستفسارات التي لم تنتهِ بحجز مؤكد أو عقد بيع/شراء أو خدمة ورشة لمدة أقصاها ${terms.inquiryRetentionMonths} شهراً من إغلاق الطلب ثم تُحذف بشكل آمن.`,
        ],
      },
      {
        id: 'your-rights',
        heading: 'حقوقك بموجب قانون PDPA (بما فيها حق نقل البيانات)',
        bullets: [
          'حق الوصول (Right of Access): طلب تأكيد ما إذا كنا نعالج بياناتك الشخصية والحصول على نسخة منها.',
          'حق التصحيح (Right of Correction): طلب تصحيح أو استكمال أو تحديث أي بيانات شخصية غير دقيقة أو قديمة.',
          'حق نقل البيانات (Right to Data Portability — المادة 43A): طلب استلام البيانات الشخصية التي قدمتها لنا إلكترونياً بصيغة منظمة وشائعة الاستخدام وقابلة للقراءة آلياً، أو طلب نقلها مباشرةً إلى متحكم بيانات آخر متى كان ذلك ممكناً تقنياً ومتوافقاً مع الأنظمة المعمول بها ودون إخلال بالاستثناءات القانونية.',
          'حق سحب الموافقة وتقييد المعالجة: سحب موافقتك على المعالجة غير الأساسية أو الاعتراض على المعالجة لأغراض التسويق المباشر أو المعالجة التي قد تسبب ضرراً غير مبرر، مع مراعاة الالتزامات التعاقدية والقانونية السارية.',
        ],
        note: `نلتزم بدراسة الطلبات المستوفية للتحقق من الهوية والرد عليها خلال مهلة لا تتجاوز ${terms.pdpaResponseDays} يوماً تقويمياً وفق متطلبات قانون PDPA.`,
      },
      {
        id: 'data-breach',
        heading: 'الإشعار بخرق البيانات الشخصية (Data Breach Notification)',
        paragraphs: [
          'عملاً بالمادة 12B من قانون PDPA المعدّل وإرشادات الإخطار بخرق البيانات الصادرة عن JPDP، نعتمد إجراءات استجابة فورية لاحتواء أي حادث أمني وتقييم مخاطره:',
        ],
        bullets: [
          `إخطار مفوض حماية البيانات الشخصية (JPDP): في حال وقوع خرق للبيانات الشخصية يُرجّح أن يسبب ضرراً جسيماً (Significant Harm) أو يستوفي حدود الإبلاغ الإلزامي المعتمدة لدى JPDP، نقوم بإخطار المفوض في أقرب وقت ممكن وبما لا يتجاوز ${terms.breachCommissionerHours} ساعة من العلم بوقوع الخرق.`,
          `إخطار الأفراد المتأثرين: عندما يُرجّح أن يترتب على الخرق ضرر جسيم لأصحاب البيانات، نقوم بإشعار العملاء المتأثرين مباشرةً دون تأخير غير مبرر وخلال مدة أقصاها ${terms.breachSubjectDays} أيام من إخطار المفوض، مع بيان طبيعة الخرق والإجراءات الوقائية الموصى بها.`,
          `سجل الحوادث الداخلي: نحتفظ بسجل داخلي موثق لجميع حوادث وتقييمات خرق البيانات لمدة لا تقل عن سنتين (${terms.breachLogRetentionYears}) وفق متطلبات JPDP.`,
        ],
      },
      {
        id: 'cookies',
        heading: 'ملفات تعريف الارتباط (Cookies) وGoogle Analytics',
        paragraphs: [
          'نستخدم في موقعنا نوعين من ملفات تعريف الارتباط وتقنيات المتصفح:',
        ],
        bullets: [
          'ملفات تعريف الارتباط الضرورية والأمنية: تُستخدم لتأمين الجلسات الإدارية (HttpOnly) وحفظ تفضيلات التصفح الأساسية مثل توجيه اللغة (العربية / الإنجليزية)، وهي لازمة لعمل الموقع بأمان.',
          'ملفات تعريف الارتباط التحليلية (Google Analytics): نستخدم خدمة Google Analytics المقدمة من Google LLC (مثل ملفات _ga و_ga_*) لجمع إحصاءات مجمّعة حول عدد الزيارات والصفحات المتصفحة ونوع الأجهزة ومصادر الوصول بهدف تحسين أداء الموقع وتجربة المستخدم. لا نرسل بيانات البطاقات أو تفاصيل نماذج الحجز الخاصة إلى Google Analytics.',
          'التحكم والتعطيل: يمكنك ضبط إعدادات متصفحك لحذف أو حظر ملفات تعريف الارتباط، أو تعطيل تتبع Google Analytics عبر الأداة الرسمية (tools.google.com/dlpage/gaoptout)، علماً أن تعطيل ملفات التحليلات لا يؤثر على إمكانية تصفح السيارات أو إتمام الحجز.',
        ],
      },
      {
        id: 'dpo-contact',
        heading: 'التواصل لشؤون الخصوصية ومتطلبات مسؤول حماية البيانات (DPO)',
        paragraphs: [
          `بموجب المادة 12A من قانون PDPA المعدّل وإرشادات JPDP، ينطبق الالتزام القانوني بتعيين وتسجيل «مسؤول حماية بيانات» (DPO) رسمي على الجهات التي تعالج بيانات شخصية لأكثر من 20,000 شخص، أو بيانات حساسة/مالية لأكثر من 10,000 شخص، أو تمارس مراقبة منتظمة وواسعة النطاق. ونظراً لأن حجم معالجة البيانات لدى ${entityLabel} يقع حالياً دون هذه الحدود الإلزامية، فقد خصصت الشركة جهة تواصل معنية بشؤون الخصوصية وحماية البيانات، مع المراجعة الدورية لحجم المعالجة لتعيين وتسجيل DPO رسمي لدى JPDP فور انطباق المعايير القانونية.`,
          privacyChannelsAr
            ? `لممارسة أي من حقوقك القانونية (الوصول، التصحيح، نقل البيانات، أو سحب الموافقة) أو لتقديم استفسار أو شكوى تتعلق بالخصوصية، يرجى التواصل مع مسؤول التواصل لشؤون الخصوصية عبر ${privacyChannelsAr}. وفي حال عدم الرضا عن معالجة شكواك، يحق لك التقدم بشكوى إلى إدارة حماية البيانات الشخصية الماليزية (JPDP — pdp.gov.my).`
            : 'لممارسة أي من حقوقك القانونية (الوصول، التصحيح، نقل البيانات، أو سحب الموافقة) أو لتقديم استفسار أو شكوى تتعلق بالخصوصية، يرجى التواصل مع مسؤول التواصل لشؤون الخصوصية عبر صفحة «اتصل بنا»، كما يحق لك التقدم بشكوى إلى إدارة حماية البيانات الشخصية الماليزية (JPDP — pdp.gov.my).',
        ],
      },
    ];
  }

  return [
    {
      id: 'pdpa-commitment',
      heading: 'Compliance with Malaysia PDPA & Company Registration',
      paragraphs: [
        isSameEntity
          ? `${company.legalName} (Suruhanjaya Syarikat Malaysia — SSM Registration No.: ${company.ssmNumber}), a private limited company incorporated in Malaysia under the Companies Act 2016, acts as the Data Controller under Malaysia’s Personal Data Protection Act 2010 (Act 709), as amended by the Personal Data Protection (Amendment) Act 2024 (Act A1727) (“PDPA”).`
          : `${brand} is operated by ${company.legalName} (Suruhanjaya Syarikat Malaysia — SSM Registration No.: ${company.ssmNumber}), a private limited company incorporated in Malaysia under the Companies Act 2016 acting as the Data Controller under Malaysia’s Personal Data Protection Act 2010 (Act 709), as amended by the Personal Data Protection (Amendment) Act 2024 (Act A1727) (“PDPA”).`,
        'Under Section 14 of the PDPA (Personal Data Protection (Class of Data Users) Order), automotive rental, vehicle trading, and repair workshop operators do not fall within the prescribed classes required to hold a statutory JPDP Data Controller registration certificate; nevertheless, we adhere strictly to all PDPA data protection principles and regulatory guidelines.',
      ],
    },
    {
      id: 'data-collected',
      heading: 'Personal Data We Collect',
      paragraphs: [
        'We limit personal data collection strictly to what is necessary to fulfill your car rental, vehicle sale/purchase inquiry, or workshop service request:',
      ],
      bullets: [
        'Identity & Contact Information (Online): first and last name, email address, and phone/WhatsApp number, together with your inquiry subject and message when you use our Contact form.',
        'Booking, Workshop & Vehicle Trading Details: selected vehicle, pickup and return dates/times and locations, booking reference number, terms-consent timestamp and policy version, workshop service inquiries, or vehicle buying, selling, and valuation inquiry details.',
        'No Online ID or Driving License Uploads: our website does NOT request, collect, or store uploaded scans or photographs of your NRIC (MyKad), passport, or driving license. Original identity and driving license documents are sighted and verified in person only at vehicle handover or when executing statutory vehicle ownership transfers.',
        'Payment Transaction Metadata: payment status, amount, currency (MYR), payment channel, and gateway transaction/order reference IDs returned by Fiuu (never raw card numbers or CVV).',
        'Technical & Usage Data: IP address (for security and rate-limiting), browser/device metadata, language routing preference, and aggregated site usage analytics collected via Google Analytics cookies.',
      ],
    },
    {
      id: 'purpose',
      heading: 'Purpose of Processing',
      bullets: [
        'Creating, confirming, and managing short-term car rental bookings as well as monthly and corporate vehicle leasing agreements.',
        'Facilitating the buying, selling, trade-in, valuation, and pre-purchase inspection of new and pre-owned motor vehicles, including executing sale agreements and statutory ownership transfers (JPJ Tukar Hak Milik and PUSPAKOM inspections).',
        'Scheduling and delivering motor vehicle mechanical/electrical repairs, periodic servicing, and multi-point workshop inspections.',
        'Processing online payments in Malaysian Ringgit (MYR), verifying payment callback authenticity, administering security deposits and refunds, and preventing fraud.',
        'Communicating booking confirmations, handover logistics, vehicle sales quotations, workshop estimates, and customer support via email, phone, or WhatsApp.',
        'Measuring aggregated website traffic and performance to improve user experience and maintain platform security.',
        'Complying with Malaysian statutory, accounting, tax (LHDN), road-transport (JPJ / PDRM), and commercial obligations.',
      ],
    },
    {
      id: 'third-parties',
      heading: 'Actual Service Providers & Cross-Border Data Transfers',
      paragraphs: [
        'We do not sell your personal data. We disclose personal data solely to the actual service providers and authorities involved in operating our platform or fulfilling your transaction:',
      ],
      bullets: [
        'Fiuu (formerly Razer Merchant Services — Malaysia): licensed Malaysian payment gateway receiving payer name, email, phone number, booking reference, and payable amount in MYR to process online payments and verify transactions.',
        'Vercel Inc. & Neon Inc.: cloud web application hosting (Vercel) and managed cloud PostgreSQL database infrastructure (Neon) storing booking, customer contact, and payment-status records.',
        'Google LLC (Google Analytics & Google Maps): aggregated website traffic and performance analytics via Google Analytics cookies, and interactive map/directions embeds on our Contact page via Google Maps.',
        'WhatsApp (Meta Platforms, Inc.): direct messaging when you choose to initiate a conversation with our rental, vehicle sales, or workshop desk via wa.me links.',
        'Malaysian Authorities, Inspection Bodies & Insurers (such as JPJ, PDRM, PUSPAKOM, LHDN, and licensed motor insurers): strictly where legally required for traffic summonses, accidents, or tax compliance, or at your request to complete vehicle inspection and ownership transfer procedures during a vehicle sale or purchase.',
      ],
      note: 'Public vehicle catalog imagery delivery does not receive customer personal data. Where cloud infrastructure, analytics, or messaging providers (Vercel, Neon, Google, and Meta/WhatsApp) process data outside Malaysia, transfers are carried out in accordance with Section 129 of the amended PDPA through providers maintaining contractual and security safeguards substantially equivalent to Malaysian PDPA standards.',
    },
    {
      id: 'payment-security',
      heading: 'Data Security & Fiuu / Neon Safeguards',
      paragraphs: [
        'We apply technical and organizational safeguards across our application—including HTTPS/TLS encryption in transit, server-side price calculation, cryptographic webhook signature and amount/currency verification prior to confirming payments, rate limiting, and HttpOnly session controls for administrative access.',
        `Fiuu Payment Gateway Boundary: ${brand} does NOT collect, view, process, or store credit/debit card numbers, expiry dates, CVV codes, or online banking (FPX) credentials. Customers are redirected over HTTPS directly to Fiuu’s hosted payment page, which independently manages payment credential security under its own licensing and PCI-DSS compliance framework; our server receives only payment status notifications and reference identifiers.`,
        'Neon Database Hosting: booking and customer contact records are stored in a managed cloud PostgreSQL database (Neon) using TLS-encrypted connections in transit and provider-managed storage encryption at rest, with database credentials isolated strictly in server-side environment variables (we do not claim custom client-side or application-level field encryption).',
      ],
    },
    {
      id: 'retention',
      heading: 'Data Retention',
      paragraphs: [
        'In accordance with the PDPA Retention Principle (Section 10), personal data is retained only for as long as necessary to fulfill its purpose and satisfy statutory obligations, after which it is securely deleted or anonymized:',
      ],
      bullets: [
        `Bookings, Vehicle Sales/Purchase Contracts, Invoices & Payment Records (${terms.dataRetentionYears} Years): retained for ${terms.dataRetentionYears} years from the transaction date to comply with Malaysia’s Income Tax Act 1967 (Section 82) and Companies Act 2016 (Section 245).`,
        `Security Incident & Data Breach Assessment Logs (${terms.breachLogRetentionYears} Years): internal security and breach assessment records are retained for at least ${terms.breachLogRetentionYears} years in accordance with JPDP Data Breach Notification Guidelines.`,
        `General Inquiries & Unconfirmed Quotations (Up to ${terms.inquiryRetentionMonths} Months): contact messages, workshop inquiries, and vehicle quotes that do not proceed to a confirmed booking, sale/purchase agreement, or service order are retained for up to ${terms.inquiryRetentionMonths} months following resolution and then securely deleted.`,
      ],
    },
    {
      id: 'your-rights',
      heading: 'Your Rights Under the PDPA (Including Data Portability)',
      bullets: [
        'Right of Access: request confirmation of whether we process your personal data and obtain a copy of that data.',
        'Right of Correction: request correction, completion, or updating of personal data that is inaccurate, incomplete, misleading, or out of date.',
        'Right to Data Portability (Section 43A): request to receive personal data you have provided to us electronically in a structured, commonly used, machine-readable format, or have it transmitted directly to another data controller, subject to technical feasibility, system compatibility, and statutory PDPA exceptions.',
        'Right to Withdraw Consent & Limit Processing: withdraw consent for non-essential processing or object to direct marketing or processing likely to cause unwarranted substantial damage or distress, subject to active contractual and statutory obligations.',
      ],
      note: `We review and respond to verified PDPA data subject requests within ${terms.pdpaResponseDays} calendar days in accordance with statutory PDPA timelines.`,
    },
    {
      id: 'data-breach',
      heading: 'Personal Data Breach Notification',
      paragraphs: [
        'In compliance with Section 12B of the amended PDPA and JPDP Data Breach Notification Guidelines, we maintain incident-response procedures to contain and assess suspected personal data breaches promptly:',
      ],
      bullets: [
        `Notification to the Personal Data Protection Commissioner (JPDP): where a personal data breach causes or is likely to cause significant harm or meets mandatory JPDP reporting thresholds, we will notify the Commissioner as soon as practicable and no later than ${terms.breachCommissionerHours} hours after becoming aware of the breach.`,
        `Notification to Affected Individuals: where a breach is likely to result in significant harm to affected individuals, we will notify affected customers directly without undue delay and within ${terms.breachSubjectDays} days after notifying the Commissioner, outlining the nature of the incident and recommended protective steps.`,
        `Internal Breach Register: we maintain a documented internal register of personal data breach incidents and assessments for a minimum of ${terms.breachLogRetentionYears} years as required by JPDP guidelines.`,
      ],
    },
    {
      id: 'cookies',
      heading: 'Cookies & Google Analytics',
      paragraphs: [
        'Our website uses the following categories of cookies and browser technologies:',
      ],
      bullets: [
        'Strictly Necessary & Security Cookies: essential cookies (such as HttpOnly administrative session cookies) and core routing state (English/Arabic language preference) required for secure website operation.',
        'Analytics Cookies (Google Analytics): we use Google Analytics provided by Google LLC (including _ga and _ga_* cookies) to collect aggregated statistics on visitor counts, viewed pages, device types, and traffic sources so we can evaluate and improve site performance. Payment credentials and private booking form payloads are never sent to Google Analytics.',
        'Managing Cookies & Opting Out: you can block or delete cookies through your browser settings at any time, or disable Google Analytics across websites via the official Google Analytics Opt-out Browser Add-on (tools.google.com/dlpage/gaoptout). Disabling analytics cookies will not affect your ability to browse vehicles or complete bookings.',
      ],
    },
    {
      id: 'dpo-contact',
      heading: 'Privacy Contact & DPO Threshold Compliance',
      paragraphs: [
        `Under Section 12A of the amended PDPA and JPDP Guidelines, mandatory appointment and registration of a statutory Data Protection Officer (DPO) applies to organizations processing personal data of more than 20,000 individuals, sensitive/financial personal data of more than 10,000 individuals, or conducting large-scale systematic monitoring. Because ${entityLabel} currently operates below those statutory thresholds, we have designated a dedicated Privacy & Data Protection Contact rather than claiming a statutory JPDP-registered DPO, while monitoring our processing volume so a formal DPO is appointed and registered with JPDP if statutory thresholds are reached.`,
        privacyChannelsEn
          ? `To exercise your PDPA rights (access, correction, data portability, or consent withdrawal) or submit any privacy inquiry or complaint, please contact our Privacy & Data Protection Contact by ${privacyChannelsEn}. If an issue remains unresolved, you also have the right to lodge a complaint with the Department of Personal Data Protection Malaysia (JPDP — pdp.gov.my).`
          : 'To exercise your PDPA rights (access, correction, data portability, or consent withdrawal) or submit any privacy inquiry or complaint, please contact our Privacy & Data Protection Contact via our Contact Us page. You also have the right to lodge a complaint with the Department of Personal Data Protection Malaysia (JPDP — pdp.gov.my).',
      ],
    },
  ];
}
