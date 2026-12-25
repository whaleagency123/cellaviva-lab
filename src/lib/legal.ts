/**
 * Privacy policy and terms of service, in English and Arabic.
 * Contact details come from the store settings, so they stay in step with
 * the imprint and the contact page.
 *
 * These texts describe how the shop works (Lebanon, US dollars, Whish Money,
 * cash on delivery, ordering via WhatsApp, pre-orders). They are not legal
 * advice: have them reviewed before relying on them.
 */

export type LText = { en: string; ar: string }
export type LegalSection = { title: LText; paras?: LText[]; list?: LText[] }
export type LegalDoc = {
  eyebrow: LText
  title: LText
  updated: LText
  intro: LText
  sections: LegalSection[]
}

type Contact = { email: string; phone: string; address: string; register?: string }

/** Keep Latin phone numbers and emails left-to-right inside Arabic sentences. */
const ltr = (v: string) => `\u2066${v}\u2069`
const AR_ADDRESSES: Record<string, string> = { 'Saida, Lebanon': 'صيدا، لبنان', 'Beirut, Lebanon': 'بيروت، لبنان' }
const arAddress = (a: string) => (a === '{address}' ? a : AR_ADDRESSES[a.trim()] ?? ltr(a))

/** Contact details stay as {email}, {phone} … in the texts, so edits in Admin → Texts survive a change of address. */
export const LEGAL_PLACEHOLDERS: Contact = { email: '{email}', phone: '{phone}', address: '{address}', register: '{register}' }

export type LegalVars = Record<'en' | 'ar', Record<string, string>>

export function legalVars(c: Contact): LegalVars {
  const base = { email: c.email, phone: c.phone, register: c.register ?? '' }
  return { en: { ...base, address: c.address }, ar: { ...base, address: arAddress(c.address) } }
}

const UPDATED: LText = { en: 'Last updated: 15 December 2026', ar: 'آخر تحديث: ١٥ كانون الأول ٢٠٢٦' }
const LEGAL: LText = { en: 'Legal', ar: 'معلومات قانونية' }

export function privacyDoc({ email, phone, address }: Contact): LegalDoc {
  return {
    eyebrow: LEGAL,
    title: { en: 'Privacy Policy', ar: 'سياسة الخصوصية' },
    updated: UPDATED,
    intro: {
      en: 'CELLAVIVA LAB runs this website and sells the Stemuvita hair care collection. This policy explains which personal data we collect when you visit the website, contact us or place an order, why we use it, and which rights you have.',
      ar: 'تدير سيلافيفا لاب هذا الموقع وتبيع مجموعة ستيموفيتا للعناية بالشعر. توضّح هذه السياسة البيانات الشخصية التي نجمعها عند زيارتك للموقع أو تواصلك معنا أو تقديم طلب، ولماذا نستخدمها، وما هي حقوقك.',
    },
    sections: [
      {
        title: { en: 'Who is responsible', ar: 'الجهة المسؤولة' },
        paras: [{
          en: `CELLAVIVA LAB, ${address}. You can reach us at ${email} or by phone and WhatsApp at ${phone}.`,
          ar: `سيلافيفا لاب، ${arAddress(address)}. يمكنك التواصل معنا عبر ${ltr(email)} أو بالهاتف وواتساب على الرقم ${ltr(phone)}.`,
        }],
      },
      {
        title: { en: 'Data we collect', ar: 'البيانات التي نجمعها' },
        list: [
          { en: 'Order data: name, email, phone number, delivery address, the products you order and your payment method.', ar: 'بيانات الطلب: الاسم، البريد الإلكتروني، رقم الهاتف، عنوان التوصيل، المنتجات المطلوبة وطريقة الدفع.' },
          { en: 'Messages you send us through the contact form, by email or on WhatsApp.', ar: 'الرسائل التي ترسلها إلينا عبر نموذج الاتصال أو البريد الإلكتروني أو واتساب.' },
          { en: 'Account data, if you create an account: name, email, an encrypted password and your order history.', ar: 'بيانات الحساب إن أنشأت حسابًا: الاسم، البريد الإلكتروني، كلمة مرور مشفّرة وسجل طلباتك.' },
          { en: 'Technical data such as IP address, browser, device and pages visited, partly collected through cookies.', ar: 'بيانات تقنية مثل عنوان IP والمتصفح والجهاز والصفحات التي تزورها، ويُجمع جزء منها عبر ملفات تعريف الارتباط.' },
        ],
        paras: [{
          en: 'We never store card numbers. Card payments, where offered, are handled directly by our payment provider Stripe.',
          ar: 'لا نخزّن أرقام البطاقات أبدًا. تتم معالجة الدفع بالبطاقة، عند توفره، مباشرةً لدى مزوّد الدفع Stripe.',
        }],
      },
      {
        title: { en: 'Why we use your data', ar: 'لماذا نستخدم بياناتك' },
        list: [
          { en: 'To process, confirm and deliver your order, including confirmation via WhatsApp.', ar: 'لمعالجة طلبك وتأكيده وتوصيله، بما في ذلك التأكيد عبر واتساب.' },
          { en: 'To handle payment by Whish Money, cash on delivery or card.', ar: 'لإتمام الدفع عبر Whish Money أو نقدًا عند الاستلام أو بالبطاقة.' },
          { en: 'To answer your questions and handle returns or any problem with your order.', ar: 'للرد على استفساراتك ومعالجة طلبات الإرجاع وأي مشكلة تتعلق بطلبك.' },
          { en: 'To send you news and offers, only with your consent. You can unsubscribe at any time.', ar: 'لإرسال الأخبار والعروض، فقط بموافقتك. يمكنك إلغاء الاشتراك في أي وقت.' },
          { en: 'To keep the website secure, improve it, and meet our legal accounting obligations.', ar: 'للحفاظ على أمان الموقع وتحسينه والوفاء بالتزاماتنا المحاسبية القانونية.' },
        ],
      },
      {
        title: { en: 'Ordering via WhatsApp and Whish Money', ar: 'الطلب عبر واتساب وWhish Money' },
        paras: [
          {
            en: 'When you order with Whish Money or cash on delivery, your order details are sent via WhatsApp to our business number so that we can confirm the order with you. WhatsApp is operated by Meta, and its own privacy policy applies to these messages.',
            ar: 'عند الطلب عبر Whish Money أو الدفع عند الاستلام، تُرسل تفاصيل طلبك عبر واتساب إلى رقمنا التجاري لنتمكّن من تأكيد الطلب معك. تشغّل شركة Meta تطبيق واتساب، وتسري سياسة الخصوصية الخاصة بها على هذه الرسائل.',
          },
          {
            en: 'Whish Money transfers are processed by Whish under its own terms. We only see the confirmation of your transfer.',
            ar: 'تتم معالجة تحويلات Whish Money لدى Whish وفق شروطها الخاصة، ولا نطّلع إلا على تأكيد التحويل.',
          },
        ],
      },
      {
        title: { en: 'Who we share data with', ar: 'مع من نشارك البيانات' },
        paras: [{ en: 'We never sell your data. We only share it where needed with:', ar: 'لا نبيع بياناتك أبدًا، ونشاركها عند الحاجة فقط مع:' }],
        list: [
          { en: 'Delivery companies: your name, phone number and address.', ar: 'شركات التوصيل: اسمك ورقم هاتفك وعنوانك.' },
          { en: 'Payment providers: Whish Money and Stripe.', ar: 'مزوّدي الدفع: Whish Money وStripe.' },
          { en: 'Hosting and email providers that run this website for us.', ar: 'مزوّدي الاستضافة والبريد الإلكتروني الذين يشغّلون هذا الموقع لصالحنا.' },
          { en: 'Authorities, where the law requires it.', ar: 'الجهات الرسمية عندما يفرض القانون ذلك.' },
        ],
      },
      {
        title: { en: 'Cookies', ar: 'ملفات تعريف الارتباط' },
        paras: [{
          en: 'Cookies that the website needs to work are always active. Analytics and marketing cookies are only used with your consent. You can change your choice at any time with “Cookie Settings” at the bottom of every page.',
          ar: 'ملفات تعريف الارتباط الضرورية لعمل الموقع مفعّلة دائمًا. أمّا ملفات التحليل والتسويق فلا تُستخدم إلا بموافقتك. يمكنك تغيير اختيارك في أي وقت عبر «إعدادات ملفات تعريف الارتباط» أسفل كل صفحة.',
        }],
      },
      {
        title: { en: 'How long we keep data', ar: 'مدة الاحتفاظ بالبيانات' },
        list: [
          { en: 'Order and invoice data: as long as accounting law requires.', ar: 'بيانات الطلبات والفواتير: طوال المدة التي يفرضها قانون المحاسبة.' },
          { en: 'Account data: until you delete your account.', ar: 'بيانات الحساب: إلى أن تحذف حسابك.' },
          { en: 'Newsletter: until you unsubscribe.', ar: 'النشرة الإخبارية: إلى أن تلغي اشتراكك.' },
        ],
      },
      {
        title: { en: 'Your rights', ar: 'حقوقك' },
        paras: [
          {
            en: `You can ask us at any time which data we hold about you, have it corrected or deleted, object to marketing and withdraw a consent you gave. Just write to ${email}.`,
            ar: `يمكنك في أي وقت أن تسألنا عن البيانات التي نحتفظ بها عنك، وأن تطلب تصحيحها أو حذفها، وأن تعترض على التسويق، وأن تسحب أي موافقة قدّمتها. يكفي أن تراسلنا على ${ltr(email)}.`,
          },
          {
            en: 'Customers in the European Union also have the rights set out in the GDPR, including data portability and the right to complain to a data protection authority.',
            ar: 'يتمتع العملاء في الاتحاد الأوروبي أيضًا بالحقوق المنصوص عليها في اللائحة العامة لحماية البيانات (GDPR)، بما فيها حق نقل البيانات وحق تقديم شكوى إلى سلطة حماية البيانات.',
          },
        ],
      },
      {
        title: { en: 'Security', ar: 'الأمان' },
        paras: [{
          en: 'The website uses an encrypted (SSL) connection and only authorised people can access your data. No system is completely secure, but we work to protect your data.',
          ar: 'يستخدم الموقع اتصالًا مشفّرًا (SSL) ولا يطّلع على بياناتك إلا الأشخاص المخوّلون. لا يوجد نظام آمن بالكامل، لكننا نعمل على حماية بياناتك.',
        }],
      },
      {
        title: { en: 'Changes to this policy', ar: 'التعديلات على هذه السياسة' },
        paras: [{
          en: 'We may update this policy when our services change. The date at the top shows the latest version.',
          ar: 'قد نحدّث هذه السياسة عند تغيّر خدماتنا. يشير التاريخ في أعلى الصفحة إلى أحدث نسخة.',
        }],
      },
    ],
  }
}

export function termsDoc({ email, phone, address, register }: Contact): LegalDoc {
  const regEn = register ? `, registered in the Commercial Register under No. ${register}` : ''
  const regAr = register ? `، المسجّلة في السجل التجاري تحت الرقم ${ltr(register)}` : ''
  return {
    eyebrow: LEGAL,
    title: { en: 'Terms of Service', ar: 'شروط الخدمة' },
    updated: UPDATED,
    intro: {
      en: `These terms apply to every order placed on this website with CELLAVIVA LAB, ${address}${regEn}. By placing an order you accept them.`,
      ar: `تسري هذه الشروط على كل طلب يُقدَّم عبر هذا الموقع لدى سيلافيفا لاب، ${arAddress(address)}${regAr}. بتقديمك الطلب فإنك توافق عليها.`,
    },
    sections: [
      {
        title: { en: 'Our products', ar: 'منتجاتنا' },
        paras: [
          {
            en: 'Stemuvita products are cosmetic hair care products. Photos may differ slightly from the product you receive.',
            ar: 'منتجات ستيموفيتا هي منتجات تجميلية للعناية بالشعر. قد تختلف الصور قليلًا عن المنتج الذي تستلمه.',
          },
          {
            en: 'They are not intended to diagnose, treat, cure or prevent any disease, and results vary from person to person. Stop using a product if irritation occurs.',
            ar: 'لا تهدف هذه المنتجات إلى تشخيص أي مرض أو علاجه أو الشفاء منه أو الوقاية منه، وتختلف النتائج من شخص لآخر. توقّف عن استخدام المنتج إذا ظهر أي تهيّج.',
          },
        ],
      },
      {
        title: { en: 'Prices', ar: 'الأسعار' },
        paras: [{
          en: 'Prices are in US dollars ($) and apply as shown when you order. Any shipping cost is shown in the checkout before you place the order. Price changes do not affect orders that are already confirmed.',
          ar: 'الأسعار بالدولار الأمريكي ($) وتُطبَّق كما تظهر عند الطلب. تظهر أي تكلفة شحن في صفحة الدفع قبل تأكيد الطلب. لا تؤثر تغييرات الأسعار على الطلبات المؤكَّدة مسبقًا.',
        }],
      },
      {
        title: { en: 'How an order works', ar: 'كيف يتم الطلب' },
        paras: [{
          en: 'Choose your products, enter your details and payment method, and place the order. You then see your order number on screen. The order is binding once we confirm it via WhatsApp or email, or ship it. We may decline an order, for example if a product is out of stock or a price was shown incorrectly.',
          ar: 'اختر منتجاتك، وأدخل بياناتك وطريقة الدفع، ثم أكّد الطلب لتظهر لك رقم الطلب على الشاشة. يصبح الطلب ملزمًا بعد أن نؤكّده عبر واتساب أو البريد الإلكتروني أو عند شحنه. يحق لنا رفض الطلب، مثلًا إذا نفد المنتج أو ظهر سعر خاطئ.',
        }],
      },
      {
        title: { en: 'Payment methods', ar: 'طرق الدفع' },
        list: [
          {
            en: `Whish Money: transfer the total to our Whish number ${phone} and send us a screenshot of the transfer on WhatsApp. We ship once the payment has arrived. If no payment arrives, we may cancel the order after reminding you.`,
            ar: `Whish Money: حوّل المبلغ الإجمالي إلى رقم Whish الخاص بنا ${ltr(phone)} وأرسل لنا لقطة شاشة للتحويل عبر واتساب. نشحن الطلب بعد وصول الدفعة. إذا لم تصل الدفعة، يحق لنا إلغاء الطلب بعد تذكيرك.`,
          },
          {
            en: 'Cash on delivery: pay the courier in cash when your order arrives, where this option is available.',
            ar: 'الدفع عند الاستلام: ادفع نقدًا لمندوب التوصيل عند وصول طلبك، حيثما يتوفر هذا الخيار.',
          },
          {
            en: 'Card: where offered, card payments are processed securely by Stripe and charged when you place the order.',
            ar: 'البطاقة: عند توفرها، تتم معالجة الدفع بالبطاقة بأمان عبر Stripe ويُخصم المبلغ عند تقديم الطلب.',
          },
        ],
      },
      {
        title: { en: 'Pre-orders', ar: 'الطلب المسبق' },
        paras: [{
          en: 'Products marked “Pre-order”, such as the Growth Hair Serum, are not yet available. We ship them as soon as they are and tell you the expected date via WhatsApp or email. You can cancel a pre-order at any time before it ships, and any amount already paid is refunded in full.',
          ar: 'المنتجات التي تحمل علامة «طلب مسبق»، مثل سيروم نمو الشعر، غير متوفرة بعد. نشحنها فور توفرها ونبلغك بالموعد المتوقع عبر واتساب أو البريد الإلكتروني. يمكنك إلغاء الطلب المسبق في أي وقت قبل شحنه، ونعيد إليك كامل المبلغ المدفوع.',
        }],
      },
      {
        title: { en: 'Delivery', ar: 'التوصيل' },
        paras: [{
          en: 'We deliver to the address you give us. Delivery times are estimates. Free shipping applies above the amount shown in the shop. For deliveries outside Lebanon, any customs duties or import taxes are paid by the recipient. We are not responsible for delays caused by couriers or customs.',
          ar: 'نوصل الطلب إلى العنوان الذي تزوّدنا به، ومواعيد التوصيل تقديرية. يُطبَّق الشحن المجاني فوق المبلغ الظاهر في المتجر. للتوصيل خارج لبنان، يتحمّل المستلم أي رسوم جمركية أو ضرائب استيراد. لسنا مسؤولين عن التأخير الناتج عن شركات الشحن أو الجمارك.',
        }],
      },
      {
        title: { en: 'Returns', ar: 'الإرجاع' },
        paras: [
          {
            en: 'You can return products with their hygiene seal intact within 14 days of delivery. For hygiene reasons, opened products cannot be returned unless they are faulty. Damaged or wrong items are replaced free of charge. The full rules — refunds, return costs, damaged items and the model withdrawal form — are on our Returns & Right of Withdrawal page (/returns), which forms part of these terms.',
            ar: 'يمكنك إرجاع المنتجات التي بقي ختمها الصحي سليمًا خلال 14 يومًا من الاستلام. لأسباب صحية، لا يمكن إرجاع المنتجات المفتوحة إلا إذا كانت معيبة. نستبدل المنتجات التالفة أو الخاطئة مجانًا. تجد القواعد الكاملة — ردّ المبالغ وتكاليف الإرجاع والمنتجات التالفة ونموذج العدول — في صفحة «الإرجاع وحق العدول» (/returns)، وهي جزء من هذه الشروط.',
          },
        ],
      },
      {
        title: { en: 'Your account', ar: 'حسابك' },
        paras: [{
          en: 'If you create an account, keep your login details confidential. You are responsible for orders placed with your account.',
          ar: 'إذا أنشأت حسابًا، فاحرص على سرّية بيانات الدخول. أنت مسؤول عن الطلبات المقدَّمة عبر حسابك.',
        }],
      },
      {
        title: { en: 'Intellectual property', ar: 'الملكية الفكرية' },
        paras: [{
          en: 'All texts, images, logos and product names on this website belong to CELLAVIVA LAB and may not be used without our written permission.',
          ar: 'جميع النصوص والصور والشعارات وأسماء المنتجات على هذا الموقع مملوكة لسيلافيفا لاب، ولا يجوز استخدامها دون إذن كتابي منّا.',
        }],
      },
      {
        title: { en: 'Liability', ar: 'المسؤولية' },
        paras: [{
          en: 'Our liability is limited to the extent permitted by law. Nothing in these terms limits liability that cannot be limited by law.',
          ar: 'تقتصر مسؤوليتنا على الحد الذي يسمح به القانون، ولا يحدّ أي بند في هذه الشروط من المسؤولية التي لا يجوز تقييدها قانونًا.',
        }],
      },
      {
        title: { en: 'Governing law', ar: 'القانون الواجب التطبيق' },
        paras: [{
          en: 'These terms are governed by the laws of Lebanon, and the competent courts of Lebanon have jurisdiction. Customers abroad keep the mandatory consumer protection of their country of residence.',
          ar: 'تخضع هذه الشروط لقوانين لبنان، وتختص المحاكم اللبنانية المختصة بالنظر في أي نزاع. ويحتفظ العملاء المقيمون خارج لبنان بالحماية الإلزامية للمستهلك في بلد إقامتهم.',
        }],
      },
      {
        title: { en: 'Contact', ar: 'التواصل' },
        paras: [{
          en: `Questions about these terms? Write to ${email} or message us on WhatsApp at ${phone}.`,
          ar: `لديك سؤال حول هذه الشروط؟ راسلنا على ${ltr(email)} أو عبر واتساب على ${ltr(phone)}.`,
        }],
      },
    ],
  }
}

/**
 * Returns & right of withdrawal: 14 days for products with their hygiene seal
 * intact; opened products are excluded (EU: Art. 16(e) Directive 2011/83/EU,
 * § 312g (2) no. 3 BGB; Lebanon: Law 659/2005, Art. 55). Follows the EU model
 * withdrawal instructions and form. Not legal advice: have it reviewed.
 */
export function returnsDoc({ email, phone, address }: Contact): LegalDoc {
  const ph = ltr(phone)
  const em = ltr(email)
  return {
    eyebrow: LEGAL,
    title: { en: 'Returns & Right of Withdrawal', ar: 'الإرجاع وحق العدول' },
    updated: { en: 'Last updated: 17 December 2026', ar: 'آخر تحديث: ١٧ كانون الأول ٢٠٢٦' },
    intro: {
      en: 'Every Stemuvita product (Hair Shampoo, Leave-In Mask and Growth Hair Serum) leaves our lab with a hygiene seal on its closure, so you are the first person to open it. Products with their seal intact can be returned within 14 days. Here is exactly how it works.',
      ar: 'يغادر كل منتج من ستيموفيتا (الشامبو، والماسك بدون غسل، وسيروم نمو الشعر) مختبرنا بختم صحي على غطائه، لتكون أول من يفتحه. يمكن إرجاع المنتجات التي بقي ختمها سليمًا خلال 14 يومًا. إليك كيف يتم ذلك بالتفصيل.',
    },
    sections: [
      {
        title: { en: 'Right of withdrawal', ar: 'حق العدول' },
        paras: [
          {
            en: 'You have the right to withdraw from this contract within 14 days without giving any reason. The withdrawal period expires 14 days after the day on which you, or a third party named by you who is not the carrier, take physical possession of the goods. If the products of one order are delivered separately, the period starts on the day you receive the last product.',
            ar: 'يحق لك العدول عن هذا العقد خلال 14 يومًا دون إبداء أي سبب. تنتهي مهلة العدول بعد 14 يومًا من اليوم الذي تستلم فيه البضاعة فعليًا، أنت أو شخص تحدّده غير شركة الشحن. إذا وصلت منتجات الطلب الواحد على دفعات، تبدأ المهلة من يوم استلام آخر منتج.',
          },
          {
            en: `To exercise this right, inform us — CELLAVIVA LAB, ${address}, email ${email}, phone and WhatsApp ${phone} — of your decision with a clear statement, for example by letter, email or WhatsApp message. You may use the model withdrawal form below, but you do not have to. To meet the deadline, it is enough to send your notice before the 14 days have expired.`,
            ar: `لممارسة هذا الحق، أبلغنا بقرارك بإعلان واضح — CELLAVIVA LAB، ${arAddress(address)}، البريد الإلكتروني ${em}، الهاتف وواتساب ${ph} — مثلًا برسالة بريدية أو بريد إلكتروني أو رسالة واتساب. يمكنك استخدام نموذج العدول أدناه، لكنه غير إلزامي. يكفي لاحترام المهلة أن ترسل إبلاغك قبل انقضاء الأيام الـ14.`,
          },
        ],
      },
      {
        title: { en: 'Effects of withdrawal', ar: 'آثار العدول' },
        paras: [
          {
            en: 'If you withdraw, we refund all payments received from you, including the standard delivery costs (but not extra costs for a delivery type other than our cheapest standard delivery), without undue delay and no later than 14 days from the day we receive your notice. We use the same means of payment you used, unless we agree otherwise with you; for cash-on-delivery orders we refund via Whish or in cash, as agreed with you. You will not be charged any fees for the refund.',
            ar: 'إذا عدلت عن العقد، نردّ إليك جميع المبالغ التي دفعتها، بما فيها تكاليف التوصيل العادي (دون التكاليف الإضافية لطريقة توصيل غير التوصيل العادي الأرخص لدينا)، دون تأخير وفي موعد أقصاه 14 يومًا من يوم استلامنا لإبلاغك. نستخدم وسيلة الدفع نفسها التي استخدمتها، ما لم نتّفق معك على غير ذلك؛ وفي طلبات الدفع عند الاستلام نردّ المبلغ عبر Whish أو نقدًا حسب ما نتّفق عليه. لا تُفرض عليك أي رسوم مقابل ردّ المبلغ.',
          },
          {
            en: 'We may withhold the refund until we have received the goods back, or until you have shown proof that you sent them, whichever is earlier. Please send the goods back without undue delay and no later than 14 days after you inform us of your withdrawal; contact us first and we will give you the return address. You bear the direct cost of returning the goods.',
            ar: 'يجوز لنا تأجيل ردّ المبلغ إلى أن نستلم البضاعة، أو إلى أن تقدّم ما يثبت إرسالها، أيّهما أسبق. يُرجى إعادة البضاعة دون تأخير وفي موعد أقصاه 14 يومًا من إبلاغنا بالعدول؛ تواصل معنا أولًا وسنزوّدك بعنوان الإرجاع. تتحمّل تكلفة إعادة البضاعة المباشرة.',
          },
        ],
      },
      {
        title: { en: 'Opened products: the hygiene seal', ar: 'المنتجات المفتوحة: الختم الصحي' },
        paras: [
          {
            en: 'The right of withdrawal expires early for contracts for the supply of sealed goods which are not suitable for return for reasons of health protection or hygiene, if their seal has been removed after delivery.',
            ar: 'ينقضي حق العدول قبل أوانه في عقود توريد البضائع المختومة التي لا تصلح للإرجاع لأسباب تتعلّق بحماية الصحة أو النظافة، إذا أُزيل ختمها بعد التسليم.',
          },
          {
            en: 'All Stemuvita products are delivered with a hygiene seal on the closure (tamper-evident seal or shrink film). Once you remove or break this seal after delivery, that product can no longer be returned. Products whose seal is still intact can be returned as described above. Your statutory rights for faulty products are not affected.',
            ar: 'تُسلَّم جميع منتجات ستيموفيتا بختم صحي على الغطاء (ختم أمان أو غلاف بلاستيكي حراري). بعد إزالة هذا الختم أو كسره بعد التسليم، لا يعود بالإمكان إرجاع ذلك المنتج. أما المنتجات التي بقي ختمها سليمًا فيمكن إرجاعها كما هو موضّح أعلاه. لا يمسّ ذلك حقوقك القانونية في حال كان المنتج معيبًا.',
          },
        ],
      },
      {
        title: { en: 'Damaged, faulty or wrong items', ar: 'المنتجات التالفة أو المعيبة أو الخاطئة' },
        paras: [
          {
            en: 'If your parcel arrives damaged, a bottle is leaking or broken, a seal was already damaged on arrival, or you received the wrong item, please do not use the product. Take a photo and contact us within 7 days of delivery. We will replace it free of charge; you do not need to send anything back unless we ask you to.',
            ar: 'إذا وصل طردك تالفًا، أو كانت عبوة مكسورة أو يتسرّب منها المنتج، أو كان الختم تالفًا عند الوصول، أو استلمت منتجًا خاطئًا، فلا تستخدم المنتج. التقط صورة وتواصل معنا خلال 7 أيام من الاستلام، وسنستبدله مجانًا؛ ولا حاجة لإعادة أي شيء ما لم نطلب ذلك.',
          },
          {
            en: 'If a product is defective — for example a broken pump, or an unusual change in smell or texture before its expiry date — your statutory rights apply even if it has been opened. Contact us and we will put it right.',
            ar: 'إذا كان المنتج معيبًا — مثل مضخة لا تعمل، أو تغيّر غير طبيعي في الرائحة أو القوام قبل تاريخ انتهاء الصلاحية — فإن حقوقك القانونية تبقى قائمة حتى لو كان مفتوحًا. تواصل معنا وسنعالج الأمر.',
          },
        ],
      },
      {
        title: { en: 'Can I return a product if I don’t like the scent or the results?', ar: 'هل يمكنني إرجاع المنتج إذا لم تعجبني رائحته أو نتيجته؟' },
        paras: [{
          en: 'Yes, as long as it is still unopened: with its hygiene seal intact, you can return it within 14 days of delivery without giving a reason. Once the seal has been broken, we can no longer take it back, because an opened hair care product cannot be resold for hygiene reasons. Not sure which product suits your hair? Message us on WhatsApp before you order and we will gladly advise you.',
          ar: 'نعم، ما دام غير مفتوح: إذا بقي الختم الصحي سليمًا، يمكنك إرجاعه خلال 14 يومًا من الاستلام دون إبداء سبب. أما بعد كسر الختم، فلا يمكننا استرجاعه، لأن منتج العناية بالشعر المفتوح لا يمكن إعادة بيعه لأسباب صحية. لست متأكدًا أي منتج يناسب شعرك؟ راسلنا عبر واتساب قبل أن تطلب ويسعدنا نصحك.',
        }],
      },
      {
        title: { en: 'Can I open or test a product and still return it?', ar: 'هل يمكنني فتح المنتج أو تجربته ثم إرجاعه؟' },
        paras: [{
          en: 'No. Testing a product means breaking its seal, and after that it can no longer be returned. If you want to keep the option to return, leave the seal intact until you are sure. If you order several products, you can open one and still return the others while they are sealed.',
          ar: 'لا. تجربة المنتج تعني كسر ختمه، وبعدها لا يمكن إرجاعه. إذا أردت الاحتفاظ بإمكانية الإرجاع، فاترك الختم سليمًا إلى أن تتأكّد. وإذا طلبت عدة منتجات، يمكنك فتح أحدها وإرجاع الباقي ما دامت مختومة.',
        }],
      },
      {
        title: { en: 'What happens if the seal is damaged or has been removed?', ar: 'ماذا يحدث إذا كان الختم تالفًا أو أُزيل؟' },
        paras: [{
          en: 'If you removed or broke the seal after delivery, the product cannot be returned. If the seal was already damaged when your parcel arrived, please do not use the product: take a photo and contact us within 7 days. We treat this as a delivery problem and send you a replacement free of charge.',
          ar: 'إذا أزلت الختم أو كسرته بعد التسليم، فلا يمكن إرجاع المنتج. أما إذا كان الختم تالفًا عند وصول الطرد، فلا تستخدم المنتج: التقط صورة وتواصل معنا خلال 7 أيام، وسنعتبر ذلك مشكلة في التوصيل ونرسل لك بديلًا مجانًا.',
        }],
      },
      {
        title: { en: 'What if a product doesn’t agree with me?', ar: 'ماذا لو لم يناسبني المنتج؟' },
        paras: [{
          en: `Stop using it straight away and rinse with lukewarm water. If the irritation continues, please see a doctor. Then message us on WhatsApp at ${phone} or email ${email} with your order number and a short description. We look at every case individually and personally.`,
          ar: `توقّف عن استخدامه فورًا واشطفه بماء فاتر. إذا استمرّ التهيّج، فيُرجى مراجعة الطبيب. ثم راسلنا عبر واتساب على ${ph} أو على البريد ${em} مع رقم الطلب ووصف قصير، وسننظر في كل حالة بشكل فردي وشخصي.`,
        }],
      },
      {
        title: { en: 'Model withdrawal form', ar: 'نموذج العدول' },
        paras: [{
          en: `Complete and return this form only if you wish to withdraw from the contract. Send it to CELLAVIVA LAB, ${address}, ${email}, or as a WhatsApp message to ${phone}.`,
          ar: `املأ هذا النموذج وأرسله فقط إذا كنت ترغب في العدول عن العقد. أرسله إلى CELLAVIVA LAB، ${arAddress(address)}، ${em}، أو كرسالة واتساب إلى ${ph}.`,
        }],
        list: [
          { en: 'I/We hereby give notice that I/we withdraw from my/our contract for the purchase of the following goods: …', ar: 'أُبلغكم/نُبلغكم بموجب هذا بعدولي/عدولنا عن عقد شراء البضائع التالية: …' },
          { en: 'Ordered on / received on: …', ar: 'تاريخ الطلب / تاريخ الاستلام: …' },
          { en: 'Order number: …', ar: 'رقم الطلب: …' },
          { en: 'Name of consumer(s): …', ar: 'اسم المستهلك/المستهلكين: …' },
          { en: 'Address of consumer(s): …', ar: 'عنوان المستهلك/المستهلكين: …' },
          { en: 'Signature (only if this form is sent on paper) and date: …', ar: 'التوقيع (فقط إذا أُرسل النموذج ورقيًا) والتاريخ: …' },
        ],
      },
    ],
  }
}
