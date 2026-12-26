export interface MealCardFaq {
  q: string;
  a: string;
}

export interface MealCardSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface MealCardSeoConfig {
  slug: string;
  brandName: string;
  altBrandNames: string[];
  appName: string;
  badgeColor: string;
  titleTr: string;
  titleEn: string;
  descriptionTr: string;
  descriptionEn: string;
  h1Tr: string;
  h1En: string;
  directAnswerTr: string;
  directAnswerEn: string;
  sectionsTr: MealCardSection[];
  sectionsEn: MealCardSection[];
  faqsTr: MealCardFaq[];
  faqsEn: MealCardFaq[];
}

export const MEAL_CARDS_IMAGE = '/images/yemek-kartlari-taam.jpg';

export const MEAL_CARD_PAGES: MealCardSeoConfig[] = [
  {
    slug: 'setcard-gaziosmanpasa',
    brandName: 'Setcard',
    altBrandNames: ['Setcart', 'Setcard Mobil'],
    appName: 'Setcard Mobil (QR / Temassız)',
    badgeColor: '#003A8F',
    titleTr: 'Setcard Gaziosmanpaşa Nerede Geçiyor? | TAAM Club TEM Cadde AVM',
    titleEn: 'Where to Use Setcard in Gaziosmanpasa? | TAAM Club Istanbul',
    descriptionTr:
      'Setcard Gaziosmanpaşa’da nerede geçiyor ve nerede kullanabilirim? TEM Cadde AVM içindeki TAAM Club’ta Setcard ile 08:00–23:00 burger, kahvaltı ve aile yemeği.',
    descriptionEn:
      'Use your Setcard meal card at TAAM Club in TEM Cadde AVM, Gaziosmanpasa, Istanbul. Open daily 08:00–23:00 for smash burgers, breakfast, and pizza.',
    h1Tr: 'Setcard Gaziosmanpaşa’da Nerede Geçiyor? TAAM Club Rehberi',
    h1En: 'Where Can I Use Setcard in Gaziosmanpasa? TAAM Club Guide',
    directAnswerTr:
      'Setcard (Setcart) yemek kartınızı İstanbul Gaziosmanpaşa’da Mevlana Mahallesi, 881. Sokak, No: 13 (TEM Cadde AVM) adresinde yer alan TAAM Club (Taam by Güzide Mertcan) restoranında her gün 08:00 – 23:00 saatleri arasında fiziksel kart veya Setcard Mobil QR ile kullanabilirsiniz.',
    directAnswerEn:
      'You can use your Setcard meal card every day from 08:00 to 23:00 at TAAM Club (TEM Cadde AVM, Gaziosmanpaşa, Istanbul) with either your physical card or Setcard Mobile QR payment.',
    sectionsTr: [
      {
        heading: 'Setcard Gaziosmanpaşa’da Nerede Kullanabilirim?',
        paragraphs: [
          'Gaziosmanpaşa ve çevresinde çalışan kurumsal personel ile bölge sakinlerinin en sık sorduğu sorulardan biri "Setcard Gaziosmanpaşa’da nerede geçiyor?" ve "Setcard’ımı kaliteli bir aile restoranında nerede kullanabilirim?" sorusudur. TAAM Club, Setcard üye işyeri olarak TEM Cadde AVM içinde haftanın yedi günü kesintisiz hizmet verir.',
          'İster iş çıkışı akşam yemeğinde ister hafta içi hızlı bir öğle molasında Setcard bakiyenizi yüksek ısıda mühürlenen smash burgerler, 24 saat marine çıtır tavuklar, 180 gram hamurlu pizzalar veya sabah 08:00 itibarıyla servis edilen kahvaltı tabakları için kullanabilirsiniz.',
        ],
      },
      {
        heading: 'TAAM Club’ta Setcard ile Neler Yenebilir?',
        paragraphs: [
          'Setcard bakiyenizle tek bir fast-food menüsüne sıkışmak yerine şef reçeteli geniş menümüzün tamamından faydalanabilirsiniz:',
        ],
        bullets: [
          'Sabah Kahvaltısı (08:00’den İtibaren): Ekşi Mayalı Kahvaltı, Kruvasanlı Kahvaltı, Simitli Kahvaltı, Pişi ve Amerikan Pancake (/menu/kahvalti).',
          'Öğle & Akşam Smash Burgerleri: S (80 g), M (160 g) ve L (240 g) seçenekleriyle Kastamonu Ateşi, Trüflü Mantarlı, Füme Kaburgalı ve Taam İmza Burger (/menu/smash-burger).',
          'Paylaşımlık Aile & Ekip Masaları: 4 kişilik Bütün Tavuk Aile Kutusu, 6/10/14 adetlik Çıtır Kanat & Parçalar ve Panuozzo çeşitleri.',
          'Hafif Öğle Molası: Kendi Kaseni Yap Salata Bar ve günlük taze garnitürler (/menu/salata-bar).',
        ],
      },
      {
        heading: 'Setcard Ödeme Nasıl Yapılır? (Kart & Mobil QR)',
        paragraphs: [
          'Restoran kasasında fiziksel Setcard yemek kartınızı POS cihazına okutarak ya da Setcard Mobil uygulaması üzerinden QR kod / mobil ödeme kodu oluşturarak saniyeler içinde ödeme yapabilirsiniz. Yemek kartı bakiyeniz yetmediğinde kalan tutarı nakit veya kredi/banka kartı ile tamamlayabilirsiniz.',
          'Kalabalık ekip yemekleri veya hafta sonu aile buluşmaları için önceden Online Rezervasyon (/rezervasyon) oluşturabilir, yol tarifi için Konum (/iletisim-ulasim) sayfamıza bakabilirsiniz.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Using Setcard at TAAM Club in Gaziosmanpasa',
        paragraphs: [
          'TAAM Club (TAAM by Güzide Mertcan) is an official Setcard partner located inside TEM Cadde AVM in Gaziosmanpaşa, Istanbul. Open daily from 08:00 to 23:00, our kitchen lets you spend your Setcard balance on chef-crafted meals rather than standard fast food.',
          'Pay quickly at the counter with your physical Setcard or via Setcard Mobile QR payment. Split payments with credit/debit card or cash are also welcome.',
        ],
        bullets: [
          'Breakfast from 08:00: Sourdough, Croissant, and Simit plates, French Toast, and Pancakes.',
          'Smash Burgers & Crispy Chicken: S/M/L domestic beef smash burgers and 24-hour marinated crispy chicken.',
          'Pizza, Panuozzo & Salad Bar: 180 g slow-fermented dough pizzas, hot Panuozzo, and custom salad bowls.',
        ],
      },
    ],
    faqsTr: [
      {
        q: 'Setcard Gaziosmanpaşa’da nerede geçiyor?',
        a: 'Setcard, Gaziosmanpaşa Mevlana Mahallesi 881. Sokak No: 13 (TEM Cadde AVM) adresindeki TAAM Club restoranında her gün 08:00 – 23:00 saatleri arasında geçerlidir.',
      },
      {
        q: 'TAAM Club’ta Setcard Mobil QR ile ödeme yapabilir miyim?',
        a: 'Evet. Hem fiziksel Setcard kartınızla hem de Setcard Mobil uygulaması üzerinden QR/kod ile ödeme yapabilirsiniz.',
      },
      {
        q: 'Setcard ile kahvaltı ve tatlı da ödenebilir mi?',
        a: 'Evet, Setcard bakiyenizi kahvaltı tabakları, smash burger, çıtır tavuk, pizza, panuozzo, salata bar, tatlı ve içecekler dahil tüm restoran menümüzde kullanabilirsiniz.',
      },
      {
        q: 'Setcard bakiyem yetmezse kalanını kredi kartıyla ödeyebilir miyim?',
        a: 'Evet, yemek kartı bakiyenizin üzerindeki tutarı kredi kartı, banka kartı veya nakit olarak tamamlayabilirsiniz.',
      },
    ],
    faqsEn: [
      {
        q: 'Where can I use Setcard in Gaziosmanpasa?',
        a: 'TAAM Club at TEM Cadde AVM (Mevlana Mah. 881. Sk. No:13, Gaziosmanpaşa) accepts Setcard daily from 08:00 to 23:00.',
      },
      {
        q: 'Is Setcard Mobile QR accepted at TAAM Club?',
        a: 'Yes, both physical Setcard cards and Setcard Mobile QR payments are accepted at the counter.',
      },
    ],
  },
  {
    slug: 'multinet-gaziosmanpasa',
    brandName: 'Multinet',
    altBrandNames: ['MultiNet', 'MultiPay', 'Multinet Up'],
    appName: 'MultiPay (QR / Mobil Ödeme)',
    badgeColor: '#1E8E3E',
    titleTr: 'Multinet Gaziosmanpaşa Nerede Geçiyor? | TAAM Club TEM Cadde AVM',
    titleEn: 'Where to Use Multinet in Gaziosmanpasa? | TAAM Club Istanbul',
    descriptionTr:
      'Multinet Gaziosmanpaşa’da nerede geçiyor ve nerede kullanabilirim? TEM Cadde AVM TAAM Club’ta Multinet & MultiPay QR ile her gün 08:00–23:00 yemek keyfi.',
    descriptionEn:
      'Use Multinet & MultiPay QR at TAAM Club in TEM Cadde AVM, Gaziosmanpasa, Istanbul. Open daily 08:00–23:00 for burgers, chicken, pizza, and breakfast.',
    h1Tr: 'Multinet Gaziosmanpaşa’da Nerede Geçiyor? TAAM Club Rehberi',
    h1En: 'Where Can I Use Multinet in Gaziosmanpasa? TAAM Club Guide',
    directAnswerTr:
      'Multinet yemek kartınız ve MultiPay mobil uygulamanız İstanbul Gaziosmanpaşa TEM Cadde AVM içindeki TAAM Club (Taam by Güzide Mertcan) restoranında haftanın her günü 08:00 – 23:00 saatleri arasında geçerlidir.',
    directAnswerEn:
      'Multinet cards and MultiPay mobile QR payments are accepted every day from 08:00 to 23:00 at TAAM Club inside TEM Cadde AVM, Gaziosmanpaşa, Istanbul.',
    sectionsTr: [
      {
        heading: 'Multinet Gaziosmanpaşa’da Nerede Kullanabilirim?',
        paragraphs: [
          'Multinet Up kullanıcıları için "Multinet Gaziosmanpaşa’da nerede geçiyor?" sorusunun en keyifli yanıtlarından biri TEM Cadde AVM’deki TAAM Club’tır. Sadece hafta içi öğle yemeğinde değil, akşam iş çıkışında ve hafta sonu aile sofralarında da Multinet bakiyenizi güvenle harcayabilirsiniz.',
          'Mevlana Mahallesi, 881. Sokak, No: 13 adresindeki açık mutfaklı restoranımızda hem tek kişilik doyurucu öğünler hem de 4 kişilik paylaşımlık aile kutuları Multinet ile ödenebilir.',
        ],
      },
      {
        heading: 'MultiPay QR ve Fiziksel Multinet Kart ile Hızlı Ödeme',
        paragraphs: [
          'Yanınızda fiziksel Multinet kartınız olmasa bile telefonunuzdaki MultiPay uygulamasından saniyeler içinde QR kod okutarak temassız ödeme yapabilirsiniz. Özellikle öğle molasında zaman kaybetmeden siparişinizi alıp oturmanız için kasa akışımız hızlıdır.',
        ],
        bullets: [
          'MultiPay Mobil Ödeme: QR kod veya ödeme koduyla cüzdansız hızlı işlem.',
          'Parçalı Ödeme Kolaylığı: Multinet bakiyeniz + kredi/banka kartı kombinasyonu.',
          'Tüm Menüde Geçerli: Kahvaltı (08:00), Smash Burger (/menu/smash-burger), Çıtır Tavuk (/menu/citir-tavuk), Pizza, Panuozzo, Çocuk Menüsü ve Tatlılar.',
        ],
      },
      {
        heading: 'Hafta Sonu Aile Yemeği İçin Multinet Kullanımı',
        paragraphs: [
          'Birçok misafirimiz hafta içi biriken Multinet bakiyesini hafta sonu ailesiyle birlikte keyifli bir kahvaltı ya da akşam yemeği için değerlendiriyor. TAAM Club’ta Çocuk Menüsü (490 TL) ve 4 kişilik Bütün Tavuk Aile Kutusu (980 TL) ile tüm aile aynı masada buluşabilir; gelmeden önce Online Rezervasyon (/rezervasyon) yapabilirsiniz.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Using Multinet & MultiPay at TAAM Club',
        paragraphs: [
          'TAAM Club at TEM Cadde AVM in Gaziosmanpaşa accepts both physical Multinet cards and MultiPay mobile QR payments daily from 08:00 to 23:00.',
          'Enjoy breakfast plates, S/M/L smash burgers, 24-hour marinated crispy chicken, 180 g dough pizzas, Panuozzo, and family platters with seamless checkout.',
        ],
      },
    ],
    faqsTr: [
      {
        q: 'Multinet Gaziosmanpaşa’da nerede geçiyor?',
        a: 'Multinet ve MultiPay, Gaziosmanpaşa TEM Cadde AVM (Mevlana Mah. 881. Sk. No:13) içindeki TAAM Club’ta her gün 08:00 – 23:00 arasında geçerlidir.',
      },
      {
        q: 'MultiPay QR kod ile ödeme yapabilir miyim?',
        a: 'Evet, MultiPay uygulaması üzerinden QR kod ile hızlı ve temassız ödeme kabul edilmektedir.',
      },
      {
        q: 'Multinet hafta sonu da geçiyor mu?',
        a: 'Evet, TAAM Club’ta Multinet yemek kartı hafta içi ve hafta sonu her gün 08:00 – 23:00 saatleri arasında geçerlidir.',
      },
      {
        q: 'Multinet ile paket servis veya gel-al alabilir miyim?',
        a: 'Restoran içi (dine-in) ve gel-al siparişlerde kasada Multinet/MultiPay kullanabilirsiniz; online platformlarda geçerli yemek kartı seçenekleri ilgili platformun ödeme ekranında görünür.',
      },
    ],
    faqsEn: [
      {
        q: 'Where can I use Multinet in Gaziosmanpasa?',
        a: 'You can use Multinet and MultiPay at TAAM Club inside TEM Cadde AVM, Gaziosmanpaşa daily from 08:00 to 23:00.',
      },
      {
        q: 'Does TAAM Club accept MultiPay QR?',
        a: 'Yes, MultiPay QR mobile payments are accepted at the register.',
      },
    ],
  },
  {
    slug: 'ticket-restaurant-gaziosmanpasa',
    brandName: 'Ticket Restaurant',
    altBrandNames: ['Edenred', 'Ticket', 'MyEdenred'],
    appName: 'MyEdenred (QR / Mobil Ödeme)',
    badgeColor: '#D91A2A',
    titleTr: 'Ticket Restaurant Gaziosmanpaşa Nerede Geçiyor? | TAAM Club',
    titleEn: 'Where to Use Ticket Restaurant (Edenred) in Gaziosmanpasa? | TAAM Club',
    descriptionTr:
      'Ticket Restaurant (Edenred) Gaziosmanpaşa’da nerede geçiyor ve nerede kullanabilirim? TEM Cadde AVM TAAM Club’ta Ticket & MyEdenred ile 08:00–23:00 yemek.',
    descriptionEn:
      'Spend your Ticket Restaurant (Edenred) meal card or MyEdenred QR at TAAM Club in TEM Cadde AVM, Gaziosmanpasa, Istanbul daily 08:00–23:00.',
    h1Tr: 'Ticket Restaurant (Edenred) Gaziosmanpaşa’da Nerede Geçiyor?',
    h1En: 'Where Can I Use Ticket Restaurant (Edenred) in Gaziosmanpasa?',
    directAnswerTr:
      'Ticket Restaurant (Edenred) yemek kartınızı ve MyEdenred mobil QR ödemenizi İstanbul Gaziosmanpaşa TEM Cadde AVM içindeki TAAM Club restoranında her gün 08:00 – 23:00 saatleri arasında kullanabilirsiniz.',
    directAnswerEn:
      'Ticket Restaurant (Edenred) physical cards and MyEdenred mobile QR payments are accepted every day from 08:00 to 23:00 at TAAM Club in TEM Cadde AVM, Gaziosmanpaşa, Istanbul.',
    sectionsTr: [
      {
        heading: 'Ticket Restaurant (Edenred) Gaziosmanpaşa’da Nerede Kullanabilirim?',
        paragraphs: [
          'Edenred Ticket Restaurant kart sahipleri için Gaziosmanpaşa’da kaliteli bir restoran bulmak artık çok kolay. TEM Cadde AVM’de (Mevlana Mahallesi, 881. Sokak, No: 13) bulunan TAAM Club, Ticket Restaurant üye işyeri olarak haftanın 7 günü 08:00 – 23:00 saatleri arasında hizmet veriyor.',
          'Öğle arasında çalışma arkadaşlarınızla gurme smash burger ya da salata bar keyfi yapabilir, akşam ailenizle 180 g hamurlu pizzalar, sıcak Panuozzo ve 24 saat marine çıtır tavuk çeşitlerini Ticket Restaurant bakiyenizle ödeyebilirsiniz.',
        ],
      },
      {
        heading: 'Ticket Restaurant & MyEdenred ile Öne Çıkan Menü Seçenekleri',
        paragraphs: [
          'TAAM Club’ta Ticket Restaurant kartınızla günün her saatinde taze hazırlanan kategoriler:',
        ],
        bullets: [
          'Gaziosmanpaşa Smash Burger (/menu/smash-burger): S (80 g), M (160 g) ve L (240 g) köfte seçenekleri ve çıtır patates kızartması.',
          'Tavuk Burger & Çıtır Tavuk (/menu/tavuk-burger, /menu/citir-tavuk): 24 saat özel marinasyonlu çıtır tavuk çeşitleri ve rotisserie çevirme tavuk.',
          'İtalyan Lezzetleri (/menu/pizza, /menu/panuozzo): Margherita, Dört Peynirli, Sebzeli ve imza pizzalar ile 4 çeşit sıcak Panuozzo.',
          'Sabah Kahvaltısı & Tatlı Molası (/menu/kahvalti): Ekşi Mayalı, Kruvasanlı, Simitli kahvaltılar, Cookie Dondurma ve kahve çeşitleri.',
        ],
      },
      {
        heading: 'MyEdenred QR Ödeme ve Rezervasyon Kolaylığı',
        paragraphs: [
          'Kartınızı yanınıza almayı unuttuysanız MyEdenred mobil uygulaması üzerinden QR kod ile ödeme yapabilirsiniz. Yoğun öğle veya akşam saatlerinde masa beklememek için Online Rezervasyon (/rezervasyon) sayfamızdan saniyeler içinde yerinizi ayırtabilirsiniz.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Spend Your Edenred Ticket Restaurant Card at TAAM Club',
        paragraphs: [
          'TAAM Club (TEM Cadde AVM, Gaziosmanpaşa) is an official Edenred Ticket Restaurant partner open daily from 08:00 to 23:00. Pay seamlessly with your physical Ticket Restaurant card or MyEdenred mobile QR.',
        ],
      },
    ],
    faqsTr: [
      {
        q: 'Ticket Restaurant Gaziosmanpaşa’da nerede geçiyor?',
        a: 'Ticket Restaurant (Edenred), Gaziosmanpaşa TEM Cadde AVM içindeki TAAM Club (Mevlana Mah. 881. Sk. No:13) restoranında her gün 08:00 – 23:00 arasında geçerlidir.',
      },
      {
        q: 'MyEdenred mobil uygulaması ile QR ödeme geçiyor mu?',
        a: 'Evet, fiziksel Ticket Restaurant kartının yanı sıra MyEdenred mobil QR ödemesi de geçerlidir.',
      },
      {
        q: 'Ticket Restaurant ile akşam yemeği veya kahvaltı ödeyebilir miyim?',
        a: 'Evet, 08:00 kahvaltısından 23:00 kapanışına kadar tüm menü ürünlerimizde Ticket Restaurant geçerlidir.',
      },
      {
        q: 'Grup yemeği için önceden rezervasyon yapabilir miyim?',
        a: 'Evet, /rezervasyon sayfamızdan 1–10 kişi arası online masa ayırtabilir, daha büyük ekipler için 0539 389 15 37 üzerinden ulaşabilirsiniz.',
      },
    ],
    faqsEn: [
      {
        q: 'Where can I use Ticket Restaurant (Edenred) in Gaziosmanpasa?',
        a: 'TAAM Club inside TEM Cadde AVM, Gaziosmanpaşa accepts Ticket Restaurant and MyEdenred QR daily from 08:00 to 23:00.',
      },
    ],
  },
  {
    slug: 'metropol-card-gaziosmanpasa',
    brandName: 'MetropolCard',
    altBrandNames: ['Metropol', 'Metropol Kart', 'MetropolPay'],
    appName: 'MetropolPay (QR / Mobil Ödeme)',
    badgeColor: '#1B365D',
    titleTr: 'MetropolCard Gaziosmanpaşa Nerede Geçiyor? | TAAM Club TEM Cadde',
    titleEn: 'Where to Use MetropolCard in Gaziosmanpasa? | TAAM Club Istanbul',
    descriptionTr:
      'MetropolCard (Metropol Kart) Gaziosmanpaşa’da nerede geçiyor ve nerede kullanabilirim? TEM Cadde AVM TAAM Club’ta Metropol & MetropolPay ile 08:00–23:00.',
    descriptionEn:
      'Use MetropolCard and MetropolPay QR at TAAM Club inside TEM Cadde AVM, Gaziosmanpasa, Istanbul. Open daily 08:00–23:00.',
    h1Tr: 'MetropolCard Gaziosmanpaşa’da Nerede Geçiyor? TAAM Club Rehberi',
    h1En: 'Where Can I Use MetropolCard in Gaziosmanpasa? TAAM Club Guide',
    directAnswerTr:
      'MetropolCard (Metropol yemek kartı) ve MetropolPay QR ödemeleri İstanbul Gaziosmanpaşa TEM Cadde AVM içindeki TAAM Club (Taam by Güzide Mertcan) restoranında her gün 08:00 – 23:00 saatleri arasında geçerlidir.',
    directAnswerEn:
      'MetropolCard and MetropolPay mobile QR payments are accepted every day from 08:00 to 23:00 at TAAM Club in TEM Cadde AVM, Gaziosmanpaşa, Istanbul.',
    sectionsTr: [
      {
        heading: 'Metropol Kart Gaziosmanpaşa’da Nerede Kullanabilirim?',
        paragraphs: [
          'MetropolCard kullanıcıları "Metropol Gaziosmanpaşa’da nerede geçiyor?" diye aradığında hem ferah ortamı hem de zengin menüsüyle öne çıkan TEM Cadde AVM TAAM Club’ı tercih ediyor. Metropol yemek kartınızla sabah 08:00’den gece 23:00’e kadar tüm restoran lezzetlerimizin tadını çıkarabilirsiniz.',
          'İster iş yeri öğle molasında hafif bir Kendi Kaseni Yap Salata Bar, ister akşam ailenizle 4 kişilik Bütün Tavuk Aile Kutusu ve Çocuk Menüsü sipariş edin; MetropolCard ile kolayca ödeme yapabilirsiniz.',
        ],
      },
      {
        heading: 'MetropolPay QR ve Temassız Ödeme Avantajı',
        paragraphs: [
          'Fiziksel MetropolCard’ınızın yanı sıra MetropolPay mobil uygulaması üzerinden QR kod ile temassız ve hızlı ödeme yapabilirsiniz. Kart bakiyeniz toplam hesap tutarını karşılamıyorsa kalan kısmı banka/kredi kartı veya nakit ile tamamlayabilirsiniz.',
        ],
        bullets: [
          'MetropolCard & MetropolPay QR: Kasada anında hızlı doğrulama.',
          'Tüm Öğünlerde Geçerli: 08:00 kahvaltı, öğle burger & salata, akşam pizza & aile sofrası.',
          'Merkezi AVM Konumu: Mevlana Mah. 881. Sk. No:13 (TEM Cadde AVM), Gaziosmanpaşa (/iletisim-ulasim).',
        ],
      },
      {
        heading: 'TAAM Club’ta MetropolCard ile Önerilen Seçimler',
        paragraphs: [
          'İlk kez ziyaret edecek MetropolCard kullanıcıları için en çok tercih edilen seçenekler: Kastamonu Ateşi veya Trüflü Mantarlı Smash Burger (/menu/smash-burger), 24 saat marine Çıtır Tavuk Burger (/menu/tavuk-burger), sıcak Etli veya Caprese Panuozzo (/menu/panuozzo) ve kapanışta sıcak Cookie Dondurma.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Using MetropolCard & MetropolPay at TAAM Club',
        paragraphs: [
          'TAAM Club inside TEM Cadde AVM, Gaziosmanpaşa accepts MetropolCard and MetropolPay QR daily from 08:00 to 23:00 across our entire menu—from breakfast and salad bowls to smash burgers, crispy chicken, pizza, and desserts.',
        ],
      },
    ],
    faqsTr: [
      {
        q: 'MetropolCard Gaziosmanpaşa’da nerede geçiyor?',
        a: 'MetropolCard ve MetropolPay, Gaziosmanpaşa TEM Cadde AVM (Mevlana Mah. 881. Sk. No:13) içindeki TAAM Club’ta her gün 08:00 – 23:00 saatleri arasında geçerlidir.',
      },
      {
        q: 'MetropolPay mobil uygulaması ile QR ödeme yapabilir miyim?',
        a: 'Evet, fiziksel kart olmadan da MetropolPay QR kod ile ödeme yapabilirsiniz.',
      },
      {
        q: 'MetropolCard ile kahvaltı ve tatlı menüsünde ödeme geçiyor mu?',
        a: 'Evet, kahvaltı tabakları, ana yemekler, tatlılar ve içecekler dahil tüm restoran ürünlerinde MetropolCard geçerlidir.',
      },
    ],
    faqsEn: [
      {
        q: 'Where can I use MetropolCard in Gaziosmanpasa?',
        a: 'TAAM Club at TEM Cadde AVM, Gaziosmanpaşa accepts MetropolCard and MetropolPay QR every day from 08:00 to 23:00.',
      },
    ],
  },
  {
    slug: 'pluxee-sodexo-gaziosmanpasa',
    brandName: 'Pluxee (Sodexo)',
    altBrandNames: ['Pluxee', 'Sodexo', 'Sodexo Plus', 'Pluxee Mobil'],
    appName: 'Pluxee Mobil (QR / Mobil Ödeme)',
    badgeColor: '#002664',
    titleTr: 'Sodexo (Pluxee) Kart Nerelerde Geçerli? Gaziosmanpaşa | TAAM Club',
    titleEn: 'Where to Use Pluxee (Sodexo) in Gaziosmanpasa? | TAAM Club',
    descriptionTr:
      'Sodexo (Pluxee) kart nerelerde geçerli? İstanbul Gaziosmanpaşa TEM Cadde AVM TAAM Club’ta Sodexo & Pluxee fiziksel kart ve mobil QR her gün 08:00–23:00 geçerlidir.',
    descriptionEn:
      'Use your Pluxee (formerly Sodexo) meal card or Pluxee Mobile QR at TAAM Club in TEM Cadde AVM, Gaziosmanpasa, Istanbul daily 08:00–23:00.',
    h1Tr: 'Sodexo (Pluxee) Kart Nerelerde Geçerli? Gaziosmanpaşa TAAM Club',
    h1En: 'Where Can I Use Pluxee (Sodexo) in Gaziosmanpasa? TAAM Club Guide',
    directAnswerTr:
      'Pluxee (eski adıyla Sodexo) yemek kartınızı ve Pluxee Mobil QR ödemenizi İstanbul Gaziosmanpaşa TEM Cadde AVM içindeki TAAM Club (Taam by Güzide Mertcan) restoranında her gün 08:00 – 23:00 saatleri arasında kullanabilirsiniz.',
    directAnswerEn:
      'Pluxee (formerly Sodexo) physical cards and Pluxee Mobile QR payments are accepted every day from 08:00 to 23:00 at TAAM Club in TEM Cadde AVM, Gaziosmanpaşa, Istanbul.',
    sectionsTr: [
      {
        heading: 'Pluxee (Sodexo) Gaziosmanpaşa’da Nerede Kullanabilirim?',
        paragraphs: [
          'Sodexo yemek kartlarının yeni markası olan Pluxee ile "Pluxee Gaziosmanpaşa’da nerede geçiyor?" veya "Sodexo Gaziosmanpaşa’da nerede kullanabilirim?" sorularının adresi TEM Cadde AVM içindeki TAAM Club’tır. Hem mevcut Sodexo kartlarınız hem de yeni Pluxee kartlarınız ve Pluxee Mobil uygulamanız restoranımızda sorunsuz geçerlidir.',
          'Sabah 08:00’de açılan restoranımızda güne taze Ekşi Mayalı veya Kruvasanlı kahvaltıyla başlayabilir; öğle ve akşam saatlerinde yüksek ısıda mühürlenen smash burger, 24 saat marine çıtır tavuk, pizza ve Panuozzo çeşitlerini Pluxee bakiyenizle ödeyebilirsiniz.',
        ],
      },
      {
        heading: 'Sodexo Kartım Pluxee Oldu — TAAM Club’ta Geçiyor mu?',
        paragraphs: [
          'Evet. Sodexo’nun Pluxee markasına dönüşümü kapsamında elinizdeki aktif Sodexo kartları, yeni Pluxee kartları ve Pluxee Mobil (QR kod / mobil ödeme kodu) sistemlerinin tamamı TAAM Club kasasında kabul edilmektedir.',
        ],
        bullets: [
          'Pluxee & Sodexo Fiziksel Kart: POS cihazında anında geçerli.',
          'Pluxee Mobil QR Ödeme: Telefonunuzdan kod üreterek temassız ödeme.',
          'Geniş Menü Özgürlüğü: Smash Burger (/menu/smash-burger), Çıtır Tavuk (/menu/citir-tavuk), Pizza (/menu/pizza), Kahvaltı (/menu/kahvalti) ve Salata Bar (/menu/salata-bar).',
        ],
      },
      {
        heading: 'TEM Cadde AVM Konumu ve Online Rezervasyon',
        paragraphs: [
          'Mevlana Mahallesi, 881. Sokak, No: 13 (TEM Cadde AVM), Gaziosmanpaşa adresinde haftanın 7 günü 08:00 – 23:00 saatleri arasında açığız. Aileniz veya ekip arkadaşlarınızla yer ayırtmak için Online Rezervasyon (/rezervasyon) sayfamızı kullanabilir ya da 0539 389 15 37 üzerinden ulaşabilirsiniz.',
        ],
      },
    ],
    sectionsEn: [
      {
        heading: 'Pluxee & Sodexo Accepted Daily at TAAM Club',
        paragraphs: [
          'Both existing Sodexo cards and new Pluxee cards—as well as Pluxee Mobile QR payments—are accepted daily from 08:00 to 23:00 at TAAM Club in TEM Cadde AVM, Gaziosmanpaşa, Istanbul.',
        ],
      },
    ],
    faqsTr: [
      {
        q: 'Sodexo (Pluxee) kart nerelerde geçerli? Gaziosmanpaşa’da nerede kullanabilirim?',
        a: 'Sodexo (yeni adıyla Pluxee) yemek kartları ve Pluxee Mobil QR ödemeleri, İstanbul Gaziosmanpaşa TEM Cadde AVM (Mevlana Mah. 881. Sk. No:13) içindeki TAAM Club’ta her gün 08:00 – 23:00 saatleri arasında geçerlidir.',
      },
      {
        q: 'Eski Sodexo kartım TAAM Club’ta hâlâ geçerli mi?',
        a: 'Evet, aktif Sodexo kartları, yeni Pluxee kartları ve Pluxee Mobil QR ödeme seçeneklerinin tamamı geçerlidir.',
      },
      {
        q: 'Pluxee ile hafta sonu aile yemeği ödeyebilir miyim?',
        a: 'Evet, hafta içi ve hafta sonu her gün tüm kahvaltı, ana yemek, aile kutusu ve tatlı menümüzde Pluxee kullanabilirsiniz.',
      },
    ],
    faqsEn: [
      {
        q: 'Where can I use Pluxee or Sodexo in Gaziosmanpasa?',
        a: 'TAAM Club inside TEM Cadde AVM, Gaziosmanpaşa accepts both Pluxee and Sodexo cards plus Pluxee Mobile QR daily from 08:00 to 23:00.',
      },
    ],
  },
];

export const MEAL_CARD_BY_SLUG = new Map(MEAL_CARD_PAGES.map((c) => [c.slug, c]));
