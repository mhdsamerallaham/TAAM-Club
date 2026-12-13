/**
 * TAAM Club — Merkezi SEO & GEO Varlık (Entity) Bilgileri ve Blog İçerikleri
 * NOT: Onaylanmamış veya eksik bilgiler açıkça [BURAYA_BİLGİ] veya [BİLGİ_ONAYI_GEREKLİ]
 * olarak işaretlenmiştir. Onayınız sonrası buradan tek yerden güncellenebilir.
 */

export const SITE_CANONICAL_ORIGIN = 'https://www.taamclub.com';

export const BRAND_ENTITY = {
  name: 'TAAM Club',
  alternateNames: [
    'TAAM',
    'taamclub',
    'TAAM Club by Güzide Mertcan',
    'TAAM Restaurant',
    "Güzide Mertcan'ın Restoranı",
  ],
  tagline: 'by Güzide Mertcan',
  founderName: 'Güzide Mertcan',
  city: 'İstanbul',
  district: 'Gaziosmanpaşa',
  addressShort: 'Mevlana Mah., Gaziosmanpaşa, İstanbul',
  addressFull: 'Mevlana Mahallesi, 881. Sokak, No: 13, Gaziosmanpaşa / İstanbul',
  phone: '+90 539 389 15 37',
  phoneDisplay: '0 (539) 389 15 37',
  email: 'info@taamclub.com',
  hoursDisplayTr: 'Her Gün (Pazartesi–Pazar): 10:00 – 22:00',
  hoursDisplayEn: 'Every Day (Monday–Sunday): 10:00 – 22:00',
  priceRange: '₺₺',
  cuisine: ['Gurme Burger', 'Smash Burger', 'Çıtır Tavuk', 'Taş Fırın Pizza', 'Panuozzo', 'Kahvaltı'],
  openingYear: '2024',
  founderNote:
    'TAAM Club, TV8 MasterChef Türkiye 2019 sezonunu 3. olarak tamamlayan ve MasterChef All Star (2023) kadrosunda yer alan şef, restoran işletmecisi ve yazar Güzide Mertcan’a ait restorandır.',
  googleMapsUrl: 'https://maps.app.goo.gl/NT6mi5H2JUG4ynMF8',
  googleMapsEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d96267.06245838925!2d28.86875567458753!3d41.06143545761176!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x14cab12a1e97f799%3A0x9eb5562c9296d851!2sTAAM!5e0!3m2!1str!2str!4v1793618870913!5m2!1str!2str',
  instagramUrl: 'https://www.instagram.com/taamclub/',
  lastUpdated: '2026-12-01',
};

export interface BlogPost {
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  targetKeyword: string;
  searchIntent: string;
  category: 'Lezzet Rehberi' | 'Menü & Mutfak' | 'Gaziosmanpaşa' | 'Rezervasyon & Deneyim';
  tags: string[];
  author: string;
  publishedAt: string;
  updatedAt: string;
  status: 'published' | 'draft';
  image: string;
  imageAlt: string;
  readTimeMinutes: number;
  directAnswer: string;
  sections: {
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }[];
  faq?: { q: string; a: string }[];
  relatedSlugs: string[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'gaziosmanpasada-gurme-burger-nerede-yenir',
    title: "Gaziosmanpaşa'da Gurme Burger Nerede Yenir? (2026 Fiyat & Menü Rehberi)",
    metaTitle: "Gaziosmanpaşa'da Gurme Burger Nerede Yenir? | TAAM Club (2026)",
    metaDescription:
      "Gaziosmanpaşa TEM Cadde AVM'de smash burger nerede yenir? TAAM Club (Taam by Güzide Mertcan) 80g–240g burger çeşitleri, güncel fiyatları, adres ve saatler.",
    targetKeyword: "gaziosmanpaşa'da gurme burger nerede yenir",
    searchIntent: 'Yerel ticari / keşif',
    category: 'Gaziosmanpaşa',
    tags: ['Gaziosmanpaşa', 'Gurme Burger', 'Smash Burger', 'TEM Cadde AVM', 'İstanbul'],
    author: 'TAAM Club Editör Ekibi',
    publishedAt: '2026-11-20',
    updatedAt: '2026-12-12',
    status: 'published',
    image: '/images/menu/kastamonu-atesi.webp',
    imageAlt: 'TAAM Club Gaziosmanpaşa Kastamonu Ateşi imza smash burger',
    readTimeMinutes: 5,
    directAnswer:
      "Gaziosmanpaşa'da günlük taze hazırlanan smash burger ve el yapımı soslar arıyorsanız, MasterChef Güzide Mertcan'ın restoranı TAAM Club (Taam by Güzide Mertcan) TEM Cadde AVM'de her gün 10:00 – 22:00 saatleri arasında hizmet verir. S (80 g), M (160 g) ve L (240 g) seçenekleriyle 530 TL'den başlayan fiyatlarla patates kızartması dahil servis edilir.",
    sections: [
      {
        heading: "İyi Bir Gurme Smash Burgeri Ne Ayırır?",
        paragraphs: [
          "İstanbul'da burger kültürünün hızla büyümesiyle birlikte misafirler artık yalnızca hızlı bir öğün değil; etin pişirme tekniği, ekmeğin dokusu ve sosların dengesi konusunda tutarlı bir standart bekliyor. Smash burger tekniğinde et, yüksek ısılı döküm yüzeyde hızla mühürlenir; böylece dış katmanda karamelize çıtır bir doku oluşurken iç kısım sulu kalır.",
          "TAAM Club mutfağında tüm burgerler sipariş anında hazırlanır. Tek köfte (S - 80 g), çift köfte (M - 160 g) veya üçlü köfte (L - 240 g) seçenekleri sayesinde ister hafif bir öğle yemeği ister doyurucu bir akşam yemeği tercih edebilirsiniz.",
        ],
      },
      {
        heading: "TAAM Club Gaziosmanpaşa'da Öne Çıkan Burgerler ve 2026 Fiyatları",
        paragraphs: [
          "Tüm smash burger çeşitlerimiz patates kızartması ile birlikte servis edilir. Güncel menüde öne çıkan imza burgerler:",
        ],
        bullets: [
          'Kastamonu Ateşi (590 TL / 760 TL / 930 TL): Smash burger köftesi, burger peyniri, çıtır çemensiz pastırma, taze roka ve ev yapımı ballı hardal mayo sos.',
          'Trüflü Mantarlı (620 TL / 790 TL / 960 TL): Kars kaşarı, trüf yağında sotelenmiş yabani mantar, trüflü aioli sos ve kornişon turşusu.',
          'Füme Kaburgalı (620 TL / 800 TL / 970 TL): Smash burger köftesi, kuru et, küflü peynir ve roka.',
          'Taam İmza Burger (530 TL / 690 TL / 890 TL): Karamelize soğan, mantar, cheddar peyniri, kornişon turşusu ve ranch sos.',
          'Meksika Acılı (530 TL / 690 TL / 860 TL): Meksika fasulyesi, mor soğan, jalapeno, roka ve sriracha sos.',
        ],
      },
      {
        heading: 'Adres, Otopark ve Ulaşım Bilgileri',
        paragraphs: [
          "TAAM Club, İstanbul Gaziosmanpaşa Mevlana Mahallesi, 881. Sokak, No: 13 (TEM Cadde AVM) adresinde yer alır. TEM otoyolu bağlantısı üzerinde olması sayesinde Gaziosmanpaşa, Sultangazi, Eyüpsultan, Bayrampaşa ve Esenler'den araçla veya toplu taşımayla kolayca ulaşılabilir; TEM Cadde AVM otopark imkânı mevcuttur.",
          "Haftanın yedi günü 10:00 – 22:00 saatleri arasında restoran içi oturum ve hızlı gel-al servisi sunulur. Bilgi için 0539 389 15 37 numarasından ulaşabilirsiniz.",
        ],
      },
    ],
    faq: [
      {
        q: "TAAM Club Gaziosmanpaşa saat kaça kadar açık?",
        a: 'TAAM Club haftanın her günü (Pazartesi–Pazar) 10:00 ile 22:00 saatleri arasında açıktır.',
      },
      {
        q: 'Burgerlerde gramaj seçeneği var mı ve patates dahil mi?',
        a: 'Evet. Signature ve Classic Smash Burger çeşitlerinin tamamı S (80 g), M (160 g) ve L (240 g) seçenekleriyle, yanında patates kızartması dahil olarak sunulur.',
      },
    ],
    relatedSlugs: ['taam-club-menu-fiyatlari-2026', 'gurme-burger-nedir-siradan-burgerden-farki', 'panuozzo-nedir-italyan-ekmegi-taam-yorumu'],
  },
  {
    slug: 'taam-club-citir-tavuk-yaklasimi',
    title: "Çıtır Tavuk Nasıl Yapılır? TAAM Club'ın 24 Saat Marinasyon Yaklaşımı",
    metaTitle: "Çıtır Tavuk Nasıl Yapılır? TAAM Club Yaklaşımı | TAAM Club",
    metaDescription:
      'Dışı altın sarısı çıtır, içi sulu tavuk parçaları ve kanatlar nasıl hazırlanır? TAAM Club mutfağının 24 saatlik marinasyon ve servis detayları.',
    targetKeyword: 'çıtır tavuk nasıl yapılır taam',
    searchIntent: 'Bilgilendirici + marka keşfi',
    category: 'Menü & Mutfak',
    tags: ['Çıtır Tavuk', 'Tavuk Burger', 'Kanat', 'Marinasyon'],
    author: 'TAAM Club Editör Ekibi',
    publishedAt: '2026-11-22',
    updatedAt: '2026-12-01',
    status: 'published',
    image: 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=900&q=85',
    imageAlt: 'TAAM Club 24 saat marine edilmiş çıtır tavuk parçaları',
    readTimeMinutes: 4,
    directAnswer:
      'İyi bir çıtır tavuğun sırrı uzun süreli marinasyon, doğru nem dengesi ve sipariş anında kontrollü ısıda kızartmadır. TAAM Club menüsündeki Crispy Chicken Pieces 24 saat özel marinasyonla hazırlanır ve 6, 10 veya 14 adet seçenekleriyle sunulur.',
    sections: [
      {
        heading: 'Neden 24 Saat Marinasyon Önemlidir?',
        paragraphs: [
          'Kısa sürede hazırlanan tavuk kaplamaları genellikle dışta baharatlı kalsa da iç dokuda yavanlaşabilir. 24 saatlik soğuk marinasyon, baharat aromalarının tavuk dokusuna dengeli biçimde işlemesini ve pişirme sırasında nemin korunmasını sağlar.',
          'Bu teknik hem Crispy Chicken Pieces hem de Ranch Sauce, Spicy Jam, Classic ve Coleslaw Tavuk Burger çeşitlerinde aynı çıtırlık standardını korumaya yardımcı olur.',
        ],
      },
      {
        heading: 'TAAM Club Menüsündeki Tavuk Seçenekleri',
        paragraphs: [
          'Kızartma yerine ağır ateşte fırınlanmış lezzet arayan misafirler için menüde Rotisserie Tavuk bölümü de bulunur:',
        ],
        bullets: [
          'Crispy Wings (Çıtır Kanat): 6, 10 veya 14 adet; 1 garnitür ve soslar dahil.',
          'Crispy Chicken Pieces: 24 saat marinasyonlu 6, 10 veya 14 adet çıtır tavuk parçaları.',
          'Crispy Chicken Wrap: Lübnan ekmeği içinde çıtır tavuk, marul ve ranch sos.',
          'Rotisserie Yarım Tavuk Tabağı ve Bütün Tavuk / Aile Kutusu: Ağır ateşte fırınlanmış piliç, Lübnan ekmeği ve garnitürlerle.',
        ],
      },
    ],
    relatedSlugs: ['taam-club-menusu-ilk-kez-gelenler-rehberi', 'el-yapimi-soslarimiz-ve-hikayeleri'],
  },
  {
    slug: 'gurme-burger-nedir-siradan-burgerden-farki',
    title: 'Gurme Burger Nedir? Sıradan Fast-Food Burgerden 5 Temel Farkı',
    metaTitle: 'Gurme Burger Nedir? Sıradan Burgerden Farkları | TAAM Club',
    metaDescription:
      'Gurme smash burgeri sıradan burgerden ayıran ekmek, et, peynir, pişirme tekniği ve el yapımı sos farklarını yakından inceleyin.',
    targetKeyword: 'gurme burger nedir',
    searchIntent: 'Bilgilendirici',
    category: 'Lezzet Rehberi',
    tags: ['Gurme Burger', 'Smash Burger', 'Gastronomi'],
    author: 'TAAM Club Editör Ekibi',
    publishedAt: '2026-11-24',
    updatedAt: '2026-12-01',
    status: 'published',
    image: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=900&q=85',
    imageAlt: 'Trüflü mantarlı gurme smash burger detay görüntüsü',
    readTimeMinutes: 4,
    directAnswer:
      'Gurme burger; dondurulmuş standart köfte ve hazır soslar yerine taze çekilmiş et, tereyağlı brioche ekmek, karakterli yöresel veya olgunlaştırılmış peynirler ve ev yapımı soslarla sipariş anında hazırlanan burger türüdür.',
    sections: [
      {
        heading: 'Sıradan Burger ile Gurme Burger Arasındaki 5 Fark',
        paragraphs: [
          'Bir burgerin "gurme" olarak adlandırılması yalnızca fiyatıyla değil, tabaktaki her bileşenin mutfak standardıyla ilgilidir:',
        ],
        bullets: [
          'Et ve pişirme: Yüksek ısıda mühürlenen taze smash köfte, Maillard reaksiyonu sayesinde yoğun aroma üretir.',
          'Peynir seçimi: Standart eritme dilimlerinin yanı sıra Kars kaşarı, Kars gravyeri veya tütsülü peynir gibi karakterli peynirler kullanılır.',
          'Yöresel malzeme uyumu: Çemensiz Kastamonu pastırması veya yabani mantar gibi ürünler burgerin lezzet profilini zenginleştirir.',
          'Ev yapımı soslar: Trüflü aioli, ballı hardal mayonez, acı reçel (spicy jam) ve harissa gibi mutfakta hazırlanan soslar kullanılır.',
          'Porsiyon şeffaflığı: 80 g, 160 g ve 240 g gibi net gramaj seçenekleri misafire kontrol imkânı sunar.',
        ],
      },
    ],
    relatedSlugs: ['gaziosmanpasada-gurme-burger-nerede-yenir', 'el-yapimi-soslarimiz-ve-hikayeleri'],
  },
  {
    slug: 'taam-club-menusu-ilk-kez-gelenler-rehberi',
    title: 'TAAM Club Menüsü Rehberi: İlk Kez Gelenler İçin Ne Sipariş Edilmeli?',
    metaTitle: 'TAAM Club Menü Rehberi: İlk Kez Gelenler İçin Öneriler',
    metaDescription:
      "TAAM Club'a ilk kez geliyorsanız hangi smash burger, pizza, panuozzo, kahvaltı veya tatlıyı seçmelisiniz? Güncel menü rehberi.",
    targetKeyword: 'taam club menü önerileri',
    searchIntent: 'Ticari / menü inceleme',
    category: 'Menü & Mutfak',
    tags: ['TAAM Club Menü', 'Panuozzo', 'Pizza', 'Tatlı'],
    author: 'TAAM Club Editör Ekibi',
    publishedAt: '2026-11-25',
    updatedAt: '2026-12-01',
    status: 'published',
    image: 'https://images.unsplash.com/photo-1572802419224-296b0aeee0d9?auto=format&fit=crop&w=900&q=85',
    imageAlt: 'TAAM Club menüsünden imza lezzetler',
    readTimeMinutes: 5,
    directAnswer:
      "TAAM Club'a ilk kez gelen misafirler için en çok tercih edilen başlangıç kombinasyonu; ana yemekte Kastamonu Ateşi veya TAAM Burger, paylaşım için Kastamonu Pastırmalı Pizza veya Etli Panuozzo, tatlıda ise Tahin Cinnamon Roll ya da Dubai Pizza'dır.",
    sections: [
      {
        heading: '1. Burger Severler İçin',
        paragraphs: [
          'Kastamonu Ateşi (çemensiz pastırma, taze roka ve ballı hardal mayonez) yöresel dokunuşlu en karakteristik burgerdir. Daha klasik ama zengin bir tat arayanlar için karamelize soğan, mantar ve ranch soslu TAAM Burger ideal bir başlangıçtır.',
        ],
      },
      {
        heading: '2. Taş Fırın Pizza ve Panuozzo Seçenekleri',
        paragraphs: [
          'Tüm pizzalar ve panuozzolar 180 g uzun fermentasyonlu özel hamurla hazırlanır. Kastamonu Sucuklu Pizza, Quattro Formaggi ve Etli Panuozzo paylaşımlı masalarda öne çıkar.',
        ],
      },
      {
        heading: '3. Kahvaltı, Tatlı ve İçecekler',
        paragraphs: [
          'Sabah 10:00 itibarıyla Ekşi Mayalı, Kruvasanlı ve Simitli Kahvaltı tabakları servis edilir. Yemek sonrasında Tahin Cinnamon Roll, Sıcak Elmalı Crumble, Bal Petekli Dondurma ve Sütlü Limonata menünün imza kapanışları arasındadır.',
        ],
      },
    ],
    relatedSlugs: ['gaziosmanpasada-gurme-burger-nerede-yenir', 'taam-club-rezervasyon-rehberi'],
  },
  {
    slug: 'gaziosmanpasada-yeme-icme-rehberi',
    title: "Gaziosmanpaşa'da Yeme-İçme Rehberi: Kahvaltıdan Akşam Yemeğine",
    metaTitle: "Gaziosmanpaşa'da Yeme-İçme Rehberi | TAAM Club",
    metaDescription:
      "İstanbul Gaziosmanpaşa'da kahvaltı, öğle molası, aile yemeği ve kahve-tatlı için gün boyu planlama rehberi.",
    targetKeyword: "gaziosmanpaşa yeme içme rehberi",
    searchIntent: 'Yerel bilgilendirici',
    category: 'Gaziosmanpaşa',
    tags: ['Gaziosmanpaşa', 'İstanbul', 'Kahvaltı', 'Aile Restoranı'],
    author: 'TAAM Club Editör Ekibi',
    publishedAt: '2026-11-26',
    updatedAt: '2026-12-01',
    status: 'published',
    image: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&w=900&q=85',
    imageAlt: 'TAAM Club kahvaltı ve gün boyu yeme-içme sofrası',
    readTimeMinutes: 4,
    directAnswer:
      "Gaziosmanpaşa'da günün her saatine uygun tek bir adres arıyorsanız, TAAM Club sabah 10:00'da kahvaltı tabaklarıyla başlar; öğlen salata bar, rotisserie tavuk ve panuozzo, akşam ise smash burger, pizza ve tatlı-kahve seçenekleriyle 22:00'ye kadar hizmet verir.",
    sections: [
      {
        heading: 'Sabah Kahvaltısı ve Kahve (10:00 – 12:30)',
        paragraphs: [
          'Ekşi Mayalı Kahvaltı, Kruvasanlı Kahvaltı ve geleneksel Simitli Kahvaltı tabakları yanında taze çekilmiş Türk kahvesi, filtre kahve veya nitelikli espresso bazlı içeceklerle güne başlanabilir.',
        ],
      },
      {
        heading: 'Öğle Molası ve Aile Sofraları',
        paragraphs: [
          'Hafif ve dengeli bir öğle öğünü için Kendi Salatanı Kendin Yap barı, Siyez Bulgur Pilavı ve Rotisserie Yarım Tavuk Tabağı öne çıkar. Aile ve kalabalık arkadaş buluşmaları için 4 kişilik Bütün Tavuk / Aile Kutusu ve Çocuk Menüsü (Tavuk veya Et Burger) seçenekleri bulunur.',
        ],
      },
    ],
    relatedSlugs: ['gaziosmanpasada-gurme-burger-nerede-yenir', 'taam-club-rezervasyon-rehberi'],
  },
  {
    slug: 'taam-club-rezervasyon-rehberi',
    title: "TAAM Club'ta Masa Nasıl Ayırtılır? Adım Adım Rezervasyon Rehberi",
    metaTitle: "TAAM Club Rezervasyon Rehberi: Masa Nasıl Ayırtılır?",
    metaDescription:
      "TAAM Club'ta online masa rezervasyonu, kalabalık grup talepleri, doğum günü notları ve rezervasyon sorgulama hakkında bilmeniz gerekenler.",
    targetKeyword: 'taam club rezervasyon',
    searchIntent: 'İşlemsel / yönlendirici',
    category: 'Rezervasyon & Deneyim',
    tags: ['Rezervasyon', 'Masa Ayırtma', 'Doğum Günü'],
    author: 'TAAM Club Editör Ekibi',
    publishedAt: '2026-11-27',
    updatedAt: '2026-12-01',
    status: 'published',
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=85',
    imageAlt: 'Restoran masa düzeni ve rezervasyon deneyimi',
    readTimeMinutes: 3,
    directAnswer:
      "TAAM Club'ta haftanın her günü 10:00 – 22:00 saatleri arasında hizmet verilmektedir. Yoğun akşam saatleri ve hafta sonları için web sitemizdeki online rezervasyon sisteminden kişi sayısı, tarih ve saati seçerek saniyeler içinde masa ayırtabilirsiniz.",
    sections: [
      {
        heading: 'Rezervasyon Yaparken Bilmeniz Gerekenler',
        paragraphs: [
          'Online rezervasyon akışında 1–10 kişi arası masalar anlık kapasite durumuna göre seçilebilir. 10 kişi üzeri özel davet ve kalabalık gruplar için doğrudan WhatsApp hattımız üzerinden özel masa düzeni planlanır.',
        ],
        bullets: [
          'Doğum günü, bebek sandalyesi, alerji veya cam kenarı gibi özel isteklerinizi tek dokunuşla not olarak ekleyebilirsiniz.',
          'Onay sonrası size özel bir rezervasyon kodu verilir ve dilerseniz tek tıkla Google Takvim veya .ics dosyasıyla takviminize ekleyebilirsiniz.',
          'İptal veya değişiklik durumlarında WhatsApp üzerinden ekibimize ulaşmanız yeterlidir.',
        ],
      },
    ],
    relatedSlugs: ['taam-club-menusu-ilk-kez-gelenler-rehberi', 'gaziosmanpasada-yeme-icme-rehberi'],
  },
  {
    slug: 'el-yapimi-soslarimiz-ve-hikayeleri',
    title: 'El Yapımı Soslarımız: Ballı Hardaldan Trüflü Aioli ve Harissaya',
    metaTitle: 'TAAM Club El Yapımı Sosları: Trüflü Aioli, Harissa ve Ranch',
    metaDescription:
      'TAAM Club burger, pizza ve panuozzolarına karakterini veren ev yapımı soslar ve hangi ürünlerle eşleştiği.',
    targetKeyword: 'taam club el yapımı soslar',
    searchIntent: 'Bilgilendirici / marka farklılaştırıcı',
    category: 'Menü & Mutfak',
    tags: ['Soslar', 'Trüflü Aioli', 'Harissa', 'Ranch'],
    author: 'TAAM Club Editör Ekibi',
    publishedAt: '2026-11-28',
    updatedAt: '2026-12-01',
    status: 'published',
    image: 'https://images.unsplash.com/photo-1472476443507-c7a5948772fc?auto=format&fit=crop&w=900&q=85',
    imageAlt: 'TAAM Club ev yapımı sos çeşitleri',
    readTimeMinutes: 3,
    directAnswer:
      'TAAM Club mutfağında burger, tavuk, pizza ve panuozzolarla eşleşen soslar kendi reçetelerimizle hazırlanır. Ballı hardal mayonez, trüflü aioli, harissa, ranch ve spicy jam (acı reçel) menünün temel lezzet imzalarını oluşturur.',
    sections: [
      {
        heading: 'Menüdeki Öne Çıkan Sos Eşleşmeleri',
        paragraphs: [
          'Her sos, kullanıldığı ürünün yağlılık, asidite ve baharat dengesini tamamlamak üzere seçilir:',
        ],
        bullets: [
          'Ballı Hardal Mayonez: Kastamonu Ateşi burgerde çıtır pastırmanın tuzlu karakterini dengeler.',
          'Trüflü Aioli: Trüflü Mantarlı burgerde yabani mantar ve Kars kaşarı ile birleşir.',
          'Harissa Sos: Kastamonu Pastırmalı Pizza ve Etli Panuozzo üzerinde sıcak baharatlı derinlik sağlar.',
          'Spicy Jam (Acı Reçel): Tatlı-acı kontrastıyla Spicy Jam Tavuk Burger ve jalapeno ile eşleşir.',
          'Ranch Sos: Çıtır tavuk, TAAM Burger ve garnitürlerin vazgeçilmez ferahlatıcı eşlikçisidir.',
        ],
      },
    ],
    relatedSlugs: ['gurme-burger-nedir-siradan-burgerden-farki', 'taam-club-citir-tavuk-yaklasimi'],
  },
  {
    slug: 'panuozzo-nedir-italyan-ekmegi-taam-yorumu',
    title: "Panuozzo Nedir? Nasıl Yenir? TAAM Club Panuozzo Çeşitleri ve Fiyatları",
    metaTitle: 'Panuozzo Nedir? Nasıl Yenir? TAAM Club Fiyatları (2026)',
    metaDescription:
      "Napoli'nin meşhur taş fırın sandviçi Panuozzo nedir, pizza ile farkı ne? TAAM Club'ta 180 g uzun fermentasyonlu hamurla 4 Panuozzo çeşidi ve güncel fiyatları.",
    targetKeyword: 'panuozzo nedir',
    searchIntent: 'Bilgilendirici + menü keşfi',
    category: 'Lezzet Rehberi',
    tags: ['Panuozzo', 'Taş Fırın', 'İtalyan Mutfağı', 'TAAM Club', 'Fiyatlar'],
    author: 'TAAM Club Editör Ekibi',
    publishedAt: '2026-11-30',
    updatedAt: '2026-12-12',
    status: 'published',
    image: '/images/menu/etli-panuozzo.webp',
    imageAlt: 'TAAM Club 180 gram uzun fermentasyonlu hamurla hazırlanan Etli Panuozzo',
    readTimeMinutes: 4,
    directAnswer:
      'Panuozzo, İtalya’nın Napoli bölgesinden doğan, uzun süre fermente edilmiş pizza hamurunun taş fırında iki kez pişirilerek sıcak gurme sandviç formunda doldurulmasıyla hazırlanan bir fırın lezzetidir. TAAM Club’ta (Taam by Güzide Mertcan) tüm panuozzolar 180 g özel hamurla 640 TL – 940 TL arasında hazırlanır.',
    sections: [
      {
        heading: 'Panuozzo ile Pizza Arasındaki Fark Nedir?',
        paragraphs: [
          'Her iki lezzet de aynı yüksek kaliteli uzun fermentasyonlu pizza hamurundan hazırlanır. Ancak Panuozzo hamuru uzatılarak ekmek formunda taş fırında ilk pişirmesini tamamlar, ortadan ikiye kesilip gurme malzemelerle doldurulduktan sonra peynirin erimesi ve ekmeğin çıtırlaşması için kısa bir ikinci fırınlamadan geçer.',
          'Bu iki aşamalı teknik sayesinde dışı çıtır çıtır, içi yumuşak ve elde rahatça yenebilen doyurucu bir sıcak sandviç elde edilir.',
        ],
      },
      {
        heading: 'TAAM Club Menüsündeki 4 Panuozzo Çeşidi ve Güncel Fiyatları',
        paragraphs: [
          'Klasik İtalyan dokusunu Kastamonu pastırması ve çıtır tavuk gibi imza lezzetlerle buluşturan dört farklı panuozzo seçeneğimiz bulunur:',
        ],
        bullets: [
          'Etli Panuozzo (940 TL): Kastamonu pastırma, Kars gravyer, mor soğan, harissa sos ve roka.',
          'Sosisli Panuozzo (670 TL): Cheddar sos, kornişon turşusu, dana helal sosis ve parmesan peyniri.',
          'Acılı Tavuklu Panuozzo (640 TL): Panelenmiş çıtır tavuk parçaları, sriracha sos, kırmızı soğan ve roka.',
          'Caprese Classic Panuozzo (640 TL): Pembe domates, suda mozzarella, pesto sos, fesleğen ve domates sos (vejetaryen).',
        ],
      },
    ],
    faq: [
      {
        q: 'Panuozzo nasıl yenir?',
        a: 'Panuozzo sıcak servis edilir ve çıtır taş fırın ekmeği dağılmadan iki elle sandviç gibi kolayca yenir.',
      },
      {
        q: 'İstanbul Gaziosmanpaşa’da Panuozzo nerede yenir?',
        a: 'TAAM Club (TEM Cadde AVM, Mevlana Mah. 881. Sok. No: 13, Gaziosmanpaşa) her gün 10:00 – 22:00 arasında taze taş fırın Panuozzo çeşitleri sunar.',
      },
    ],
    relatedSlugs: ['taam-club-menu-fiyatlari-2026', 'taam-club-menusu-ilk-kez-gelenler-rehberi', 'el-yapimi-soslarimiz-ve-hikayeleri'],
  },
  {
    slug: 'taam-club-menu-fiyatlari-2026',
    title: 'TAAM Club (Taam by Güzide Mertcan) Menü Fiyatları — Aralık 2026',
    metaTitle: 'TAAM Club Menü Fiyatları (Aralık 2026) | Taam by Güzide Mertcan',
    metaDescription:
      'TAAM Club (Taam by Güzide Mertcan) Aralık 2026 güncel menü fiyat listesi: Smash Burger, Tavuk Burger, Çevirme Tavuk, Pizza, Panuozzo, Kahvaltı ve Çocuk Menüsü.',
    targetKeyword: 'taam club menü fiyatları',
    searchIntent: 'Ticari / fiyat araştırması',
    category: 'Menü & Mutfak',
    tags: ['TAAM Club Fiyatları', 'Taam by Güzide Mertcan', 'Menü', 'Gaziosmanpaşa', '2026'],
    author: 'TAAM Club Editör Ekibi',
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    status: 'published',
    image: '/images/menu/taam-imza-burger.webp',
    imageAlt: 'TAAM Club Aralık 2026 güncel menü ve fiyatları',
    readTimeMinutes: 5,
    directAnswer:
      'TAAM Club (Taam by Güzide Mertcan) Aralık 2026 güncel fiyatlarında Smash Burgerler 530 TL’den, Tavuk Burgerler 510 TL’den, Pizzalar 530 TL’den, Panuozzolar 640 TL’den, Kahvaltı tabakları 680 TL’den ve Çocuk Menüleri 490 TL’den başlamaktadır.',
    sections: [
      {
        heading: 'Smash Burger & Tavuk Burger Fiyatları',
        paragraphs: [
          'Tüm smash burgerler S (80 g), M (160 g) ve L (240 g) seçenekleriyle ve patates kızartması dahil servis edilir:',
        ],
        bullets: [
          'Cheese Burger / Meksika Acılı: S 530 TL · M 690 TL · L 860 TL',
          'Taam İmza Burger: S 530 TL · M 690 TL · L 890 TL',
          'Kastamonu Ateşi: S 590 TL · M 760 TL · L 930 TL',
          'Trüflü Mantarlı: S 620 TL · M 790 TL · L 960 TL',
          'Füme Kaburgalı: S 620 TL · M 800 TL · L 970 TL',
          'Tavuk Burgerler (Classic, Ranch Soslu, Coleslaw, Acı Reçelli, Şavarma): 510 TL – 620 TL',
        ],
      },
      {
        heading: 'Çıtır Tavuk, Çevirme Tavuk, Pizza & Panuozzo Fiyatları',
        paragraphs: [
          'Paylaşımlık kutulardan taş fırın pizzalara ve İtalyan panuozzolara kadar ana kategoriler:',
        ],
        bullets: [
          'Çıtır Kanat (6 / 10 / 14 Adet): 420 TL / 575 TL / 730 TL',
          'Çıtır Tavuk Parçaları (6 / 10 / 14 Adet): 410 TL / 520 TL / 630 TL',
          'Çevirme (Rotisserie) Tavuk: Tavuklu Pilav 420 TL · Bowl Yarım Tavuk 640 TL · 3 Mezeli Yarım Tavuk 740 TL · Bütün Tavuk Aile Kutusu (4 Kişilik) 980 TL',
          'Pizzalar: Margherita 530 TL · Sebzeli 680 TL · Çikolatalı 740 TL · Kastamonu Sucuklu 750 TL · Dört Peynirli 760 TL · Trüflü Mantarlı 810 TL · Dubai Pizza 940 TL · Kastamonu Pastırmalı 950 TL',
          'Panuozzo Çeşitleri: Acılı Tavuklu & Caprese Classic 640 TL · Sosisli 670 TL · Etli Panuozzo 940 TL',
        ],
      },
      {
        heading: 'Kahvaltı Tabakları, Salata Bar ve Çocuk Menüsü Fiyatları',
        paragraphs: [
          'Her gün 10:00’dan itibaren sunulan kahvaltı ve hafif seçenekler:',
        ],
        bullets: [
          'Kahvaltı Tabakları: Pişi 680 TL · Simitli Kahvaltı 710 TL · Yumurtalı Ekmek 730 TL · French Toast 780 TL · Pancake 800 TL · Sosisli Kruvasanlı 840 TL · Kruvasanlı 850 TL · Ekşi Mayalı Kahvaltı 860 TL',
          'Salata Bar (Kendi Kaseni Kendin Yap): 550 TL (Ekstra ürün: 70 TL)',
          'Çocuk Menüsü (Et veya Tavuk Burger + Patates + Ayran): 490 TL',
        ],
      },
    ],
    faq: [
      {
        q: 'TAAM Club’ta ortalama kişi başı hesap ne kadar tutar?',
        a: 'Seçilen ana yemek (burger, tavuk, pizza veya kahvaltı) ve içeceğe göre kişi başı ortalama 600 TL – 950 TL aralığındadır.',
      },
      {
        q: 'TAAM Club adresi ve telefonu nedir?',
        a: 'Mevlana Mahallesi, 881. Sokak, No: 13, Gaziosmanpaşa / İstanbul (TEM Cadde AVM). Telefon: 0539 389 15 37.',
      },
    ],
    relatedSlugs: ['gaziosmanpasada-gurme-burger-nerede-yenir', 'panuozzo-nedir-italyan-ekmegi-taam-yorumu', 'yemeksepeti-trendyol-taam-siparis-rehberi'],
  },
  {
    slug: 'yemeksepeti-trendyol-taam-siparis-rehberi',
    title: "Yemeksepeti ve Trendyol Yemek'te TAAM Club Online Sipariş Rehberi",
    metaTitle: 'TAAM Club Yemeksepeti & Trendyol Yemek Sipariş Rehberi',
    metaDescription:
      'TAAM Club (Taam by Güzide Mertcan) Yemeksepeti ve Trendyol Yemek resmî sipariş linkleri, paket serviste en çok tercih edilen burgerler ve teslimat saatleri.',
    targetKeyword: 'taam club online sipariş',
    searchIntent: 'Ticari / sipariş',
    category: 'Menü & Mutfak',
    tags: ['Online Sipariş', 'Yemeksepeti', 'Trendyol Yemek', 'Paket Servis', 'TAAM Club'],
    author: 'TAAM Club Editör Ekibi',
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-12',
    status: 'published',
    image: '/images/menu/butun-tavuk.webp',
    imageAlt: 'TAAM Club Yemeksepeti ve Trendyol Yemek paket servis siparişi',
    readTimeMinutes: 3,
    directAnswer:
      'TAAM Club (Taam by Güzide Mertcan) ürünlerini Yemeksepeti ve Trendyol Yemek üzerinden her gün 10:00 – 22:00 saatleri arasında online sipariş verebilir veya Gaziosmanpaşa TEM Cadde AVM şubemizden gel-al yapabilirsiniz.',
    sections: [
      {
        heading: 'TAAM Club Resmî Online Sipariş Kanalları',
        paragraphs: [
          'Evde, ofiste veya aile sofrasında TAAM Club lezzetlerini hızlıca sipariş etmek için resmî platform mağazalarımızı kullanabilirsiniz:',
        ],
        bullets: [
          'Yemeksepeti Resmî Mağaza: yemek.go.link/gM56E',
          'Trendyol Yemek (TGO Yemek) Resmî Mağaza: tgoyemek.com/restoranlar/495028',
          'Gel-Al & Telefonla Bilgi: 0539 389 15 37 (Mevlana Mah. 881. Sok. No: 13, Gaziosmanpaşa / TEM Cadde AVM)',
        ],
      },
      {
        heading: 'Paket Serviste En Çok Tercih Edilen TAAM Lezzetleri',
        paragraphs: [
          'Sıcaklığını ve çıtırlığını koruyan özel ambalajlarla gönderilen favori ürünlerimiz:',
        ],
        bullets: [
          'Smash Burgerler: Kastamonu Ateşi, Taam İmza Burger ve Trüflü Mantarlı (patates kızartması dahil).',
          'Bütün Tavuk / Aile Kutusu (980 TL): 4 kişilik paylaşım için 1 bütün çevirme tavuk + 3 garnitür + Lübnan ekmeği.',
          'Çıtır Kanat & Çıtır Tavuk Parçaları: 6, 10 ve 14 adetlik kutularda el yapımı soslarla.',
          'Panuozzo ve Taş Fırın Pizzalar: Etli Panuozzo, Kastamonu Pastırmalı Pizza ve Dubai Pizza.',
        ],
      },
    ],
    faq: [
      {
        q: 'TAAM Club Yemeksepeti ve Trendyol Yemek’te hangi saatlerde açık?',
        a: 'TAAM Club haftanın 7 günü 10:00 – 22:00 saatleri arasında hizmet verir.',
      },
      {
        q: 'Paket serviste burgerlerin yanında patates geliyor mu?',
        a: 'Evet, tüm smash burger çeşitlerimiz patates kızartması ile servis edilir.',
      },
    ],
    relatedSlugs: ['taam-club-menu-fiyatlari-2026', 'gaziosmanpasada-gurme-burger-nerede-yenir'],
  },
  {
    slug: 'mehmet-yalcinkaya-taam-club-acilisi-guzide-mertcan',
    title: "Ünlü Şef Mehmet Yalçınkaya, Güzide Mertcan'ın TAAM Club Açılışına Katıldı",
    metaTitle: "Şef Mehmet Yalçınkaya, Güzide Mertcan'ın TAAM Club Açılışında",
    metaDescription:
      "MasterChef Türkiye jürisi ünlü şef Mehmet Yalçınkaya, 25 Kasım 2026'da Güzide Mertcan'ın Gaziosmanpaşa TEM Cadde AVM'deki TAAM Club açılışına katılarak destek verdi.",
    targetKeyword: 'mehmet yalçınkaya taam club açılışı',
    searchIntent: 'Haber / marka & şef araması',
    category: 'Rezervasyon & Deneyim',
    tags: [
      'Mehmet Yalçınkaya',
      'MasterChef Mehmet Şef',
      'Güzide Mertcan',
      'TAAM Club Açılışı',
      'TAAM Yemek Kulübü',
      'TEM Cadde AVM',
      'Gaziosmanpaşa Restoran',
    ],
    author: 'TAAM Club Editör Ekibi',
    publishedAt: '2026-12-13',
    updatedAt: '2026-12-13',
    status: 'published',
    image: '/images/blog/taam-acilis-mehmet-yalcinkaya.webp',
    imageAlt: "Ünlü şef Mehmet Yalçınkaya, Güzide Mertcan ve Mustafa Candaroğlu TAAM Club açılış kurdele kesim töreninde",
    readTimeMinutes: 4,
    directAnswer:
      "MasterChef Türkiye jürisi ünlü şef Mehmet Yalçınkaya, eski yarışmacısı Güzide Mertcan'ın İstanbul Gaziosmanpaşa TEM Cadde AVM'de açtığı TAAM Club (TAAM Yemek Kulübü) restoranının 25 Kasım 2026 tarihli resmi açılış törenine katılarak kurdele kesti ve mutfak disiplinini övgüyle değerlendirdi.",
    sections: [
      {
        heading: "MasterChef Jürisi Mehmet Yalçınkaya'dan Güzide Mertcan'a Tam Destek",
        paragraphs: [
          "MasterChef Türkiye'nin sevilen jüri üyesi ünlü şef Mehmet Yalçınkaya, MasterChef Türkiye 2019 sezonunu 3. sırada tamamlayan eski yarışmacısı Güzide Mertcan'ın İstanbul Gaziosmanpaşa'da hayata geçirdiği yeni işletmesi TAAM Club'ın (Taam by Güzide Mertcan / TAAM Yemek Kulübü) resmi açılış töreninde yer aldı.",
          "25 Kasım 2026 tarihinde yoğun katılımla gerçekleşen kurdele kesim töreninde Mehmet Şef'in yanı sıra Arnavutköy Belediye Başkanı Mustafa Candaroğlu, MasterChef ekibinden isimler, iş dünyasından konuklar ve çok sayıda davetli Güzide Mertcan'ı bu özel gününde yalnız bırakmadı.",
        ],
      },
      {
        heading: "Mehmet Şef'in Mutfak Değerlendirmesi: 'Tam Bir Şef Disiplini'",
        paragraphs: [
          "Açılış töreni sırasında TAAM Club'ın açık mutfak alanını, hazırlık istasyonlarını ve servis işleyişini yakından inceleyen Mehmet Yalçınkaya, mekânın profesyonel düzenine dikkat çekti. İşletmenin standartlara bağlı, düzenli ve titiz yapısını vurgulayan Mehmet Şef, TAAM Club'ın tam bir şef disipliniyle çalıştığını belirterek Güzide Mertcan'ı ve ekibini tebrik etti.",
        ],
      },
      {
        heading: 'TEM Cadde AVM’de Gastro Market ve Modern Restoran Konsepti',
        paragraphs: [
          "Gaziosmanpaşa Mevlana Mahallesi, 881. Sokak, No: 13 adresindeki TEM Cadde AVM içerisinde konumlanan TAAM Club, gastro market ve modern restoran konseptini bir arada sunuyor. Açık mutfak düzeniyle misafirlerin tüm hazırlık sürecini şeffaf biçimde izleyebildiği restoranda öne çıkan lezzetler:",
        ],
        bullets: [
          'Smash Burgerler: S (80 g), M (160 g) ve L (240 g) seçenekleriyle Kastamonu Ateşi, Trüflü Mantarlı, Füme Kaburgalı ve Taam İmza Burger.',
          'Taş Fırın Panuozzo & Roma Usulü Pizzalar: 180 g uzun fermentasyonlu hamurla Etli Panuozzo, Kastamonu Pastırmalı Pizza ve Dubai Pizza.',
          'Çıtır Tavuk & Rotisserie Çevirme Tavuk: 24 saat marinasyonlu çıtır kanat, çıtır tavuk parçaları ve 4 kişilik Bütün Tavuk Aile Kutusu.',
          'Kahvaltı Tabakları & Artisan Tatlılar: Ekşi Mayalı ve Kruvasanlı Kahvaltı, Çikolata Burger, Pancake ve el yapımı soslar.',
        ],
      },
      {
        heading: 'Ziyaret, Çalışma Saatleri ve Online Sipariş',
        paragraphs: [
          "TAAM Club (Taam by Güzide Mertcan), haftanın 7 günü 10:00 – 22:00 saatleri arasında Gaziosmanpaşa TEM Cadde AVM'de hizmet vermektedir. Güncel menü fiyatlarını incelemek, yol tarifi almak veya Yemeksepeti & Trendyol Yemek üzerinden sipariş vermek için web sitemizdeki Menü ve Online Sipariş sayfalarını ziyaret edebilir, 0539 389 15 37 numarasından bize ulaşabilirsiniz.",
        ],
      },
    ],
    faq: [
      {
        q: 'Mehmet Yalçınkaya, TAAM Club açılışına ne zaman katıldı?',
        a: 'Ünlü şef Mehmet Yalçınkaya, Güzide Mertcan’ın TAAM Club restoranının 25 Kasım 2026 tarihinde gerçekleşen resmi açılış törenine katılarak kurdele kesiminde yer aldı.',
      },
      {
        q: 'Mehmet Şef, TAAM Club hakkında ne söyledi?',
        a: 'Açık mutfağı ve operasyon düzenini inceleyen Mehmet Yalçınkaya, mekânın profesyonel işleyişine dikkat çekerek işletmenin tam bir şef disipliniyle çalıştığını vurguladı.',
      },
      {
        q: 'Güzide Mertcan’ın restoranı TAAM Club nerede?',
        a: 'İstanbul Gaziosmanpaşa, Mevlana Mahallesi, 881. Sokak, No: 13 (TEM Cadde AVM) adresindedir. Her gün 10:00 – 22:00 saatleri arasında açıktır.',
      },
    ],
    relatedSlugs: [
      'arnavutkoy-belediye-baskani-mustafa-candaroglu-taam-club-acilisi',
      'taam-club-menu-fiyatlari-2026',
      'gaziosmanpasada-gurme-burger-nerede-yenir',
    ],
  },
  {
    slug: 'arnavutkoy-belediye-baskani-mustafa-candaroglu-taam-club-acilisi',
    title: 'Arnavutköy Belediye Başkanı Mustafa Candaroğlu, TAAM Club Açılış Törenine Katıldı',
    metaTitle: 'Mustafa Candaroğlu, TAAM Club Açılış Töreninde | Güzide Mertcan',
    metaDescription:
      "Arnavutköy Belediye Başkanı Mustafa Candaroğlu, 25 Kasım 2026'da Güzide Mertcan'ın Gaziosmanpaşa TEM Cadde AVM'deki TAAM Club resmi açılış törenine katıldı.",
    targetKeyword: 'mustafa candaroğlu taam club açılışı',
    searchIntent: 'Haber / kurumsal & açılış araması',
    category: 'Rezervasyon & Deneyim',
    tags: [
      'Mustafa Candaroğlu',
      'Arnavutköy Belediye Başkanı',
      'TAAM Club Açılışı',
      'Güzide Mertcan',
      'TEM Cadde AVM',
      'Gaziosmanpaşa',
      'Mehmet Yalçınkaya',
    ],
    author: 'TAAM Club Editör Ekibi',
    publishedAt: '2026-12-13',
    updatedAt: '2026-12-13',
    status: 'published',
    image: '/images/blog/taam-acilis-mustafa-candaroglu.webp',
    imageAlt: 'Arnavutköy Belediye Başkanı Mustafa Candaroğlu, Güzide Mertcan ve Mustafa Mertcan TAAM Club önünde',
    readTimeMinutes: 3,
    directAnswer:
      "Arnavutköy Belediye Başkanı Mustafa Candaroğlu, 25 Kasım 2026 tarihinde İstanbul Gaziosmanpaşa TEM Cadde AVM'de gerçekleşen TAAM Club (Taam by Güzide Mertcan) resmi açılış törenine katılarak kurdele kesti ve işletmeye hayırlı olsun dileklerini iletti.",
    sections: [
      {
        heading: 'TAAM Club Resmi Açılışında Protokol ve Gastronomi Dünyası Buluştu',
        paragraphs: [
          "MasterChef Türkiye 2019 yarışmasıyla geniş kitlelerin tanıdığı Güzide Mertcan'ın İstanbul Gaziosmanpaşa'da kurduğu TAAM Club (TAAM Yemek Kulübü), 25 Kasım 2026 tarihinde düzenlenen görkemli bir törenle kapılarını açtı.",
          "Arnavutköy Belediye Başkanı Mustafa Candaroğlu, açılış törenine katılarak Güzide Mertcan ve ailesini tebrik etti. Kurdele kesiminde Mustafa Candaroğlu'na ünlü şef Mehmet Yalçınkaya, Mustafa Mertcan, MasterChef ekibinden isimler ve çok sayıda davetli eşlik etti.",
        ],
      },
      {
        heading: 'Bölgeye Yeni Bir Gastronomi ve Buluşma Noktası',
        paragraphs: [
          "Gaziosmanpaşa TEM Cadde AVM (Mevlana Mahallesi, 881. Sokak, No: 13) içerisinde yer alan TAAM Club; Gaziosmanpaşa, Arnavutköy, Sultangazi, Eyüpsultan ve çevre ilçelerden gelen misafirler için modern restoran ve gastro market deneyimini bir araya getiriyor.",
          "Açılışta mekânı gezen davetliler, açık mutfak mimarisi, aile dostu geniş oturma alanları ve taze günlük üretim anlayışıyla hazırlanan menüye yoğun ilgi gösterdi.",
        ],
      },
      {
        heading: 'TAAM Club Menüsü ve Ulaşım Bilgileri',
        paragraphs: [
          "TAAM Club mutfağında %100 yerli dana smash burgerler, 24 saat marine çıtır tavuk ve rotisserie çevirme tavuk çeşitleri, 180 g uzun fermentasyonlu hamurla taş fırın pizza ve panuozzolar, zengin kahvaltı tabakları ve çocuk menüleri sunuluyor.",
        ],
        bullets: [
          'Açık Adres: Mevlana Mahallesi, 881. Sokak, No: 13, Gaziosmanpaşa / İstanbul (TEM Cadde AVM)',
          'Çalışma Saatleri: Haftanın her günü 10:00 – 22:00',
          'Telefon: 0539 389 15 37',
          'Online Sipariş: Yemeksepeti ve Trendyol Yemek üzerinden paket servis imkânı',
        ],
      },
    ],
    faq: [
      {
        q: 'TAAM Club açılış törenine kimler katıldı?',
        a: '25 Kasım 2026’daki resmi açılışa Arnavutköy Belediye Başkanı Mustafa Candaroğlu, MasterChef jürisi ünlü şef Mehmet Yalçınkaya, MasterChef ekibinden isimler ve çok sayıda davetli katıldı.',
      },
      {
        q: 'TAAM Club hangi AVM içinde yer alıyor?',
        a: 'TAAM Club, İstanbul Gaziosmanpaşa Mevlana Mahallesi’ndeki TEM Cadde AVM içerisinde yer almaktadır.',
      },
    ],
    relatedSlugs: [
      'mehmet-yalcinkaya-taam-club-acilisi-guzide-mertcan',
      'taam-club-menu-fiyatlari-2026',
      'yemeksepeti-trendyol-taam-siparis-rehberi',
    ],
  },
];

export function getPublishedBlogPosts(): BlogPost[] {
  return BLOG_POSTS.filter((p) => p.status === 'published').sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt)
  );
}

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug && p.status === 'published');
}
