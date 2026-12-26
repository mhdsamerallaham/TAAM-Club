export interface MenuCategorySeoConfig {
  slug: string;
  categoryId: string;
  title: string;
  titleEn?: string;
  description: string;
  descriptionEn?: string;
  h1: string;
  h1En?: string;
  subtitle: string;
  subtitleEn?: string;
  intro: string;
  introEn?: string;
  shortLabel: string;
  shortLabelEn?: string;
  relatedBlogSlugs?: string[];
  faqs: Array<{ q: string; a: string }>;
}

export const MENU_CATEGORY_SEO_PAGES: MenuCategorySeoConfig[] = [
  {
    slug: 'smash-burger',
    categoryId: 'cat-signature-burgers',
    shortLabel: 'Smash Burger',
    shortLabelEn: 'Smash Burgers',
    title: 'Gaziosmanpaşa Smash Burger Menü ve Fiyatları | TAAM Club',
    titleEn: 'Smash Burger in Gaziosmanpasa | TAAM Club Menu & Prices',
    description:
      'Gaziosmanpaşa smash burger çeşitleri ve fiyatları: Kastamonu Ateşi, Trüflü Mantarlı, Füme Kaburgalı ve Taam İmza Burger. Menü ve rezervasyon.',
    descriptionEn:
      'Explore TAAM Club smash burgers in Gaziosmanpasa, Istanbul: S (80g), M (160g), and L (240g) prime beef patties with fries. View menu & reserve.',
    h1: 'Gaziosmanpaşa Smash Burger Menü ve Fiyatları | TAAM Club',
    h1En: 'Smash Burgers in Gaziosmanpasa — TAAM Club Menu & Prices',
    subtitle: 'S (80 g), M (160 g) ve L (240 g) seçenekleriyle yüksek ısıda mühürlenmiş %100 yerli dana smash burgerler.',
    subtitleEn: '100% domestic beef smash burgers seared at high heat in S (80g), M (160g), and L (240g) portions.',
    intro:
      'Gaziosmanpaşa (GOP) burger tutkunlarının buluşma noktası TAAM Club (Taam by Güzide Mertcan) mutfağında her smash burger, sipariş anında yüksek ısıdaki ızgarada mühürlenerek dışı karamelize, içi sulu kalacak şekilde hazırlanır. Tek köfte (S - 80 g), çift köfte (M - 160 g) veya üçlü köfte (L - 240 g) porsiyon seçenekleri sayesinde ister hafif bir öğle yemeği ister arkadaş grubu ya da aile sofrasında doyurucu bir akşam yemeği tercih edebilirsiniz. Tüm smash burger çeşitlerimiz patates kızartması ile birlikte servis edilir. Kastamonu çemensiz pastırmalı Kastamonu Ateşi, Kars kaşarlı ve trüf aiolili Trüflü Mantarlı, kuru etli Füme Kaburgalı, karamelize soğanlı Taam İmza Burger ve jalapenolu Meksika Acılı gibi farklı damak zevklerine hitap eden reçetelerle TEM Cadde AVM’de her yaş grubundan misafir için zengin seçenekler sunar.',
    introEn:
      'Every smash burger at TAAM Club is seared to order on a high-heat griddle for caramelized edges and a juicy center. Available in S (80g), M (160g), and L (240g) portions and served with crispy fries, our smash burger lineup suits solo lunches, friend gatherings, and family dinners alike—from truffle mushroom and smoked rib to spicy Mexican and classic signatures.',
    relatedBlogSlugs: ['smash-burger-nedir-taam-signature-smash', 'gaziosmanpasada-gurme-burger-nerede-yenir', 'gurme-burger-nedir-siradan-burgerden-farki'],
    faqs: [
      {
        q: 'Gaziosmanpaşa’da (GOP) smash burger nerede yenir?',
        a: 'Gaziosmanpaşa TEM Cadde AVM (Mevlana Mah. 881. Sk. No:13) içindeki TAAM Club’ta her gün 08:00–23:00 arası S, M ve L gramaj seçenekleriyle %100 dana smash burger yiyebilirsiniz.',
      },
      {
        q: 'TAAM Club smash burger fiyatları ne kadar?',
        a: 'Smash burger fiyatlarımız S (80 g) porsiyon için 530 TL ile 620 TL arasında başlar; M (160 g) ve L (240 g) seçenekleriyle gramaj tercihinize göre sunulur.',
      },
      {
        q: 'Smash burgerlerin yanında patates kızartması geliyor mu?',
        a: 'Evet, TAAM Club’taki tüm smash burger çeşitleri çıtır patates kızartması ile servis edilir.',
      },
    ],
  },
  {
    slug: 'tavuk-burger',
    categoryId: 'cat-chicken-burgers',
    shortLabel: 'Tavuk Burger',
    shortLabelEn: 'Chicken Burgers',
    title: 'TAAM Club Tavuk Burger Menü ve Fiyatları',
    titleEn: 'TAAM Club Crispy Chicken Burgers | Menu & Prices',
    description:
      '24 saat marine edilmiş çıtır tavuk burgerler: Acı Reçelli, Classic Tavuk Burger, Coleslaw Tavuk Burger, Shaurma Burger ve Ranch Soslu. Güncel menü ve yol tarifi.',
    descriptionEn:
      '24-hour marinated crispy chicken burgers at TAAM Club: Ranch, Spicy Jam, Classic, Coleslaw, and Shawarma Chicken Burgers. View menu.',
    h1: 'TAAM Club Tavuk Burger Çeşitleri ve Fiyatları',
    h1En: 'TAAM Club Chicken Burgers & Prices',
    subtitle: '24 saat özel marinasyonlu çıtır tavuk but fileto ve ev yapımı imza soslarla hazırlanan gurme tavuk burgerler.',
    subtitleEn: '24-hour marinated crispy chicken thigh fillets paired with house-made signature sauces.',
    intro:
      'TAAM Club tavuk burgerleri 24 saat boyunca özel baharat ve marinasyon karışımında dinlendirilen tavuk but filetosundan hazırlanır; dışı çıtır, içi sulu dokusunu her ısırıkta korur. Klasik tatları sevenler için Classic Tavuk Burger ve Ranch Soslu, ferah denge arayanlar için Coleslaw Tavuk Burger, acı-tatlı kontrastı sevenler için ev yapımı acı reçelli Acı Reçelli ve Orta Doğu baharatlı lezzet arayanlar için Shaurma Burger seçeneklerimiz mevcuttur. Kırmızı et tercih etmeyen misafirler, arkadaş grupları ve aile sofraları için burger menüsünün en çok tercih edilen alternatiflerindendir.',
    introEn:
      'Our chicken burgers start with chicken thigh fillets marinated for 24 hours in our house spice blend for a crisp exterior and tender interior. Whether you prefer classic ranch, tangy coleslaw, sweet-heat spicy jam, or shawarma-spiced notes, there is a balanced option for every guest at the table.',
    relatedBlogSlugs: ['taam-club-citir-tavuk-yaklasimi', 'el-yapimi-soslarimiz-ve-hikayeleri'],
    faqs: [
      {
        q: 'TAAM Club tavuk burger fiyatları ne kadar?',
        a: 'Tavuk burger çeşitlerimiz 510 TL ile 620 TL arasında değişmektedir.',
      },
      {
        q: 'Acılı tavuk burger seçeneğiniz var mı?',
        a: 'Evet, harissa sos ve ev yapımı acı reçel ile hazırlanan Acı Reçelli tavuk burgerimiz acı severlerin favorisidir.',
      },
    ],
  },
  {
    slug: 'citir-tavuk',
    categoryId: 'cat-crispy-chicken',
    shortLabel: 'Çıtır Tavuk',
    shortLabelEn: 'Crispy Chicken',
    title: 'TAAM Club Çıtır Tavuk & Kanat Menü ve Fiyatları',
    titleEn: 'TAAM Club Crispy Chicken & Wings | Menu & Prices',
    description:
      '24 saat marine edilmiş çıtır tavuk kanat, tavuk parçaları ve çıtır tavuk dürüm porsiyonları. Paylaşımlık seçenekler, menü ve yol tarifi.',
    descriptionEn:
      '24-hour marinated crispy wings, chicken tenders, and wraps in 6, 10, and 14-piece sharing portions with house sauces at TAAM Club.',
    h1: 'TAAM Club Çıtır Tavuk & Kanat Çeşitleri ve Fiyatları',
    h1En: 'TAAM Club Crispy Chicken & Wings',
    subtitle: 'Dışı altın sarısı çıtır kaplamalı, içi sulu 6, 10 ve 14 adetlik paylaşım seçenekleriyle.',
    subtitleEn: 'Golden crispy coating and juicy meat in 6, 10, and 14-piece sharing boxes.',
    intro:
      'Özel 24 saat marinasyon tekniğimizle hazırlanan Çıtır Kanat, Çıtır Tavuk Parçaları ve Lübnan ekmeğinde Çıtır Tavuk Dürüm; tek kişilik öğünlerden kalabalık arkadaş ve aile masalarının ortasına koyulacak paylaşımlık kutulara kadar 6, 10 ve 14 adetlik porsiyonlarla sunulur. Her kutu, tercih edeceğiniz el yapımı TAAM soslarıyla (Ranch, Ballı Hardal, Barbekü, Harissa, Trüflü Sos) birlikte servis edilir. Dışı gevrek, içi sulu yapısıyla çocuklardan yetişkinlere masadaki herkesin kolayca paylaşabileceği bir lezzettir.',
    introEn:
      'Marinated for 24 hours, our Crispy Wings, Crispy Chicken Tenders, and Crispy Chicken Wraps come in 6, 10, and 14-piece sizes—ideal for sharing across family tables or friend groups with our house-made dipping sauces.',
    relatedBlogSlugs: ['taam-club-citir-tavuk-yaklasimi', 'el-yapimi-soslarimiz-ve-hikayeleri'],
    faqs: [
      {
        q: 'Çıtır Kanat ve Çıtır Tavuk Parçaları kaç adet olarak servis edilir?',
        a: 'Her iki ürünümüz de 6 adet (+1 sos), 10 adet (+2 sos) ve 14 adet (+3 sos) porsiyon seçenekleriyle sunulur.',
      },
    ],
  },
  {
    slug: 'cevirme-tavuk',
    categoryId: 'cat-rotisserie',
    shortLabel: 'Çevirme Tavuk',
    title: 'TAAM Club Çevirme (Rotisserie) Tavuk Fiyatları | Gaziosmanpaşa',
    description:
      'Rotisserie tekniğiyle ağır ağır pişmiş bütün tavuk aile kutusu, 3 mezeli yarım tavuk, bowl yarım tavuk ve tavuklu pilav fiyatları.',
    h1: 'TAAM Club Çevirme (Rotisserie) Tavuk Çeşitleri ve Fiyatları',
    subtitle: 'Ağır ağır çevrilerek nar gibi kızarmış, dışı çıtır içi lokum gibi rotisserie tavuk tabakları.',
    intro:
      'TAAM Club rotisserie fırınında ağır ağır pişirilen çevirme tavuklarımız; 4 kişilik Bütün Tavuk Aile Kutusu, günlük taze mezeli 3 Mezeli Yarım Tavuk, Bowl Yarım Tavuk ve klasik Tavuklu Pilav seçenekleriyle Gaziosmanpaşa’da hem tek kişilik hem aile boyu doyurucu sofralar kurar.',
    faqs: [
      {
        q: 'Bütün Tavuk Aile Kutusu kaç kişiliktir ve içinde neler var?',
        a: 'Bütün Tavuk Aile Kutusu (980 TL) 1 bütün çevirme tavuk, seçeceğiniz 3 garnitür ve Lübnan ekmeğiyle 4 kişilik paylaşım için hazırlanır.',
      },
    ],
  },
  {
    slug: 'pizza',
    categoryId: 'cat-pizza',
    shortLabel: 'Pizzalar',
    shortLabelEn: 'Pizzas',
    title: 'İstanbul Pizza Menüsü & 72 Saat Dinlenmiş Hamur | TAAM Club',
    titleEn: '72-Hour Cold-Fermented Pizza in Istanbul | TAAM Club Menu',
    description:
      '72 saat soğukta dinlenmiş, dışı çıtır içi havadar 180 g hamurla Margherita, Kastamonu Pastırmalı, Dört Peynirli, Trüflü Mantarlı ve Dubai Pizza.',
    descriptionEn:
      '72-hour cold-fermented 180g dough pizzas in Istanbul: Margherita, Truffle Fungi, Quattro Formaggi, Kastamonu Pastrami, and Dubai & Chocolate pizzas.',
    h1: 'İstanbul 72 Saat Dinlenmiş Pizza Çeşitleri ve Fiyatları | TAAM Club',
    h1En: '72-Hour Cold-Fermented Pizzas & Prices in Istanbul',
    subtitle: '72 saat soğuk fermantasyonla dinlendirilmiş, dışı çıtır içi havadar 180 g özel hamur ve seçkin malzemeler.',
    subtitleEn: '72-hour cold-fermented 180g dough—crisp outside, airy inside, and topped with curated local cheeses.',
    intro:
      '72 saat soğukta dinlendirilmiş 180 g özel hamurumuzla hazırlanan TAAM Club pizzaları; daha derin aromalı, dışı çıtır içi havadar ve genellikle daha kolay sindirilen hafif bir yapı sunar. Klasik Margherita ve Dört Peynirli seçeneklerden Kastamonu Pastırmalı, Sucuklu, Barbekü Çıtır Tavuklu, Sebzeli ve Trüflü Mantarlı gurme tariflere; yemek sonrası tatlı paylaşımı içinse Antep fıstığı kremalı Dubai Pizza ve meyveli Çikolatalı Pizza çeşitlerine kadar her zevke uygun bir dilim bulabilirsiniz.',
    introEn:
      'Prepared with 180g dough cold-fermented for 72 hours, TAAM Club pizzas offer deeper aroma, a crisp exterior, an airy crumb, and lighter digestion—from classic Margherita and Quattro Formaggi to Truffle Fungi, Kastamonu Pastrami, BBQ Chicken, and shareable Dubai and Chocolate Pizzas.',
    relatedBlogSlugs: ['dubai-cikolatasi-pizzasi-istanbul-taam-club', 'istanbulda-pizza-72-saat-soguk-fermantasyon-hamur-taam-club', 'panuozzo-nedir-italyan-ekmegi-taam-yorumu'],
    faqs: [
      {
        q: 'TAAM Club pizza fiyatları ne kadar?',
        a: 'Pizza fiyatlarımız 530 TL (Margherita) ile 950 TL (Kastamonu Pastırmalı Pizza) arasında değişmektedir.',
      },
      {
        q: 'Tatlı pizza çeşitleriniz var mı?',
        a: 'Evet, Antep fıstığı kremalı ve çıtır kadayıflı Dubai Pizza (940 TL) ve muz, çilek, file bademli Çikolatalı Pizza (740 TL) tatlı pizza seçeneklerimizdir.',
      },
    ],
  },
  {
    slug: 'panuozzo',
    categoryId: 'cat-panuozzo',
    shortLabel: 'Panuozzo',
    shortLabelEn: 'Panuozzo',
    title: 'TAAM Club Panuozzo Çeşitleri ve Fiyatları',
    titleEn: 'TAAM Club Panuozzo Sandwiches & Prices | Istanbul',
    description:
      'İtalyan sokak lezzeti Panuozzo TAAM Club’ta! 180 g özel hamurla Sosisli, Acılı Tavuklu, Caprese Classic ve Etli Panuozzo menüsü.',
    descriptionEn:
      'Discover Italian-style Panuozzo sandwiches at TAAM Club Istanbul: 180g fresh pizza-dough bread filled with gourmet meats, chicken, or Caprese.',
    h1: 'TAAM Club Panuozzo Çeşitleri ve Fiyatları',
    h1En: 'TAAM Club Panuozzo Selection & Prices',
    subtitle: '180 g uzun fermentasyonlu sıcak pizza ekmeği arasında gurme İtalyan sandviç deneyimi.',
    subtitleEn: 'Warm 180g slow-fermented pizza-dough bread filled with fresh gourmet ingredients.',
    intro:
      'İtalya’nın Napoli bölgesinden doğan ve geleneksel olarak odun fırınında pişirilen Panuozzo, pizza hamurunun sandviç formunda hazırlanıp sıcak gurme malzemelerle doldurulmasıyla ortaya çıkar. TAAM Club’ta (Taam by Güzide Mertcan) 180 g uzun fermentasyonlu özel hamurla hazırlanan Sosisli, Acılı Tavuklu, Caprese Classic ve Kastamonu pastırmalı Etli Panuozzo çeşitlerini taze taze deneyimleyebilirsiniz. Hem pratik bir öğle yemeği hem de masada paylaşılarak denenebilecek doyurucu bir alternatiftir.',
    introEn:
      'Originating in the Naples region of Italy where it is traditionally baked in wood-fired ovens, panuozzo turns pizza dough into a warm, crisp sandwich. At TAAM Club, our 180g slow-fermented dough is filled to order with Spicy Chicken, Caprese Classic, Sausage, or Kastamonu Pastrami.',
    relatedBlogSlugs: ['panuozzo-nedir-italyan-ekmegi-taam-yorumu', 'taam-club-menusu-ilk-kez-gelenler-rehberi'],
    faqs: [
      {
        q: 'Panuozzo nedir ve kaç gram hamurla hazırlanır?',
        a: 'Panuozzo, İtalya kökenli, uzun fermentasyonlu 180 g pizza hamurunun çıtır sandviç ekmeği formunda pişirilip sıcak gurme iç malzemelerle doldurulmasıyla hazırlanan bir sandviçtir.',
      },
      {
        q: 'TAAM Club Panuozzo fiyatları ne kadar?',
        a: 'Acılı Tavuklu ve Caprese Classic Panuozzo 640 TL, Sosisli Panuozzo 670 TL, Kastamonu pastırmalı Etli Panuozzo ise 940 TL’dir.',
      },
    ],
  },
  {
    slug: 'kahvalti',
    categoryId: 'cat-breakfast',
    shortLabel: 'Kahvaltı',
    shortLabelEn: 'Breakfast',
    title: 'Gaziosmanpaşa Kahvaltı Mekanları & Menü | TAAM Club (08:00)',
    titleEn: 'Breakfast in Gaziosmanpasa | TAAM Club Plates & Prices',
    description:
      'Gaziosmanpaşa kahvaltı mekanları: her gün 08:00’den itibaren Ekşi Mayalı, Kruvasanlı, Simitli Kahvaltı, Pişi, French Toast ve Pancake.',
    descriptionEn:
      'Start your day from 08:00 at TAAM Club in Gaziosmanpasa with Sourdough, Croissant, and Simit Breakfast plates, French Toast, Pisi, and Pancakes.',
    h1: 'Gaziosmanpaşa Kahvaltı Menüsü ve Fiyatları | TAAM Club',
    h1En: 'Breakfast in Gaziosmanpasa — TAAM Club Menu & Prices',
    subtitle: 'Sıcak kruvasanlar, ekşi mayalı tabaklar, pişi, pancake ve taze çay eşliğinde güne başlangıç.',
    subtitleEn: 'Warm croissants, sourdough plates, pisi, pancakes, and fresh tea.',
    intro:
      'TAAM Club (Taam by Güzide Mertcan) kahvaltı menüsü; hafta içi sakin bir sabah kahvaltısından hafta sonu aile ve arkadaş buluşmalarına kadar farklı tercihlere göre düzenlenmiştir. Ekşi Mayalı Kahvaltı, Kruvasanlı ve Sosisli Kruvasanlı Kahvaltı, Simitli Kahvaltı ve Yumurtalı Ekmek gibi tuzlu tabakların yanı sıra; Tarçınlı French Toast, sıcak Pişi ve meyveli Pancake gibi tatlı kahvaltı alternatifleri de tek masada buluşur. Seçili kahvaltı tabaklarına 2 adet taze demlenmiş çay dahildir.',
    introEn:
      'TAAM Club’s breakfast menu brings both savory and sweet morning favorites to one table—from Sourdough, Croissant, and Simit plates to Cinnamon French Toast, warm Pisi, and fruit Pancakes, with tea included on select plates.',
    relatedBlogSlugs: ['gaziosmanpasa-kahvalti-taam-club-kahvalti-menusu', 'taam-club-menu-fiyatlari-2026', 'taam-club-menusu-ilk-kez-gelenler-rehberi'],
    faqs: [
      {
        q: 'Gaziosmanpaşa kahvaltı mekanları arasında TAAM Club’ta neler var?',
        a: 'Gaziosmanpaşa TEM Cadde AVM içindeki TAAM Club’ta her gün 08:00’den itibaren Ekşi Mayalı Kahvaltı, Kruvasanlı & Sosisli Kruvasanlı Kahvaltı, Simitli Kahvaltı, Pişi, Yumurtalı Ekmek, Tarçınlı French Toast ve Amerikan Pancake servis edilir.',
      },
      {
        q: 'TAAM Club kahvaltı saat kaçta başlıyor?',
        a: 'Restoranımız her gün 08:00’de açılır ve kahvaltı tabaklarımız gün içinde taze olarak hazırlanır.',
      },
      {
        q: 'TAAM Club kahvaltı fiyatları ne kadar?',
        a: 'Kahvaltı tabaklarımız 680 TL (Pişi) ile 860 TL (Ekşi Mayalı Kahvaltı) arasında değişmektedir; seçili tabaklara 2 adet çay dahildir.',
      },
    ],
  },
  {
    slug: 'cocuk-menusu',
    categoryId: 'cat-kids',
    shortLabel: 'Çocuk Menüsü',
    title: 'TAAM Club Çocuk Menüsü ve Fiyatları | Aile Dostu Restoran',
    description:
      'Çocuklar için katkısız et ve tavuk burger, patates kızartması ve ayran içeren TAAM Club Çocuk Menüsü fiyatları. Gaziosmanpaşa aile restoranı.',
    h1: 'TAAM Club Çocuk Menüsü ve Fiyatları',
    subtitle: 'Minik misafirlerimiz için taze hazırlanmış Et Burger ve Tavuk Burger menüleri — patates kızartması ve ayran dahil.',
    intro:
      'Ailece keyifli bir yemek deneyimi için çocuklara özel hazırladığımız Çocuk Menüsü Et Burger ve Çocuk Menüsü Tavuk Burger; taze marul, domates, kornişon turşusu, çıtır patates kızartması ve ayran ile tam ve dengeli bir öğün sunar.',
    faqs: [
      {
        q: 'TAAM Club Çocuk Menüsü fiyatı ne kadar ve içinde neler var?',
        a: 'Hem Çocuk Menüsü Et Burger hem de Çocuk Menüsü Tavuk Burger 490 TL’dir; yanında patates kızartması ve ayran dahildir.',
      },
    ],
  },
  {
    slug: 'salata-bar',
    categoryId: 'cat-salad-sides',
    shortLabel: 'Salata Bar & Garnitürler',
    shortLabelEn: 'Salad Bar & Sides',
    title: 'TAAM Club Salata Bar & Garnitür Menü ve Fiyatları',
    titleEn: 'TAAM Club Salad Bar & Sides | Menu & Prices',
    description:
      'Kendi Kaseni Kendin Yap Salata Bar, Mac & Cheese, Coleslaw, Fırınlanmış Patates ve günlük mezeler. Güncel menü ve yol tarifi.',
    descriptionEn:
      'Build-your-own Salad Bar, Mac & Cheese, Coleslaw, baked potatoes, and daily mezes at TAAM Club Istanbul. View menu.',
    h1: 'TAAM Club Salata Bar & Gurme Garnitürler',
    h1En: 'TAAM Club Salad Bar & Gourmet Sides',
    subtitle: 'Taze yeşillikler ve günlük hazırlanan mezelerle kendi salata kaseni kendin oluştur.',
    subtitleEn: 'Fresh greens and daily sides to build your own balanced salad bowl.',
    intro:
      'Hafif ve dengeli bir öğün arayan misafirler için Kendi Kaseni Kendin Yap Salata Bar’ımız, taze yeşillikler ve günlük hazırlanan malzemelerle kişisel kombinasyonlar oluşturmaya olanak tanır. Aile veya arkadaş masasında bir kişi burger ya da pizza tercih ederken diğer misafirler salata kasesi veya sıcak garnitürlerle kendi öğününü seçebilir. Mac & Cheese, Coleslaw, Patates Püresi, Domatesli Bulgur Pilavı, Tereyağlı Nohutlu Pilav ve el yapımı soslarımız da hem tek başına hem ana yemeklerin yanında paylaşım için idealdir.',
    introEn:
      'For guests looking for a lighter meal alongside burgers or pizzas at the same table, our Build-Your-Own Salad Bar pairs fresh greens with daily toppings, complemented by shareable sides like Mac & Cheese, Coleslaw, and daily pilafs.',
    relatedBlogSlugs: ['el-yapimi-soslarimiz-ve-hikayeleri', 'taam-club-menusu-ilk-kez-gelenler-rehberi'],
    faqs: [
      {
        q: 'Kendi Kaseni Kendin Yap Salata Bar fiyatı ne kadar?',
        a: 'Kendi Kaseni Kendin Yap Salata Bar 550 TL’dir; ekstra malzeme eklemek isterseniz 1 çeşit 70 TL’dir.',
      },
    ],
  },
];

export const MENU_CATEGORY_SEO_BY_SLUG = new Map(
  MENU_CATEGORY_SEO_PAGES.map((c) => [c.slug, c]),
);

export const CATEGORY_ID_TO_SEO_SLUG: Record<string, string> = Object.fromEntries(
  MENU_CATEGORY_SEO_PAGES.map((c) => [c.categoryId, c.slug]),
);
