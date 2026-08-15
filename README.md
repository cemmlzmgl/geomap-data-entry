# GeoMap Veri Girişi

Bir bina için TIFF mimari çizim ve XLSX kaynağından, yapılandırılmış bir JSON etiket dosyası
üretmek için yerel, gizlilik odaklı bir masaüstü uygulaması. Bu uygulama bir OCR, CAD/DGN
dönüştürücü veya doğrulama motoru **değildir** — tek sorumluluğu, hiyerarşik bina verisi girişini
pratik hale getirmek ve geçerli JSON üretmektir.

Tüm veriler yalnızca yerel bilgisayarda saklanır. TIFF, XLSX ve JSON dosyaları hiçbir bulut
servisine yüklenmez.

## Gereksinimler

- Node.js 18+ (geliştirme sırasında Node 22 ile test edilmiştir)
- macOS, Windows veya Linux (Electron destekli platformlar)

## Kurulum ve çalıştırma

```bash
npm install
npm run dev
```

`npm run dev`, Electron ana pencereyi HMR (sıcak yeniden yükleme) ile açar. Bu, uygulamayı yerel
olarak çalıştırmanın birincil yoludur.

> **Not:** Kabuğunuzda `ELECTRON_RUN_AS_NODE=1` tanımlıysa Electron ikili dosyası pencere açmak
> yerine düz bir Node süreci olarak çalışır. Bu değişkeni kaldırıp tekrar deneyin:
> `env -u ELECTRON_RUN_AS_NODE npm run dev`

Diğer komutlar:

```bash
npm run build        # electron-vite production build (out/)
npm run build:dir     # + electron-builder ile imzasız, paketlenmiş yerel uygulama (release/)
npm run generate-schema  # alan sözlüğünden schema/vaka.schema.json dosyasını yeniden üretir
npm test              # vitest ile otomatik testler
npm run typecheck     # tüm TypeScript projelerini denetler
```

## Temel iş akışı

1. Operatör bir vaka oluşturur veya mevcut bir vakayı açar (`VAKA_01` gibi bir kimlikle).
2. TIFF çizim ve XLSX kaynak dosyası eklenir (orijinal dosyalar hiçbir zaman değiştirilmez).
3. TIFF, yakınlaştırma/kaydırma destekli görüntüleyicide incelenir.
4. Sol gezinme ağacından kat, bağımsız bölüm, ortak alan, oda, pencere, kapı ve balkon eklenir/silinir.
5. Sağdaki form panelinde, seçili öğenin seviyesine ait sözlük alanları görüntülenir; her alan için
   değer, kaynak (`tiff`/`xlsx`/`varsayilan`/`manuel`) ve durum
   (`belirtilmis`/`cizimde_belirtilmemis`/`bos_izinli`/`belirsiz`) ayrı ayrı seçilir.
6. Varsayılan değerler **asla otomatik uygulanmaz** — operatör "Varsayılanı Kullan" düğmesine
   basmadıkça alan boş kalır.
7. "Kaydet" ile çalışma dosyası yerelde saklanır (ayrıca ~15 saniyede bir otomatik kaydedilir);
   kapatmadan önce kaydedilmemiş değişiklikler için uyarı gösterilir.
8. "JSON Önizleme / Dışa Aktar" ile önce okunabilir bir önizleme ve doğrulama sonucu gösterilir;
   yalnızca yapısal doğrulama geçtiğinde `<VAKA_KIMLIGI>.json` dışa aktarılabilir.
9. Dışa aktarılan (veya çalışma) JSON dosyası tekrar açılıp düzenlemeye devam edilebilir.

Sol alttaki "Örnek Demo Vakasını Aç" düğmesi, `resources/demo/VAKA_DEMO.json` içindeki sentetik
örnek veriyi (şemaya tam uyan, tüm zorunlu alanları dolu bir örnek) çalışma alanına açar — gerçek
TIFF/XLSX dosyası olmadan arayüzü hızlıca denemek için kullanılabilir.

## Mimari / modüller

```
electron/            Electron ana süreç (Node tarafı)
  main.ts               pencere, IPC kayıtları, geomap-tiles:// protokolü, CSP
  preload.ts             contextBridge ile renderer'a güvenli API yüzeyi
  paths.ts                çalışma alanı / önbellek dizini çözümleme
  ipc/dictionary.ts       alan sözlüğü yükleme (yalnızca okuma)
  ipc/xlsx.ts              vakanın XLSX kaynağını salt-okunur tablo olarak okuma
  ipc/tiff.ts               sharp/libvips ile Deep Zoom (DZI) karo piramidi üretimi
  ipc/caseStore.ts         vaka çalışma dosyalarının liste/aç/kaydet/sil işlemleri
  ipc/exportJson.ts        dışa aktarım öncesi doğrulama + yazma

shared/               Platformdan bağımsız, saf TypeScript (main ve renderer'da ortak)
  dictionary/            sözlük satırlarını tipli FieldDictionary'ye dönüştürme
  model/                  vaka belge modeli, boş varlık üreticileri, alan erişim yardımcıları
  schema/                 sözlükten JSON Schema üretimi + ajv doğrulama sarmalayıcısı
  ipc/types.ts             renderer'a açılan `window.geomap` API'sinin tip tanımı

renderer/src/         React + TypeScript arayüzü (Türkçe)
  state/caseStore.ts      zustand + immer ile uygulama durumu
  components/Tree            sol gezinme ağacı, ekle/sil düğmeleri
  components/FormPanel        sözlük odaklı, dinamik alan formu
  components/TiffViewer        OpenSeadragon tabanlı TIFF görüntüleyici
  components/XlsxPanel         salt-okunur XLSX tablo görünümü
  components/JsonPreview       dışa aktarım öncesi JSON önizleme + doğrulama hataları
  components/CaseManager       vaka oluşturma/açma ekranı

schema/vaka.schema.json    Dışa aktarılan her JSON için geçerli, sözlükten üretilmiş şema
resources/dictionary/       Alan sözlüğünün salt-okunur bir kopyası (uygulamayla birlikte gelir)
resources/demo/              Örnek/demo vaka JSON'u
tests/                       vitest testleri
```

### TIFF görüntüleyici neden `sharp` + Deep Zoom kullanıyor?

Gerçek taranmış mimari projeler genellikle tek şeritli, **CCITT Group 4** sıkıştırmalı, 1-bit
TIFF'lerdir ve çok büyük olabilir (test edilen örnek: 5984×47205 piksel). Tarayıcı `<canvas>`/`<img>`
ve saf JavaScript TIFF kütüphaneleri (utif.js, geotiff.js) bu sıkıştırmayı çözemez. Bunun yerine ana
süreçte `sharp` (libvips/libtiff) TIFF'i çözüp bir Deep Zoom Image (DZI) karo piramidi üretir; bu
piramit orijinal dosyaya hiç dokunmadan yerel bir önbellek klasörüne yazılır ve renderer'da
OpenSeadragon ile pürüzsüz yakınlaştırma/kaydırma için kullanılır. Karolar, yalnızca önbellek
klasörüyle sınırlı, path-traversal korumalı özel bir `geomap-tiles://` protokolü üzerinden sunulur.

## Alan sözlüğünü güncelleme (kod değişikliği gerekmeden)

1. `resources/dictionary/Cikarilacak_Data_guncel.xlsx` dosyasını (veya uygulamanın "Sözlüğü
   Yenile" özelliğiyle işaret ettiğiniz başka bir dosyayı) açın.
2. Aynı altı sütunla (`Alan`, `Gereklilik`, `Veri tipi / değer biçimi`, `Yoksa varsayılan`,
   `Yoksa boş`, `Kayıt seviyesi`) yeni bir satır ekleyin. `Kayıt seviyesi` şu değerlerden biri
   olmalı: Bina, Kat, Bağımsız bölüm, Oda, Pencere, Kapı, Balkon, Ortak alan.
3. `npm run generate-schema` çalıştırarak `schema/vaka.schema.json` dosyasını yeniden üretin.
4. Uygulamayı yeniden başlatın (veya ileride eklenecek "Sözlüğü Yenile" ile yeniden yükleyin).

Yeni alan, doğru seviyenin formunda ve dışa aktarım şemasında otomatik olarak belirir — herhangi
bir uygulama kodu değişikliği gerekmez. Tanınmayan bir `Kayıt seviyesi` etiketi uygulamayı
çökertmez; sessizce atlanır ve sözlük yükleme sonucunda uyarı olarak raporlanır.

## JSON belge şekli

Her yakalanan değer `deger`, `kaynak`, `durum` üçlüsünü taşır (bkz. proje talebindeki örnek JSON).
İleride OCR güven skoru veya TIFF sınırlayıcı kutusu gibi isteğe bağlı alanlar (`guven`, `kutu`)
eklenebilir; bunlar manuel giriş sürümünde asla zorunlu değildir.

Çalışma dosyası (`<vaka>.case.json`) dışa aktarılan JSON ile aynı şekli taşır, yalnızca dahili
`_workspace` bloğunu (TIFF/XLSX yolları, karo önbelleği) fazladan içerir. Dışa aktarım bu bloğu
kaldırır ve yalnızca yapısal doğrulama geçtiğinde dosyayı yazar.

## Testler

```bash
npm test
```

Kapsanan alanlar: sözlük ayrıştırma (gerçek `.xlsx` dosyasıyla), kalıcı yerel numaralandırma
(silme sonrası numaraların yeniden kullanılmaması), JSON Schema doğrulama (geçerli belge, eksik
zorunlu alan, izin verilen/verilmeyen boş değer, hatalı veri tipi), varsayılan değerlerin asla
otomatik uygulanmaması, ve dışa aktarım/içe aktarım tur (round-trip) testleri.

## Kapsam dışı (v1)

OCR, model eğitimi, CAD/DGN üretimi, CityMax veya TKGM kural doğrulaması bu sürümde yoktur ve
kasıtlı olarak eklenmemiştir. Doğrulama yalnızca zorunlu alanlar, izin verilen boş değerler, temel
veri tipi ve JSON yapısıyla sınırlıdır.
