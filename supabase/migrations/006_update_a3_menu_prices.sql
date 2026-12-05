-- TAAM Club — A3 Menü Güncel Fiyat, Açıklama ve Yeni Ürün Senkronizasyonu
-- Kaynak: TAAM FOOD A3 MENÜ (güncel fiyat listesi)

-- SMASH BURGER
UPDATE public.products SET price = 590, variants = '[{"label_tr":"S - 80 g","label_en":"S - 80 g","price":590},{"label_tr":"M - 160 g","label_en":"M - 160 g","price":760},{"label_tr":"L - 240 g","label_en":"L - 240 g","price":930}]'::jsonb WHERE name_tr = 'Kastamonu Ateşi';
UPDATE public.products SET price = 620, variants = '[{"label_tr":"S - 80 g","label_en":"S - 80 g","price":620},{"label_tr":"M - 160 g","label_en":"M - 160 g","price":790},{"label_tr":"L - 240 g","label_en":"L - 240 g","price":960}]'::jsonb WHERE name_tr = 'Trüflü Mantarlı';
UPDATE public.products SET name_tr = 'Füme Kaburgalı', name_en = 'Smoked Rib Burger', price = 630, description_tr = 'Smash burger köftesi, kuru et, küflü peynir ve roka. Patates kızartması ile servis edilir.', variants = '[{"label_tr":"S - 80 g","label_en":"S - 80 g","price":630},{"label_tr":"M - 160 g","label_en":"M - 160 g","price":800},{"label_tr":"L - 240 g","label_en":"L - 240 g","price":970}]'::jsonb WHERE name_tr IN ('Beef Special', 'Füme Kaburgalı');
UPDATE public.products SET price = 530, variants = '[{"label_tr":"S - 80 g","label_en":"S - 80 g","price":530},{"label_tr":"M - 160 g","label_en":"M - 160 g","price":690},{"label_tr":"L - 240 g","label_en":"L - 240 g","price":860}]'::jsonb WHERE name_tr = 'Cheese Burger';
UPDATE public.products SET name_tr = 'Taam İmza Burger', price = 530, variants = '[{"label_tr":"S - 80 g","label_en":"S - 80 g","price":530},{"label_tr":"M - 160 g","label_en":"M - 160 g","price":690},{"label_tr":"L - 240 g","label_en":"L - 240 g","price":860}]'::jsonb WHERE name_tr IN ('TAAM Burger', 'Taam İmza Burger');
UPDATE public.products SET name_tr = 'Meksika Acılı', price = 530, variants = '[{"label_tr":"S - 80 g","label_en":"S - 80 g","price":530},{"label_tr":"M - 160 g","label_en":"M - 160 g","price":690},{"label_tr":"L - 240 g","label_en":"L - 240 g","price":860}]'::jsonb WHERE name_tr IN ('Mexican Burger', 'Meksika Acılı');

-- TAVUK BURGER
UPDATE public.products SET price = 520 WHERE name_tr IN ('Ranch Sauce Tavuk Burger', 'Ranch Soslu');
UPDATE public.products SET price = 530 WHERE name_tr IN ('Spicy Jam Tavuk Burger', 'Acı Reçelli');
UPDATE public.products SET price = 510 WHERE name_tr IN ('Classic Chicken Burger', 'Classic Tavuk Burger');
UPDATE public.products SET price = 520 WHERE name_tr IN ('Coleslaw Chicken Burger', 'Coleslaw Tavuk Burger');

-- ÇITIR TAVUK & KANAT
UPDATE public.products SET price = 420, variants = '[{"label_tr":"6 Adet + 1 Sos (800 kcal)","label_en":"6 Pcs + 1 Sauce (800 kcal)","price":420},{"label_tr":"10 Adet + 2 Sos (1210 kcal)","label_en":"10 Pcs + 2 Sauces (1210 kcal)","price":575},{"label_tr":"14 Adet + 3 Sos (1620 kcal)","label_en":"14 Pcs + 3 Sauces (1620 kcal)","price":730}]'::jsonb WHERE name_tr = 'Crispy Wings (Çıtır Kanat)';
UPDATE public.products SET price = 410, variants = '[{"label_tr":"6 Parça + 1 Sos (540 kcal)","label_en":"6 Pcs + 1 Sauce (540 kcal)","price":410},{"label_tr":"10 Parça + 2 Sos (900 kcal)","label_en":"10 Pcs + 2 Sauces (900 kcal)","price":520},{"label_tr":"14 Parça + 3 Sos (1260 kcal)","label_en":"14 Pcs + 3 Sauces (1260 kcal)","price":630}]'::jsonb WHERE name_tr = 'Crispy Chicken Pieces (Çıtır Tavuk Parçaları)';
UPDATE public.products SET price = 430 WHERE name_tr IN ('Crispy Chicken Wrap (Çıtır Tavuk Dürüm)', 'Dürüm Çıtır Tavuklu');

-- ROTISSERIE
UPDATE public.products SET name_tr = '3 Mezeli Yarım Tavuk Tabağı', price = 740, description_tr = 'Lavaş ekmeği üzerinde nar gibi kızarmış yarım tavuk, nohutlu pirinç pilavı ve günlük hazırlanan 3 çeşit meze (havuç tarator, mor lahana tarator, köz kapya biber salatası) ile servis edilir. • ~1150 kcal' WHERE name_tr IN ('Yarım Tavuk Tabağı', '3 Mezeli Yarım Tavuk Tabağı');
UPDATE public.products SET price = 980 WHERE name_tr = 'Bütün Tavuk / Aile Kutusu';
UPDATE public.products SET price = 420 WHERE name_tr = 'Tavuklu Pilav';

-- PIZZA
UPDATE public.products SET price = 530 WHERE name_tr = 'Margherita';
UPDATE public.products SET price = 750 WHERE name_tr = 'Kastamonu Sucuklu Pizza';
UPDATE public.products SET price = 950, description_tr = 'Harissa sos, mozzarella, Kastamonu pastırma, suda mozzarella, fesleğen. • 180 g hamur • ~1000 kcal' WHERE name_tr = 'Kastamonu Pastırmalı Pizza';
UPDATE public.products SET name_tr = 'Trüflü Mantarlı Pizza', price = 810 WHERE name_tr IN ('Trüflü Fungi Pizza', 'Trüflü Mantarlı Pizza');
UPDATE public.products SET name_tr = 'Dört Peynirli Pizza', price = 760 WHERE name_tr IN ('Quattro Formaggi', 'Dört Peynirli Pizza');
UPDATE public.products SET name_tr = 'Barbekü Çıtır Tavuklu Pizza', price = 740 WHERE name_tr IN ('BBQ Tavuklu Pizza', 'Barbekü Çıtır Tavuklu Pizza');
UPDATE public.products SET name_tr = 'Sebzeli Pizza', price = 680 WHERE name_tr IN ('Vejetaryen Pizza', 'Sebzeli Pizza');
UPDATE public.products SET price = 940 WHERE name_tr = 'Dubai Pizza';
UPDATE public.products SET price = 730 WHERE name_tr = 'Çikolatalı Pizza';

-- PANUOZZO
UPDATE public.products SET price = 670, description_tr = 'Cheddar sos, kornişon turşusu, dana helal sosis, parmesan peyniri. • 180 g hamur • ~870 kcal' WHERE name_tr = 'Sosisli Panuozzo';
UPDATE public.products SET price = 640 WHERE name_tr = 'Acılı Tavuklu Panuozzo';
UPDATE public.products SET price = 640 WHERE name_tr = 'Caprese Classic Panuozzo';
UPDATE public.products SET price = 940 WHERE name_tr = 'Etli Panuozzo';

-- ÇOCUK MENÜSÜ & PATATESLER
UPDATE public.products SET price = 490 WHERE name_tr IN ('Çocuk Menüsü Tavuk Burger', 'Çocuk Menüsü Et Burger');
UPDATE public.products SET price = 250 WHERE name_tr IN ('French Fries (Patates Kızartması)', 'Patates Kızartması');
UPDATE public.products SET price = 310 WHERE name_tr IN ('Cheddar Sauce French Fries', 'Cheddar Soslu Patates Kızartması');
UPDATE public.products SET price = 430 WHERE name_tr IN ('Sweet French Fries (Tatlı Patates)', 'Tatlı Patates Kızartması');

-- SALATA BAR & GARNİTÜRLER
UPDATE public.products SET name_tr = 'Kendi Kaseni Kendin Yap', price = 550 WHERE name_tr IN ('Kendi Salatanı Kendin Yap', 'Kendi Kaseni Kendin Yap');
UPDATE public.products SET price = 70 WHERE name_tr IN ('Salata Bar Ekstra Ürün (1 Çeşit)', 'Ekstra Sos');
UPDATE public.products SET price = 150 WHERE name_tr IN ('Coleslaw', 'Patates Püresi Kaşarlı', 'Patates Püresi', 'Köz Kapya, Biberler, Domates, Mantar', 'Meze & Garnitür Çeşitleri');
UPDATE public.products SET name_tr = 'Domatesli Bulgur Pilavı', price = 170 WHERE name_tr IN ('Taam Siyez Bulgur Pilavı', 'Domatesli Bulgur Pilavı');
UPDATE public.products SET price = 180 WHERE name_tr = 'Tereyağlı Nohutlu Pilav';
UPDATE public.products SET price = 200 WHERE name_tr = 'Mac & Cheese';

-- KAHVALTI
UPDATE public.products SET price = 860, description_tr = 'Çırpılmış yumurta, cherry domates, salatalık, avokado, labne peyniri, tereyağı, siyah ve yeşil zeytin, göz yumurta. 2 adet çay ile. • ~750 kcal' WHERE name_tr = 'Ekşi Mayalı Kahvaltı';
UPDATE public.products SET price = 850, description_tr = 'Çırpılmış yumurta, Ezine beyaz peynir, cherry domates, salatalık, reçel. 2 adet çay ile. • ~900 kcal' WHERE name_tr = 'Kruvasanlı Kahvaltı';
UPDATE public.products SET price = 710, description_tr = 'Simit, çırpılmış yumurta, cherry domates, salatalık, üçgen peynir, siyah ve yeşil zeytin. 2 adet çay ile. • ~720 kcal' WHERE name_tr = 'Simitli Kahvaltı';

-- DONDURMA
UPDATE public.products SET price = 350 WHERE name_tr IN ('Bal Petekli Dondurma', 'Tuzlu Karamelli Dondurma', 'Tiramisu Dondurma');
UPDATE public.products SET price = 250 WHERE name_tr IN ('Frozen Yoğurt Sade', 'Dondurma Sade');
UPDATE public.products SET price = 650 WHERE name_tr = 'Özgür Ol, Dondurmalı Kaseni Yap';

-- TATLI
UPDATE public.products SET name_tr = 'Çikolata Burger', name_en = 'Chocolate Burger', price = 570, description_tr = 'Özel brioche ekmeği arasında yoğun çikolata dolgusu ile TAAM imzalı tatlı burger. • ~550 kcal', is_new = true WHERE name_tr IN ('Sıcak Elmalı Crumble', 'Çikolata Burger');
UPDATE public.products SET price = 410 WHERE name_tr IN ('Sıcak Vişneli Crumble', 'Tahin Cinnamon Roll');
UPDATE public.products SET name_tr = 'Deniz Tuzlu & Karamelli Cookie', price = 430 WHERE name_tr IN ('Deniz Tuzlu & Karamel', 'Deniz Tuzlu & Karamelli Cookie');
UPDATE public.products SET price = 420 WHERE name_tr = 'Çıtır Çikolatalı Kek';
UPDATE public.products SET price = 550 WHERE name_tr IN ('Çikolatalı Pancake', 'Vişneli Pancake');

-- MEŞRUBATLAR
UPDATE public.products SET price = 170 WHERE name_tr IN ('Niğde Gazozu', 'Cola Turka', 'Cola Turka Şekersiz', 'Meysu Portakallı Gazoz', 'Juss Tea Limon', 'Juss Tea Şeftali', 'Juss Tea Ananas Mango');
