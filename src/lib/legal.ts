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

type Contact = { email: string; phone: string; address: string }

/** Keep Latin phone numbers and emails left-to-right inside Arabic sentences. */
const ltr = (v: string) => `\u2066${v}\u2069`
const arAddress = (a: string) => (a.trim() === 'Beirut, Lebanon' ? 'بيروت، لبنان' : ltr(a))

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
          { en: 'To answer your questions and handle returns.', ar: 'للرد على استفساراتك ومعالجة طلبات الإرجاع.' },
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

export function termsDoc({ email, phone, address }: Contact): LegalDoc {
  return {
    eyebrow: LEGAL,
    title: { en: 'Terms of Service', ar: 'شروط الخدمة' },
    updated: UPDATED,
    intro: {
      en: `These terms apply to every order placed on this website with CELLAVIVA LAB, ${address}. By placing an order you accept them.`,
      ar: `تسري هذه الشروط على كل طلب يُقدَّم عبر هذا الموقع لدى سيلافيفا لاب، ${arAddress(address)}. بتقديمك الطلب فإنك توافق عليها.`,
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
        title: { en: 'Returns and 30-day guarantee', ar: 'الإرجاع وضمان 30 يومًا' },
        paras: [
          {
            en: `If you are not satisfied, contact us within 30 days of delivery on WhatsApp at ${phone} or at ${email}, and we will explain how to return the product. Refunds are made within 5–10 business days to your original payment method; for cash-on-delivery orders via Whish Money or another method we agree with you.`,
            ar: `إذا لم تكن راضيًا، تواصل معنا خلال 30 يومًا من الاستلام عبر واتساب على ${ltr(phone)} أو على ${ltr(email)}، وسنشرح لك كيفية إرجاع المنتج. نردّ المبلغ خلال 5 إلى 10 أيام عمل بطريقة الدفع الأصلية، وللطلبات المدفوعة عند الاستلام عبر Whish Money أو طريقة أخرى نتفق عليها معك.`,
          },
          {
            en: 'If a product arrives damaged or you received the wrong item, tell us within 7 days with a photo and we will replace it free of charge.',
            ar: 'إذا وصل المنتج تالفًا أو استلمت منتجًا خاطئًا، أبلغنا خلال 7 أيام مع صورة وسنستبدله مجانًا.',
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
