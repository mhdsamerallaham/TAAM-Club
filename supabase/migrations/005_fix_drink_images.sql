-- TAAM Club: Meşrubatlar kategorisindeki ürün görsellerini birebir ürün/marka eşleşmesiyle günceller.
-- Yanlış marka (Coca-Cola / Fanta vb.) Unsplash stok fotoğrafları kaldırılır,
-- yerine /images/drinks/ altındaki birebir marka fotoğrafları tanımlanır.

UPDATE public.products SET image_url = '/images/drinks/su.jpg' WHERE name_tr = 'Su';
UPDATE public.products SET image_url = '/images/drinks/ayran.jpg' WHERE name_tr = 'Ayran';
UPDATE public.products SET image_url = '/images/drinks/soda.jpg' WHERE name_tr = 'Soda';
UPDATE public.products SET image_url = '/images/drinks/nigde-gazozu.jpg' WHERE name_tr = 'Niğde Gazozu';
UPDATE public.products SET image_url = '/images/drinks/cola-turka.jpg' WHERE name_tr = 'Cola Turka';
UPDATE public.products SET image_url = '/images/drinks/cola-turka-sekersiz.jpg' WHERE name_tr = 'Cola Turka Şekersiz';
UPDATE public.products SET image_url = '/images/drinks/meysu-portakalli-gazoz.jpg' WHERE name_tr = 'Meysu Portakallı Gazoz';
UPDATE public.products SET image_url = '/images/drinks/juss-tea-limon.jpg' WHERE name_tr = 'Juss Tea Limon';
UPDATE public.products SET image_url = '/images/drinks/juss-tea-seftali.jpg' WHERE name_tr = 'Juss Tea Şeftali';
UPDATE public.products SET image_url = '/images/drinks/juss-tea-ananas-mango.jpg' WHERE name_tr = 'Juss Tea Ananas Mango';
