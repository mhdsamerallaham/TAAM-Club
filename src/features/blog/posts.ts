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
    title: "Gaziosmanpaşa'da Gurme Burger Nerede Yenir? TAAM Club Rehberi",
    metaTitle: "Gaziosmanpaşa'da Gurme Burger Nerede Yenir? | TAAM Club",
    metaDescription:
      "İstanbul Gaziosmanpaşa'da taze smash burger, el yapımı soslar ve çıtır tavuk lezzetlerini arayanlar için TAAM Club menü, adres ve ulaşım rehberi.",
    targetKeyword: "gaziosmanpaşa'da gurme burger nerede yenir",
    searchIntent: 'Yerel ticari / keşif',
    category: 'Gaziosmanpaşa',
    tags: ['Gaziosmanpaşa', 'Gurme Burger', 'Smash Burger', 'İstanbul'],
    author: 'TAAM Club Editör Ekibi',
    publishedAt: '2026-11-20',
    updatedAt: '2026-12-01',
    status: 'published',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=85',
    imageAlt: 'TAAM Club Gaziosmanpaşa imza smash burger sunumu',
    readTimeMinutes: 4,
    directAnswer:
      "Gaziosmanpaşa'da günlük taze hazırlanan smash burger ve el yapımı soslar arıyorsanız, TAAM Club haftanın her günü 10:00 – 22:00 saatleri arasında hizmet verir. S (80 g), M (160 g) ve L (240 g) gramaj seçenekleriyle her damak tadına uygun gurme burger çeşitleri sunar.",
    sections: [
      {
        heading: "İyi Bir Gurme Burgeri Ne Ayırır?",
        paragraphs: [
          "İstanbul'da burger kültürünün hızla büyümesiyle birlikte misafirler artık yalnızca hızlı bir öğün değil; etin pişirme tekniği, ekmeğin dokusu ve sosların dengesi konusunda tutarlı bir standart bekliyor. Smash burger tekniğinde et, yüksek ısılı döküm yüzeyde hızla mühürlenir; böylece dış katmanda karamelize çıtır bir doku oluşurken iç kısım sulu kalır.",
          "TAAM Club mutfağında burgerler sipariş anında hazırlanır. Tek köfte (80 g), çift köfte (160 g) veya üçlü köfte (240 g) seçenekleri sayesinde ister hafif bir öğle yemeği ister doyurucu bir akşam yemeği tercih edebilirsiniz.",
        ],
      },
      {
        heading: "TAAM Club Gaziosmanpaşa'da Öne Çıkan Burger Seçenekleri",
        paragraphs: [
          "Menüde hem klasik tatları sevenler hem de yöresel ve gurme dokunuşlar arayanlar için farklı seçenekler yer alır:",
        ],
        bullets: [
          'Kastamonu Ateşi: Smash burger köftesi, burger peyniri, çıtır çemensiz pastırma, taze roka ve ev yapımı ballı hardal mayonez sos.',
          'Trüflü Mantarlı: Kars kaşarı, trüf yağında sotelenmiş yabani mantar ve trüflü aioli sos.',
          'TAAM Burger: Karamelize soğan, mantar, cheddar peyniri, kornişon turşusu ve ranch sos.',
          'Mexican Burger: Meksika fasulyesi, mor soğan, jalapeno, roka ve sriracha sos.',
        ],
      },
      {
        heading: 'Ulaşım ve Ziyaret Bilgileri',
        paragraphs: [
          "TAAM Club, Gaziosmanpaşa'da merkezi bir noktada yer alır. Adres detayı: [BURAYA_BİLGİ: Tam açık adres ve en yakın tramvay/otobüs durağı]. Haftanın yedi günü 10:00 – 22:00 arasında restoran içi oturum ve gel-al servisi sunulmaktadır.",
        ],
      },
    ],
    faq: [
      {
        q: "TAAM Club Gaziosmanpaşa saat kaça kadar açık?",
        a: 'TAAM Club haftanın her günü (Pazartesi–Pazar) 10:00 ile 22:00 saatleri arasında açıktır.',
      },
      {
        q: 'Burgerlerde gramaj seçeneği var mı?',
        a: 'Evet. Signature ve Classic Smash Burger çeşitlerinin tamamı S (80 g), M (160 g) ve L (240 g) seçenekleriyle sunulur.',
      },
    ],
    relatedSlugs: ['gurme-burger-nedir-siradan-burgerden-farki', 'taam-club-menusu-ilk-kez-gelenler-rehberi'],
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
    title: "Panuozzo Nedir? Taş Fırın Hamurunun TAAM Club'taki 4 Özel Yorumu",
    metaTitle: 'Panuozzo Nedir? TAAM Club Panuozzo Çeşitleri | TAAM Club',
    metaDescription:
      "İtalya'nın Napoli bölgesinden doğan panuozzo nedir, nasıl yapılır? TAAM Club'ta 180 g özel hamurla hazırlanan 4 panuozzo çeşidini keşfedin.",
    targetKeyword: 'panuozzo nedir istanbul',
    searchIntent: 'Bilgilendirici + menü keşfi',
    category: 'Lezzet Rehberi',
    tags: ['Panuozzo', 'Taş Fırın', 'İtalyan Mutfağı', 'TAAM Club'],
    author: 'TAAM Club Editör Ekibi',
    publishedAt: '2026-11-30',
    updatedAt: '2026-12-01',
    status: 'published',
    image: 'https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=900&q=85',
    imageAlt: 'TAAM Club 180 gram uzun fermentasyonlu hamurla hazırlanan Panuozzo',
    readTimeMinutes: 3,
    directAnswer:
      'Panuozzo, İtalya kökenli, uzun süre fermente edilmiş pizza hamurunun taş fırında iki aşamalı pişirilerek sıcak sandviç formunda doldurulmasıyla hazırlanan bir fırın lezzetidir. TAAM Club’ta tüm panuozzolar 180 g özel hamurla hazırlanır.',
    sections: [
      {
        heading: 'TAAM Club Menüsündeki 4 Panuozzo Çeşidi',
        paragraphs: [
          'Klasik İtalyan dokusunu yerel şarküteri ve çıtır lezzetlerle buluşturan dört farklı panuozzo seçeneğimiz bulunur:',
        ],
        bullets: [
          'Etli Panuozzo: Kastamonu pastırma, Kars gravyer, mor soğan, harissa sos ve roka.',
          'Sosisli Panuozzo: Cheddar sos, kornişon turşusu, kibrit patates, dana helal sosis ve parmesan peyniri.',
          'Acılı Tavuklu Panuozzo: Panelenmiş çıtır tavuk parçaları, sriracha sos, kırmızı soğan ve roka.',
          'Caprese Classic Panuozzo: Pembe domates, suda mozzarella, pesto sos, fesleğen ve domates sos (vejetaryen).',
        ],
      },
    ],
    relatedSlugs: ['taam-club-menusu-ilk-kez-gelenler-rehberi', 'el-yapimi-soslarimiz-ve-hikayeleri'],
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
