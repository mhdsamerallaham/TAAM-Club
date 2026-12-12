export interface MenuCategorySeoConfig {
  slug: string;
  categoryId: string;
  title: string;
  description: string;
  h1: string;
  subtitle: string;
  intro: string;
  shortLabel: string;
  faqs: Array<{ q: string; a: string }>;
}

export const MENU_CATEGORY_SEO_PAGES: MenuCategorySeoConfig[] = [
  {
    slug: 'smash-burger',
    categoryId: 'cat-signature-burgers',
    shortLabel: 'Smash Burger',
    title: 'TAAM Club Smash Burger Menü ve Fiyatları | Gaziosmanpaşa',
    description:
      'TAAM Club (Taam by Güzide Mertcan) smash burger çeşitleri ve güncel fiyatları: Kastamonu Ateşi, Trüflü Mantarlı, Füme Kaburgalı, Taam İmza Burger. 80g, 160g, 240g.',
    h1: 'TAAM Club Smash Burger Çeşitleri ve Fiyatları',
    subtitle: 'S (80 g), M (160 g) ve L (240 g) seçenekleriyle yüksek ısıda mühürlenmiş %100 yerli dana smash burgerler.',
    intro:
      'TAAM Club (Taam by Güzide Mertcan) mutfağında her smash burger, sipariş anında yüksek ısıdaki ızgarada mühürlenerek dışı karamelize, içi sulu kalacak şekilde hazırlanır. Tüm smash burgerlerimiz patates kızartması ile servis edilir; Kastamonu pastırmalı, trüflü mantarlı, füme kaburgalı ve Meksika acılı imza seçenekleriyle İstanbul Gaziosmanpaşa TEM Cadde AVM’de sizi bekliyor.',
    faqs: [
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
    title: 'TAAM Club Tavuk Burger Menü ve Fiyatları | Gaziosmanpaşa',
    description:
      '24 saat marine edilmiş çıtır tavuk burgerler: Ranch Soslu, Acı Reçelli, Classic, Coleslaw ve Şavarma Burger güncel fiyatları TAAM Club menüsünde.',
    h1: 'TAAM Club Tavuk Burger Çeşitleri ve Fiyatları',
    subtitle: '24 saat özel marinasyonlu çıtır tavuk but fileto ve ev yapımı imza soslarla hazırlanan gurme tavuk burgerler.',
    intro:
      'TAAM Club tavuk burgerleri 24 saat boyunca özel baharat ve marinasyon karışımında dinlendirilen tavuk but filetosundan hazırlanır. Ranch soslu, ev yapımı acı reçelli, taze coleslaw salatalı, klasik TAAM soslu ve Orta Doğu esintili Şavarma Burger seçeneklerimizle her damak tadına hitap ediyoruz.',
    faqs: [
      {
        q: 'TAAM Club tavuk burger fiyatları ne kadar?',
        a: 'Tavuk burger çeşitlerimiz 510 TL ile 620 TL arasında değişmektedir.',
      },
      {
        q: 'Acılı tavuk burger seçeneğiniz var mı?',
        a: 'Evet, harissa sos ve ev yapımı acı reçel ile hazırlanan Acı Reçelli (Spicy Jam) Tavuk Burger acı severlerin favorisidir.',
      },
    ],
  },
  {
    slug: 'citir-tavuk',
    categoryId: 'cat-crispy-chicken',
    shortLabel: 'Çıtır Tavuk',
    title: 'TAAM Club Çıtır Tavuk & Kanat Fiyatları | Gaziosmanpaşa',
    description:
      '24 saat marine edilmiş çıtır tavuk kanat, çıtır tavuk parçaları ve çıtır tavuk dürüm (wrap) güncel porsiyon ve fiyatları TAAM Club’ta.',
    h1: 'TAAM Club Çıtır Tavuk & Kanat Çeşitleri ve Fiyatları',
    subtitle: 'Dışı altın sarısı çıtır kaplamalı, içi sulu 6, 10 ve 14 adetlik paylaşım seçenekleriyle.',
    intro:
      'Özel 24 saat marinasyon tekniğimizle hazırlanan Çıtır Kanat, Çıtır Tavuk Parçaları ve Lübnan ekmeğinde Çıtır Tavuk Dürüm, tercih edeceğiniz el yapımı TAAM soslarıyla (Ranch, Ballı Hardal, Barbekü, Harissa, Trüflü Sos) birlikte servis edilir.',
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
    title: 'TAAM Club Pizza Menü ve Fiyatları | Taş Fırın Gurme Pizzalar',
    description:
      'Uzun fermentasyonlu 180g hamurla Kastamonu Pastırmalı, Sucuklu, Trüflü Mantarlı, Dört Peynirli, Dubai Pizza ve Çikolatalı Pizza fiyatları.',
    h1: 'TAAM Club Gurme Pizza Çeşitleri ve Fiyatları',
    subtitle: 'Uzun fermentasyonlu 180 g özel hamur, yerel gurme peynirler ve taş fırın lezzeti.',
    intro:
      'Uzun fermentasyonlu hafif hamurumuzla hazırlanan pizzalarımız; Margherita’dan Kastamonu Pastırmalı ve Sucuklu pizzaya, Trüflü Mantarlı ve Dört Peynirli seçeneklerden viral Dubai Pizza ve Çikolatalı Pizza’ya kadar geniş bir yelpaze sunar.',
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
    title: 'TAAM Club Panuozzo Çeşitleri ve Fiyatları | İstanbul Gaziosmanpaşa',
    description:
      'İtalyan sokak lezzeti Panuozzo TAAM Club’ta! 180 g taş fırın hamuruyla Sosisli, Acılı Tavuklu, Caprese Classic ve Etli Panuozzo fiyatları.',
    h1: 'TAAM Club Panuozzo Çeşitleri ve Fiyatları',
    subtitle: 'Taş fırından çıkan 180 g uzun fermentasyonlu sıcak pizza ekmeği arasında gurme İtalyan sandviç deneyimi.',
    intro:
      'İtalya’nın Napoli bölgesinden doğan Panuozzo, pizza hamurunun sandviç formunda taş fırında pişirilip sıcak gurme malzemelerle doldurulmasıyla hazırlanır. TAAM Club’ta (Taam by Güzide Mertcan) 180 g özel hamurla hazırlanan Sosisli, Acılı Tavuklu, Caprese Classic ve Kastamonu pastırmalı Etli Panuozzo çeşitlerini taze taze deneyimleyebilirsiniz.',
    faqs: [
      {
        q: 'Panuozzo nedir ve kaç gram hamurla hazırlanır?',
        a: 'Panuozzo, uzun fermentasyonlu 180 g pizza hamurunun taş fırında iki kez pişirilerek çıtır ekmek formuna getirilmesi ve gurme iç malzemelerle doldurulmasıyla hazırlanan İtalyan sandviçidir.',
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
    title: 'TAAM Club Kahvaltı Tabakları ve Fiyatları | Gaziosmanpaşa',
    description:
      'Gaziosmanpaşa’da kahvaltı: Ekşi Mayalı, Kruvasanlı, Simitli, Sosisli Kruvasanlı Kahvaltı, French Toast, Yumurtalı Ekmek, Pişi ve Pancake fiyatları.',
    h1: 'TAAM Club Kahvaltı Tabakları ve Fiyatları',
    subtitle: 'Her gün 10:00’dan itibaren sıcak kruvasanlar, ekşi mayalı tabaklar, dev pişi ve taze çay eşliğinde güne başlangıç.',
    intro:
      'TAAM Club (Taam by Güzide Mertcan) kahvaltı menüsü; Ekşi Mayalı Kahvaltı, Kruvasanlı ve Sosisli Kruvasanlı Kahvaltı, Simitli Kahvaltı, Yumurtalı Ekmek, Tarçınlı French Toast, Pişi ve meyveli Pancake seçenekleriyle Gaziosmanpaşa TEM Cadde AVM’de hafta içi ve hafta sonu taze kahvaltı keyfi sunar.',
    faqs: [
      {
        q: 'TAAM Club kahvaltı saat kaçta başlıyor?',
        a: 'Restoranımız her gün 10:00’da açılır ve kahvaltı tabaklarımız gün içinde taze olarak hazırlanır.',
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
    title: 'TAAM Club Salata Bar & Garnitür Fiyatları | Kendi Kaseni Yap',
    description:
      'Kendi Kaseni Kendin Yap Salata Bar, Mac & Cheese, Coleslaw, Fırınlanmış Patates, Domatesli Bulgur Pilavı ve günlük mezelerin güncel fiyatları.',
    h1: 'TAAM Club Salata Bar & Gurme Garnitürler',
    subtitle: 'Taze yeşillikler ve günlük hazırlanan mezelerle kendi salata kaseni kendin oluştur.',
    intro:
      'Hafif ve besleyici bir öğün arayanlar için Kendi Kaseni Kendin Yap Salata Bar’ımız ile taze yeşilliklerden gurme malzemelere dilediğiniz kombini oluşturabilirsiniz. Ayrıca Mac & Cheese, Coleslaw, Patates Püresi, Domatesli Bulgur Pilavı, Tereyağlı Nohutlu Pilav ve el yapımı soslarımız her ana yemeğe eşlik eder.',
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
