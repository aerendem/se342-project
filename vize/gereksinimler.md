# Teknik Servis ve Tamir Takip Sistemi: Gereksinimler

Senaryo: Müşteri arızalı cihazı için servis talebi açar. Servis görevlisi talebi bir teknisyene atar. Teknisyen inceler ve fiyat teklifi hazırlar. Müşteri kabul ederse onarım başlar, reddederse talep kapanır ve onarım başlamaz. Onarım bitince cihaz müşteriye teslim edilir. Teklif kabul edilmeden onarım başlayamaz.

## İşlevsel gereksinimler

- **FR-01** Müşteri, kendi cihazı için cihaz türü, marka/model ve arıza açıklaması girerek servis talebi açabilir. Talep `acik` durumuyla başlar ve durum geçmişine ilk kaydı düşer. Boş arıza açıklaması reddedilir.
- **FR-02** Servis görevlisi, `acik` durumundaki bir talebi yalnızca rolü `teknisyen` olan bir kullanıcıya atayabilir. Atama ile durum `atandi` olur ve geçmişe yazılır. Başka roldeki kullanıcıya atama veritabanında reddedilir.
- **FR-03** Talebe atanmış teknisyen incelemeyi başlatabilir; durum `atandi` iken `inceleniyor` olur. Talebe atanmamış bir teknisyen bu talebe teklif giremez.
- **FR-04** Teknisyen, incelediği talep için tutarı 0'dan büyük tek bir fiyat teklifi oluşturur. Teklif kaydedilince durum `teklif_verildi` olur. Aynı talebe ikinci teklif girilemez.
- **FR-05** Müşteri, bekleyen teklifi kabul edebilir veya reddedebilir. Kabulde karar ve karar tarihi yazılır; durum değişmez, onarımı teknisyen başlatır. Rette talep `reddedildi` durumuyla kapanır, kapanış tarihi yazılır ve onarım başlamaz.
- **FR-06** Onarım ancak müşterinin kabul ettiği teklif varken başlayabilir (`teklif_verildi` sonrası `onarimda`). Kabul edilmemiş teklifte onarımı başlatma girişimi veritabanı tarafından reddedilir.
- **FR-07** Teknisyen onarımı bitirip cihazı müşteriye teslim edince talep `tamamlandi` olur ve kapanış tarihi yazılır.
- **FR-08** Her durum değişikliği; talep, önceki durum, yeni durum, değişikliği yapan kişi ve zaman ile `durum_gecmisleri` tablosuna yazılır. Bir talebin geçmişi kronolojik sırayla listelenebilir.

## İşlevsel olmayan gereksinimler

- **NFR-01 (Bütünlük):** Şu 4 geçersiz işlem veritabanında reddedilir: teknisyen olmayana atama, ikinci teklif, kabul öncesi onarım, atanmamış teknisyenin teklifi. Ölçüt: `negatif-denemeler.sql` içindeki 4 denemenin 4'ü de hata verir (4/4); sonuç `negatif-ciktilari.txt` dosyasındadır.
- **NFR-02 (İzlenebilirlik):** Her durum değişikliği için tam bir geçmiş kaydı bulunur. Ölçüt: seed sonrası talep 1 için 6 kayıt (`acik` ile `tamamlandi` arası) döner; her kayıtta değiştiren kişi ve zaman dolu, zamanlar artan sıradadır; seed sonrası toplam geçmiş kaydı 20'dir.
- **NFR-03 (Tekrarlanabilirlik):** `schema.sql`, `seed.sql` ve `queries.sql` boş bir PostgreSQL 16 veritabanında bu sırayla `ON_ERROR_STOP=1` ile hatasız çalışır. Ölçüt: 3 dosyanın 3'ü hatasız biter; `sorgu-ciktilari.txt` içinde Sorgu 1 için 2 satır, Sorgu 2 için 1 satır görünür.

## Kapsam

Kapsam içi: talep yaşam döngüsü, atama, inceleme, tek fiyat teklifi, müşteri kararı, onarım başlangıç kuralı, durum geçmişi, demo verisi ve iki zorunlu SQL sorgusu.
Kapsam dışı: web arayüzü ve çalışan uygulama (final kapsamındadır), ödeme alma, parça stoku, e-posta veya başka bildirimler, bir talepte birden çok cihaz, bir talebe birden çok teklif.

## Varsayımlar

- **V-01:** Bir talep tek cihaza aittir. Cihazı yalnızca sahibi adına talep açılabilir; başkasının cihazıyla talep oluşturulamaz.
- **V-02:** Bir talebe en fazla bir fiyat teklifi verilir.
- **V-03:** Açık talep durumları şunlardır: `acik`, `atandi`, `inceleniyor`, `teklif_verildi`, `onarimda`. `reddedildi` ve `tamamlandi` kapalı durumlardır.
- **V-04:** Teklif kararı verilene kadar `karar_tarihi` boştur; karar verilince doldurulur.
- **V-05:** Durum değişikliğini yapan kişi, uygulama katmanında oturumdan alınıp veritabanına `app.kullanici_id` ayarı ile iletilir; tetikleyici bu kişiyi geçmişe yazar.
- **V-06:** Kullanıcılar tek tabloda rol bilgisiyle tutulur (müşteri, servis görevlisi, teknisyen). Demo verisindeki kişiler örnek veridir.
- **V-07:** Cihaz teslimi ayrı bir durum değildir; `tamamlandi` durumu onarımın bittiğini ve cihazın müşteriye teslim edildiğini ifade eder.
