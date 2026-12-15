# PAPATYAM Sözlük · Veri kaynakları
- Almanca, Türkçe ve İngilizce [Wiktionary](https://www.wiktionary.org/) katkıcıları. Madde sayfaları düzeyinde atıf ve geçmiş: [Almanca](https://de.wiktionary.org/), [Türkçe](https://tr.wiktionary.org/), [İngilizce](https://en.wiktionary.org/).
- Yapılandırılmış veriler [Kaikki.org](https://kaikki.org/) ve [Wiktextract](https://github.com/tatuylonen/wiktextract) üzerinden, Murat Bilge’nin [Kobo German Dictionaries v2.0](https://github.com/muratbilge/kobo-german-dictionaries/releases/tag/v2.0) Almanca–Türkçe paketinden. Kaynak arşivin SHA-256 değeri: `9f8b82a61048a8b9969a759e3c8e493faf93d56ae70790abd1de15e297b8383f`.
- Değişiklikler: HTML’den gramer/karşılık/ilgili biçim alanları çıkarıldı; Türkçe doğrudan karşılıklar ve İngilizce aracılığıyla eşleştirilen karşılıklar ayrı tutuldu; İngilizce tanımlar arayüz verisine alınmadı; veri filtrelendi ve iki yönde dizinlendi. PAPATYAM’ın özgün notları ayrıca işaretlendi.
- Uyarlanmış sözlük verileri: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Yeniden üretim: `python build-sozluk.py dicthtml-de-tr.zip sozluk-data`; ardından `python enrich-sozluk.py sozluk-data`.
- Bu sözlük PONS ürünü değildir ve PONS içeriği içermez. İngilizce üzerinden kurulan dolaylı eşleşmeler (≈) anlamı birebir karşılamayabilir.
