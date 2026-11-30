'use client';
import {useState} from 'react';
import Link from 'next/link';
type Nav={href:string;label:string};
type Tutorial={id:string;icon:string;fr:string;ar:string;paths:string[];stepsFr:string[];stepsAr:string[];noteFr?:string;noteAr?:string};
const tutorials:Tutorial[]=[
{
  "id": "server-prepare",
  "icon": "🖥️",
  "fr": "Serveur hybride : préparer la nouvelle machine",
  "ar": "الخادم الهجين: إعداد الحاسوب الجديد",
  "paths": [],
  "stepsFr": [
    "Utilisez un PC Windows 64 bits dédié, avec une adresse LAN réservée par le routeur, suffisamment d’espace disque et un onduleur si possible.",
    "Installez PostgreSQL et ses outils psql, pg_dump et pg_restore. Le paquet serveur actuel ne les installe pas automatiquement.",
    "Créez une base PostgreSQL locale dédiée et vide, par exemple monmagasin, et un rôle propriétaire dédié non superutilisateur. N’utilisez pas les identifiants Neon.",
    "Installez le paquet serveur Windows correspondant à la version du client. Le nouveau paquet hybride reste à fabriquer et à valider."
  ],
  "stepsAr": [
    "استخدم حاسوبا مخصصا بنظام ويندوز 64 بت وعنوان شبكة محلية محجوز في الموجه ومساحة قرص كافية ومزود طاقة احتياطي إن أمكن.",
    "ثبت PostgreSQL وأدوات psql وpg_dump وpg_restore. الحزمة الحالية لا تثبتها تلقائيا.",
    "أنشئ قاعدة PostgreSQL محلية فارغة ومخصصة مثل monmagasin وحساب مالك مخصصا غير فائق الصلاحيات. لا تستخدم بيانات Neon.",
    "ثبت حزمة خادم ويندوز المطابقة لإصدار العميل. لا تزال الحزمة الهجينة الجديدة بحاجة إلى البناء والتحقق."
  ],
  "noteFr": "Installation neuve : aucune migration des données Neon, aucun effacement de l’ancien magasin. Ne réutilisez pas un ancien installateur sans contrôle.",
  "noteAr": "تثبيت جديد: لا ترحيل لبيانات Neon ولا حذف لبيانات المتجر القديم. لا تستخدم مثبتا قديما دون التحقق منه."
},
{
  "id": "server-install",
  "icon": "⚙️",
  "fr": "Installer le serveur Windows et créer le premier administrateur",
  "ar": "تثبيت خادم ويندوز وإنشاء أول مسؤول",
  "paths": [],
  "stepsFr": [
    "Décompressez le paquet serveur candidat dans un dossier dédié. Vérifiez sa provenance et son empreinte SHA-256 si fournie.",
    "Copiez server.env.example dans un dossier privé hors du programme, puis renseignez DATABASE_URL pour la base locale et PORT=3010. Conservez HOSTNAME=127.0.0.1. Ne partagez jamais ce fichier.",
    "Dans PowerShell administrateur, depuis le dossier du paquet, exécutez .\\windows\\Install-Server.ps1 -ConfigFile 'C:\\DossierPrive\\server.env' -Mode new (adaptez le chemin).",
    "Confirmez exactement la cible affichée, renseignez le magasin, le nom et l’adresse mail du premier administrateur, puis un mot de passe fort de 12 caractères minimum. L’assistant refuse une base non vide.",
    "Ouvrez http://127.0.0.1:3010/login sur le serveur, connectez-vous et vérifiez les compteurs à zéro. Redémarrez Windows et vérifiez la tâche MonMagasinServer."
  ],
  "stepsAr": [
    "فك ضغط حزمة الخادم التجريبية في مجلد مخصص وتحقق من مصدرها وبصمة SHA-256 إن توفرت.",
    "انسخ server.env.example إلى مجلد خاص خارج البرنامج واضبط DATABASE_URL للقاعدة المحلية وPORT=3010 واترك HOSTNAME=127.0.0.1. لا تشارك الملف.",
    "من PowerShell بصلاحيات المسؤول داخل مجلد الحزمة شغل .\\windows\\Install-Server.ps1 -ConfigFile 'C:\\DossierPrive\\server.env' -Mode new مع تعديل المسار.",
    "أكد الوجهة المعروضة وأدخل اسم المتجر واسم وبريد أول مسؤول وكلمة مرور قوية من 12 حرفا على الأقل. يرفض المعالج القاعدة غير الفارغة.",
    "افتح http://127.0.0.1:3010/login على الخادم وسجل الدخول وتحقق من العدادات الصفرية. أعد تشغيل ويندوز وتحقق من المهمة MonMagasinServer."
  ],
  "noteFr": "Cette procédure décrit le script existant, pas un assistant graphique ou un installateur PostgreSQL intégré. En cas d’échec ne relancez pas aveuglément et ne supprimez pas la base.",
  "noteAr": "تصف هذه الخطوات السكربت الموجود لا معالجا رسوميًا ولا مثبت PostgreSQL مدمجا. عند الفشل لا تكرر التثبيت دون تحقق ولا تحذف القاعدة."
},
{
  "id": "server-network",
  "icon": "🌐",
  "fr": "Configurer le réseau LAN, Tailscale et les postes clients",
  "ar": "إعداد الشبكة المحلية وTailscale وأجهزة العملاء",
  "paths": [],
  "stepsFr": [
    "Pour le LAN, faites configurer un proxy inverse HTTPS sur le serveur, avec un certificat approuvé par les postes et téléphones. Le serveur applicatif écoute uniquement sur 127.0.0.1.",
    "N’autorisez dans le pare-feu que les réseaux nécessaires ; le port PostgreSQL 5432 ne doit pas être exposé aux clients ou à Internet.",
    "Installez Tailscale sur le serveur et les appareils distants, connectez-vous vous-même et définissez des règles d’accès limitées aux utilisateurs autorisés.",
    "Configurez une adresse HTTPS privée Tailscale pointant vers le serveur local, par exemple avec Tailscale Serve. Ne rendez pas l’application publique avec Funnel. Vérifiez le certificat et les droits.",
    "Installez Mon Magasin Client 1.2.0 sur chaque PC et renseignez l’origine HTTPS appropriée dans Serveur > Configuration. Les téléphones utilisent la même adresse via navigateur.",
    "Testez séparément le LAN sans Internet puis l’accès distant sur un téléphone en données mobiles. Les fonctions météo, devises en ligne et sauvegardes cloud peuvent être indisponibles hors ligne."
  ],
  "stepsAr": [
    "للشبكة المحلية اضبط وكيلا عكسيا HTTPS على الخادم بشهادة موثوقة على الحواسيب والهواتف. يستمع التطبيق فقط على 127.0.0.1.",
    "اسمح في جدار الحماية بالشبكات الضرورية فقط. لا تعرض منفذ PostgreSQL 5432 للعملاء أو للإنترنت.",
    "ثبت Tailscale على الخادم والأجهزة البعيدة وسجل الدخول بنفسك واضبط قواعد وصول للمستخدمين المصرح لهم فقط.",
    "اضبط عنوان HTTPS خاصا عبر Tailscale يشير إلى الخادم المحلي مثلا باستخدام Tailscale Serve. لا تنشر التطبيق عبر Funnel. تحقق من الشهادة والصلاحيات.",
    "ثبت عميل Mon Magasin 1.2.0 على كل حاسوب وأدخل عنوان HTTPS المناسب من إعدادات الخادم. تستخدم الهواتف العنوان نفسه في المتصفح.",
    "اختبر الشبكة المحلية دون إنترنت ثم الوصول البعيد من هاتف عبر بيانات الهاتف. قد لا تعمل خدمات الطقس وأسعار الصرف والنسخ السحابي دون إنترنت."
  ],
  "noteFr": "Tailscale seul n’installe pas PostgreSQL et ne synchronise pas deux bases. Le proxy LAN et Tailscale doivent être configurés et testés ; n’acceptez jamais un certificat TLS invalide.",
  "noteAr": "لا يثبت Tailscale قاعدة PostgreSQL ولا يزامن قاعدتين. يجب إعداد واختبار وكيل الشبكة المحلية وTailscale. لا تقبل شهادة TLS غير صالحة."
},
{
  "id": "server-backup",
  "icon": "💾",
  "fr": "Sauvegarde, restauration et dépannage du serveur",
  "ar": "نسخ الخادم واستعادة البيانات وحل المشاكل",
  "paths": [],
  "stepsFr": [
    "Planifiez une sauvegarde PostgreSQL locale quotidienne avec pg_dump au format personnalisé et un compte de sauvegarde autorisé. Conservez les copies hors du dossier applicatif avec un accès limité.",
    "Vérifiez régulièrement les sauvegardes par une restauration sur une base de test séparée, jamais sur la base réelle.",
    "Pour Google Drive, prévoyez une copie externe chiffrée et un compte dédié avec autorisations limitées. La programmation automatique et la connexion Drive restent à intégrer et à valider.",
    "Si la connexion échoue, testez d’abord http://127.0.0.1:3010/login depuis le serveur, puis l’adresse HTTPS LAN, puis l’accès Tailscale. Vérifiez PostgreSQL, la tâche MonMagasinServer, le pare-feu et le proxy.",
    "Pour une imprimante ou un scanner, ouvrez Administration > Périphériques de caisse depuis le client Windows, pas seulement le navigateur. Pour la vidéo, configurez le relais local FFmpeg avec un compte caméra dédié."
  ],
  "stepsAr": [
    "جدول نسخة احتياطية محلية يومية PostgreSQL باستخدام pg_dump بصيغة مخصصة وحساب مخول. احفظ النسخ خارج مجلد التطبيق مع تقييد الوصول.",
    "تحقق دوريا من النسخ باستعادتها في قاعدة اختبار منفصلة وليس في قاعدة العمل.",
    "لـ Google Drive جهز نسخة خارجية مشفرة وحسابا مخصصا بصلاحيات محدودة. لا تزال الجدولة والاتصال التلقائي بحاجة إلى الدمج والتحقق.",
    "عند فشل الاتصال اختبر أولا http://127.0.0.1:3010/login من الخادم ثم HTTPS المحلي ثم Tailscale. تحقق من PostgreSQL والمهمة MonMagasinServer وجدار الحماية والوكيل.",
    "للطابعة أو الماسح افتح الإدارة > أجهزة نقطة البيع من عميل ويندوز وليس المتصفح فقط. للفيديو اضبط وسيط FFmpeg المحلي بحساب كاميرا مخصص."
  ],
  "noteFr": "Ne réinitialisez jamais une base pour réparer une panne réseau. Le démarrage automatique Windows repose sur une tâche planifiée, pas un service SCM.",
  "noteAr": "لا تعد تهيئة القاعدة لإصلاح مشكلة شبكة. يعتمد بدء التشغيل التلقائي في ويندوز على مهمة مجدولة لا على خدمة SCM."
},
  {
    "id": "navigation",
    "icon": "🧭",
    "fr": "Prise en main et navigation",
    "ar": "بدء الاستخدام والتنقل",
    "paths": [
      "/dashboard"
    ],
    "stepsFr": [
      "Ouvrez une catégorie du menu latéral : Caisse et ventes, Stock et achats, Tiers, Finance ou Administration.",
      "Sur le tableau de bord, utilisez les boutons Accès rapides ou la recherche globale par nom, référence, code-barres, téléphone ou numéro de facture.",
      "Choisissez un résultat pour ouvrir sa fiche. Sur iPhone, ouvrez le menu avec ☰ et faites-le défiler."
    ],
    "stepsAr": [
      "افتح إحدى فئات القائمة الجانبية: الصندوق والمبيعات، المخزون والمشتريات، العملاء والموردون، المالية أو الإدارة.",
      "استخدم أزرار الوصول السريع أو البحث الشامل في لوحة القيادة بالاسم أو المرجع أو الباركود أو الهاتف أو رقم الفاتورة.",
      "اختر نتيجة لفتح ملفها. على آيفون افتح القائمة بزر ☰ ومررها."
    ],
    "noteFr": "Les raccourcis visibles dépendent de votre rôle. Le widget quotidien affiche les informations disponibles sur la date, la météo et les prières.",
    "noteAr": "تختلف الاختصارات الظاهرة حسب دورك. تعرض الوحدة اليومية المعلومات المتاحة عن التاريخ والطقس والصلاة."
  },
  {
    "id": "logo",
    "icon": "🏪",
    "fr": "Configurer le magasin et importer le logo",
    "ar": "إعداد المتجر واستيراد الشعار",
    "paths": [
      "/settings"
    ],
    "stepsFr": [
      "Dans Administration, ouvrez Paramètres du magasin.",
      "Renseignez le nom, l’adresse et le téléphone.",
      "Cliquez sur Importer une image puis choisissez un fichier PNG, JPEG ou WebP de 10 Mo maximum, ou utilisez une URL d’image.",
      "Vérifiez l’aperçu puis cliquez sur Enregistrer. Le logo du menu s’actualise."
    ],
    "stepsAr": [
      "من الإدارة افتح إعدادات المتجر.",
      "أدخل اسم المتجر والعنوان والهاتف.",
      "اضغط استيراد صورة واختر ملف PNG أو JPEG أو WebP حتى 10 ميغابايت، أو استخدم رابط صورة.",
      "تحقق من المعاينة ثم اضغط حفظ. يتم تحديث شعار القائمة."
    ],
    "noteFr": "Pour retirer le logo, cliquez sur Supprimer le logo puis Enregistrer.",
    "noteAr": "لإزالة الشعار اضغط حذف الشعار ثم حفظ."
  },
  {
    "id": "articles",
    "icon": "📦",
    "fr": "Créer et importer des articles",
    "ar": "إنشاء المنتجات واستيرادها",
    "paths": [
      "/articles"
    ],
    "stepsFr": [
      "Ouvrez Articles puis Ajouter un article.",
      "Saisissez la référence, le nom, le prix de vente HT, la TVA et le stock initial si nécessaire.",
      "Saisissez le code-barres ou utilisez le scanner. Ajoutez une photo depuis un fichier ou la caméra si disponible.",
      "Enregistrez. Pour un import Excel, utilisez le formulaire d’importation et vérifiez les données importées."
    ],
    "stepsAr": [
      "افتح المنتجات ثم إضافة منتج.",
      "أدخل المرجع والاسم وسعر البيع دون الضريبة والضريبة والمخزون الأولي عند الحاجة.",
      "أدخل الباركود أو استخدم الماسح. أضف صورة من ملف أو الكاميرا إن توفرت.",
      "احفظ. لاستيراد Excel استخدم نموذج الاستيراد وتحقق من البيانات المستوردة."
    ],
    "noteFr": "Pour un scanner USB ou Bluetooth, utilisez le mode clavier avec suffixe Entrée. Testez-le dans Administration > Périphériques de caisse. Ne créez pas une seconde référence pour un article déjà enregistré. Pour imprimer des étiquettes, cliquez sur Étiquettes dans le catalogue, sélectionnez les articles et le nombre de copies, choisissez QR ou Code 128 et le format papier. Le bouton Imprimer sur chaque ligne ouvre directement son étiquette. Imprimez à 100 %, puis vérifiez la lecture à la caisse.",
    "noteAr": "لماسح USB أو Bluetooth استخدم وضع لوحة المفاتيح مع مفتاح Enter في النهاية. اختبره من الإدارة > أجهزة نقطة البيع. لا تنشئ مرجعا ثانيا لمنتج مسجل مسبقا. لطباعة الملصقات اضغط الملصقات في الكتالوج واختر المنتجات وعدد النسخ ونوع الرمز QR أو Code 128 وحجم الورق. يفتح زر الطباعة في كل سطر ملصق المنتج مباشرة. اطبع بنسبة 100% وتحقق من القراءة في نقطة البيع."
  },
  {
    "id": "stock",
    "icon": "🚚",
    "fr": "Achats, stock et historique fournisseur",
    "ar": "المشتريات والمخزون وسجل المورد",
    "paths": [
      "/purchases",
      "/suppliers"
    ],
    "stepsFr": [
      "Dans Achats / Stock, sélectionnez un fournisseur ou ajoutez-le avec son nom et ses coordonnées.",
      "Choisissez l’article, la quantité et le coût unitaire puis enregistrez l’achat.",
      "Vérifiez le stock et l’historique des achats.",
      "Cliquez sur le nom du fournisseur dans l’historique ou le répertoire pour voir ses fournitures, quantités et coûts."
    ],
    "stepsAr": [
      "من المشتريات والمخزون اختر موردا أو أضفه باسمه وبياناته.",
      "اختر المنتج والكمية وتكلفة الوحدة ثم احفظ عملية الشراء.",
      "تحقق من المخزون وسجل المشتريات.",
      "اضغط اسم المورد في السجل أو الدليل للاطلاع على توريداته وكمياتها وتكاليفها."
    ],
    "noteFr": "Les factures fournisseurs, règlements et échéances du grand livre nécessitent une base mise à niveau. Un achat de stock seul ne prouve pas une dette.",
    "noteAr": "تتطلب فواتير الموردين والمدفوعات والاستحقاقات تحديث قاعدة البيانات. شراء المخزون وحده لا يثبت وجود دين."
  },
  {
    "id": "sale",
    "icon": "🛒",
    "fr": "Effectuer une vente et consulter une facture",
    "ar": "إجراء عملية بيع والاطلاع على فاتورة",
    "paths": [
      "/pos",
      "/sales",
      "/quotes"
    ],
    "stepsFr": [
      "Ouvrez Nouvelle vente. Recherchez un article ou scannez son code-barres.",
      "Ajoutez les articles au panier et vérifiez les quantités et le total.",
      "Sélectionnez le client si nécessaire. Pour une vente à crédit, identifiez le client et vérifiez le montant payé et le reste dû avant de valider.",
      "Dans Historique des ventes, cliquez sur Voir le ticket pour consulter et imprimer la vente, ou sur le client pour ouvrir sa fiche."
    ],
    "stepsAr": [
      "افتح بيع جديد. ابحث عن المنتج أو امسح الباركود.",
      "أضف المنتجات إلى السلة وتحقق من الكميات والمجموع.",
      "اختر العميل عند الحاجة. للبيع بالدين حدد العميل وتحقق من المدفوع والمتبقي قبل التأكيد.",
      "في سجل المبيعات اضغط عرض الإيصال لمراجعته وطباعته أو اسم العميل لفتح ملفه."
    ],
    "noteFr": "Un devis n’est pas une vente enregistrée : vérifiez son statut dans le module Devis.",
    "noteAr": "عرض السعر ليس عملية بيع مسجلة: تحقق من حالته في وحدة عروض الأسعار."
  },
  {
    "id": "cash",
    "icon": "💵",
    "fr": "Ouvrir et clôturer la caisse",
    "ar": "فتح الصندوق وإغلاقه",
    "paths": [
      "/cash"
    ],
    "stepsFr": [
      "Ouvrez Caisse et renseignez le fond de caisse réel.",
      "Enregistrez les mouvements de caisse nécessaires et leurs motifs.",
      "En fin de journée, comptez les espèces et saisissez le solde réel avant la clôture.",
      "Comparez le montant attendu au montant compté et examinez tout écart."
    ],
    "stepsAr": [
      "افتح الصندوق وأدخل الرصيد الأولي الفعلي.",
      "سجل حركات الصندوق اللازمة وأسبابها.",
      "في نهاية اليوم عد النقود وأدخل الرصيد الفعلي قبل الإغلاق.",
      "قارن الرصيد المتوقع بالمبلغ المعدود وراجع أي فرق."
    ],
    "noteFr": "Ne confondez pas les paiements par carte ou virement avec les espèces.",
    "noteAr": "لا تخلط مدفوعات البطاقة أو التحويل بالنقود."
  },
  {
    "id": "clients",
    "icon": "👥",
    "fr": "Créer un client, saisir la CIN et consulter son journal",
    "ar": "إنشاء عميل وإدخال البطاقة الوطنية ومراجعة سجله",
    "paths": [
      "/clients",
      "/sales",
      "/aged-balance"
    ],
    "stepsFr": [
      "Ouvrez Clients et saisissez le nom, le téléphone et les autres renseignements disponibles.",
      "Renseignez la CIN et l’adresse manuellement. Le scan d’identité est facultatif : contrôlez chaque champ proposé avant de l’appliquer.",
      "Enregistrez la fiche puis cliquez sur le nom du client dans Clients, Ventes ou Balance âgée.",
      "Consultez le solde, les dernières ventes, les montants payés en vert et les restes dus en rouge. Cliquez sur le numéro de facture pour ouvrir le ticket."
    ],
    "stepsAr": [
      "افتح العملاء وأدخل الاسم والهاتف وباقي البيانات المتاحة.",
      "أدخل رقم البطاقة الوطنية والعنوان يدويا. مسح الهوية اختياري: تحقق من كل خانة مقترحة قبل اعتمادها.",
      "احفظ الملف ثم اضغط اسم العميل في العملاء أو المبيعات أو أعمار الديون.",
      "راجع الرصيد وآخر المبيعات والمدفوع بالأخضر والمتبقي بالأحمر. اضغط رقم الفاتورة لفتح الإيصال."
    ],
    "noteFr": "Le scan peut être incomplet. Ne saisissez que les données nécessaires et évitez de partager une photo de CIN. Le lien WhatsApp prépare un rappel que vous devez vérifier avant envoi.",
    "noteAr": "قد يكون المسح ناقصا. أدخل البيانات الضرورية فقط وتجنب مشاركة صورة البطاقة. يجهز رابط واتساب تذكيرا يجب مراجعته قبل الإرسال."
  },
  {
    "id": "expenses",
    "icon": "💸",
    "fr": "Enregistrer et filtrer les dépenses",
    "ar": "تسجيل المصروفات وتصفيتها",
    "paths": [
      "/expenses"
    ],
    "stepsFr": [
      "Ouvrez Dépenses.",
      "Sélectionnez la catégorie, indiquez la description et le montant, puis ajoutez la dépense.",
      "Cliquez sur une catégorie dans le tableau ou sur un bouton de catégorie pour consulter les opérations et leur total.",
      "Choisissez Toutes pour revenir à l’ensemble des dépenses."
    ],
    "stepsAr": [
      "افتح المصروفات.",
      "اختر الفئة وأدخل الوصف والمبلغ ثم أضف المصروف.",
      "اضغط فئة في الجدول أو زر الفئة للاطلاع على العمليات ومجموعها.",
      "اختر الكل للعودة إلى جميع المصروفات."
    ]
  },
  {
    "id": "finance",
    "icon": "📚",
    "fr": "Comptabilité, balance âgée et zakat",
    "ar": "المحاسبة وأعمار الديون والزكاة",
    "paths": [
      "/accounting",
      "/aged-balance",
      "/zakat"
    ],
    "stepsFr": [
      "Ouvrez Comptabilité pour consulter le journal des ventes et les totaux HT, TVA et TTC.",
      "Cliquez sur un numéro de facture pour ouvrir son ticket. Utilisez l’export pour transmettre le journal au comptable.",
      "Dans Balance âgée, consultez les créances par tranche d’ancienneté et cliquez sur un client pour ouvrir son relevé.",
      "Consultez le calcul de zakat et faites vérifier les hypothèses et le montant par un spécialiste."
    ],
    "stepsAr": [
      "افتح المحاسبة لمراجعة سجل المبيعات والإجماليات دون الضريبة والضريبة ومع الضريبة.",
      "اضغط رقم الفاتورة لفتح الإيصال. استخدم التصدير لإرسال السجل للمحاسب.",
      "في أعمار الديون راجع المستحقات حسب المدة واضغط العميل لفتح كشفه.",
      "راجع حساب الزكاة واعرض الفرضيات والمبلغ على مختص."
    ],
    "noteFr": "Le journal comptable affiche au maximum les 100 dernières ventes. L’âge des créances clients est calculé depuis la vente, pas depuis une échéance contractuelle.",
    "noteAr": "يعرض سجل المحاسبة آخر 100 عملية بيع كحد أقصى. يحسب عمر مستحقات العملاء من تاريخ البيع لا من موعد الاستحقاق التعاقدي."
  },
  {
    "id": "fx",
    "icon": "💱",
    "fr": "Consulter et convertir les devises",
    "ar": "مراجعة أسعار الصرف وتحويل العملات",
    "paths": [
      "/settings/currencies"
    ],
    "stepsFr": [
      "Dans Finance, ouvrez Devises.",
      "Consultez le cours de référence de Bank Al-Maghrib, exprimé en MAD pour une unité de devise, et vérifiez sa date.",
      "Choisissez la devise dans le convertisseur puis saisissez le montant pour obtenir l’équivalent en MAD.",
      "Utilisez Actualiser si nécessaire. En cas d’échec, vérifiez la date des derniers cours affichés."
    ],
    "stepsAr": [
      "من المالية افتح العملات.",
      "راجع سعر بنك المغرب المرجعي بالدرهم لكل وحدة عملة وتحقق من تاريخه.",
      "اختر العملة في المحول وأدخل المبلغ للحصول على ما يعادله بالدرهم.",
      "استخدم تحديث عند الحاجة. في حال الفشل تحقق من تاريخ آخر أسعار معروضة."
    ],
    "noteFr": "Le cours de référence peut différer du cours réellement appliqué par votre banque. Au point de vente, choisissez la devise de paiement et saisissez le montant reçu : l’équivalent MAD est calculé. L’enregistrement en devise nécessite la mise à niveau de la base ; aucun débit bancaire n’est déclenché.",
    "noteAr": "قد يختلف السعر المرجعي عن سعر البنك الفعلي. في نقطة البيع اختر عملة الدفع وأدخل المبلغ المستلم لحساب المقابل بالدرهم. يتطلب حفظ الدفع بالعملة تحديث قاعدة البيانات؛ لا يتم خصم أي مبلغ بنكي."
  },
  {
    "id": "users",
    "icon": "🔐",
    "fr": "Gérer les utilisateurs et leurs accès",
    "ar": "إدارة المستخدمين وصلاحياتهم",
    "paths": [
      "/users"
    ],
    "stepsFr": [
      "Avec un compte administrateur, ouvrez Gestion des utilisateurs.",
      "Pour ajouter un utilisateur, saisissez son nom, son email, son mot de passe et choisissez son rôle.",
      "Cliquez sur son nom pour consulter sa fiche, son état et les modules accessibles selon le rôle.",
      "Attribuez uniquement le rôle nécessaire à ses tâches."
    ],
    "stepsAr": [
      "بحساب مسؤول افتح إدارة المستخدمين.",
      "لإضافة مستخدم أدخل اسمه وبريده وكلمة المرور واختر دوره.",
      "اضغط اسمه للاطلاع على ملفه وحالته والوحدات المتاحة حسب الدور.",
      "امنح فقط الدور اللازم لمهامه."
    ],
    "noteFr": "Les droits affichés concernent le menu. Les actions restent soumises aux contrôles du serveur.",
    "noteAr": "تخص الصلاحيات المعروضة القائمة. تخضع العمليات للتحقق من الخادم."
  },
  {
    "id": "video",
    "icon": "📹",
    "fr": "Utiliser la vidéosurveillance",
    "ar": "استخدام المراقبة بالفيديو",
    "paths": [
      "/surveillance"
    ],
    "stepsFr": [
      "Avec un compte administrateur ou gérant, ouvrez Administration puis Vidéosurveillance.",
      "Utilisez l’instance locale de Mon Magasin reliée à la passerelle vidéo configurée.",
      "Si aucune caméra n’apparaît, vérifiez avec l’administrateur la configuration locale et les autorisations.",
      "Sur Vercel, un message d’indisponibilité du flux local est normal."
    ],
    "stepsAr": [
      "بحساب مسؤول أو مدير افتح الإدارة ثم المراقبة بالفيديو.",
      "استخدم النسخة المحلية من متجري المتصلة ببوابة الفيديو المعدة.",
      "إذا لم تظهر كاميرات تحقق مع المسؤول من الإعدادات المحلية والصلاحيات.",
      "ظهور رسالة عدم توفر البث المحلي على Vercel أمر طبيعي."
    ],
    "noteFr": "Ne publiez pas les mots de passe ni les adresses privées des caméras. Le matériel doit être configuré avant utilisation.",
    "noteAr": "لا تنشر كلمات المرور أو العناوين الخاصة بالكاميرات. يجب إعداد الأجهزة قبل الاستخدام."
  },
  {
    "id": "backup",
    "icon": "💾",
    "fr": "Sauvegarder et sécuriser les données",
    "ar": "نسخ البيانات احتياطيا وتأمينها",
    "paths": [],
    "stepsFr": [
      "Exportez régulièrement les listes et journaux disponibles.",
      "Demandez à l’administrateur de vérifier les sauvegardes de la base PostgreSQL et leur possibilité de restauration.",
      "Avant une mise à niveau, créez une sauvegarde et testez les changements sur une version de prévisualisation.",
      "Déconnectez-vous des appareils partagés et ne communiquez pas vos mots de passe."
    ],
    "stepsAr": [
      "صدر القوائم والسجلات المتاحة بانتظام.",
      "اطلب من المسؤول التحقق من نسخ قاعدة PostgreSQL الاحتياطية وإمكانية استعادتها.",
      "قبل التحديث أنشئ نسخة احتياطية واختبر التغييرات في نسخة معاينة.",
      "سجل الخروج من الأجهزة المشتركة ولا تشارك كلمات المرور."
    ],
    "noteFr": "Un export Excel ne remplace pas une sauvegarde complète. Une sauvegarde automatique Google Drive ne doit pas être considérée active sans vérification.",
    "noteAr": "تصدير Excel لا يعوض النسخة الاحتياطية الكاملة. لا تعتبر النسخ التلقائي إلى Google Drive مفعلا دون تحقق."
  },
  {
    "id": "trouble",
    "icon": "❓",
    "fr": "PC, iPhone et dépannage",
    "ar": "الحاسوب وآيفون وحل المشاكل",
    "paths": [],
    "stepsFr": [
      "Sur PC, utilisez le navigateur ou l’installation locale disponible. Sur iPhone, ouvrez l’adresse de votre instance dans Safari.",
      "Si un menu est absent, vérifiez votre rôle et ouvrez la catégorie correspondante. Faites défiler les tableaux horizontalement si nécessaire.",
      "Si une mise à jour ne s’affiche pas, rechargez la page et vérifiez le numéro Build en bas du menu.",
      "En cas d’erreur de connexion ou d’enregistrement persistante, notez le message et la version puis contactez l’administrateur."
    ],
    "stepsAr": [
      "على الحاسوب استخدم المتصفح أو النسخة المحلية المتاحة. على آيفون افتح عنوان النسخة في Safari.",
      "إذا غابت قائمة تحقق من دورك وافتح الفئة المناسبة. مرر الجداول أفقيا عند الحاجة.",
      "إذا لم يظهر تحديث أعد تحميل الصفحة وتحقق من رقم Build أسفل القائمة.",
      "عند استمرار خطأ الدخول أو الحفظ سجل الرسالة ورقم النسخة واتصل بالمسؤول."
    ],
    "noteFr": "Ne réinitialisez pas la base de données pour résoudre une erreur d’affichage.",
    "noteAr": "لا تعد تهيئة قاعدة البيانات لحل خطأ في العرض."
  }
];
export default function HelpTutorials({lang,links}:{lang:'fr'|'ar';links:Nav[]}){
 const rtl=lang==='ar';
 const tr=(fr:string,ar:string)=>rtl?ar:fr;
 const [q,setQ]=useState('');
 const [open,setOpen]=useState<string[]>(['navigation']);
 const normalize=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
 const query=normalize(q);
 const visible=tutorials.filter(t=>!query||normalize([t.fr,t.ar,...t.stepsFr,...t.stepsAr,t.noteFr||'',t.noteAr||''].join(' ')).includes(query));
 return <div className="min-w-0 max-w-5xl mx-auto space-y-4">
  <header className="bg-white rounded-xl border p-4 sm:p-6 space-y-2"><h1 className="text-2xl font-bold text-blue-900">📖 {tr('Guide et tutoriels','دليل الاستخدام والشروحات')}</h1><p className="text-gray-700">{tr('Apprenez à utiliser Mon Magasin, étape par étape. Les accès directs dépendent de votre rôle.','تعلم استخدام متجري خطوة بخطوة. تختلف الروابط المباشرة حسب دورك.')}</p>
  <label className="block font-medium">{tr('Rechercher dans l’aide','البحث في المساعدة')}<input type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder={tr('Ex. logo, CIN, facture…','مثال: شعار، بطاقة، فاتورة…')} className="block mt-2 w-full border rounded-lg p-3"/></label>
  <div className="flex flex-wrap gap-2 print:hidden"><a href="/guides/serveur-hybride.html" download="Guide-Serveur-Mon-Magasin.html" className="bg-green-700 text-white rounded-lg px-3 py-2">{tr("⬇️ Guide serveur hors ligne","⬇️ دليل الخادم دون إنترنت")}</a><button type="button" onClick={()=>setOpen(visible.map(t=>t.id))} className="bg-blue-700 text-white rounded-lg px-3 py-2">{tr('Tout ouvrir','فتح الكل')}</button><button type="button" onClick={()=>setOpen([])} className="border rounded-lg px-3 py-2">{tr('Tout fermer','إغلاق الكل')}</button></div></header>
  <p role="status" className="text-sm text-gray-600">{visible.length} {tr('tutoriel(s)','شرح')}</p>
  {visible.map(t=>{const expanded=open.includes(t.id)||!!query;const direct=t.paths.map(path=>links.find(l=>l.href===path)).filter((l):l is Nav=>!!l);const note=rtl?t.noteAr:t.noteFr;return <section key={t.id} className="bg-white border rounded-xl overflow-hidden">
   <h2><button type="button" aria-expanded={expanded} aria-controls={'tutorial-'+t.id} onClick={()=>{if(query){setQ('');setOpen([t.id]);}else setOpen(o=>o.includes(t.id)?o.filter(id=>id!==t.id):[...o,t.id]);}} className="flex items-center gap-3 w-full text-start p-4 bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold"><span aria-hidden="true">{t.icon}</span><span className="flex-1">{rtl?t.ar:t.fr}</span><span aria-hidden="true">{expanded?'−':'+'}</span></button></h2>
   <div id={'tutorial-'+t.id} hidden={!expanded} className="p-4 space-y-4"><ol className="space-y-3">{(rtl?t.stepsAr:t.stepsFr).map((step,i)=><li key={i} className="flex gap-3 items-start"><span className="shrink-0 bg-blue-800 text-white rounded-full w-7 h-7 flex items-center justify-center font-bold text-sm" aria-hidden="true">{i+1}</span><span className="min-w-0 text-gray-800">{step}</span></li>)}</ol>
    {note&&<p className="border border-amber-200 bg-amber-50 text-amber-950 rounded-lg p-3 text-sm"><strong>{tr('À savoir :','ملاحظة:')}</strong> {note}</p>}
    {!!direct.length&&<div className="flex flex-wrap gap-2 print:hidden">{direct.map(l=><Link key={l.href} href={l.href} className="bg-blue-700 text-white px-3 py-2 rounded-lg text-sm">{tr('Ouvrir','فتح')} {l.label}</Link>)}</div>}
   </div>
  </section>})}
  {!visible.length&&<p className="p-4 border rounded-xl bg-white">{tr('Aucun tutoriel trouvé. Essayez un autre mot.','لم يتم العثور على شرح. جرب كلمة أخرى.')}</p>}
 </div>;
}
