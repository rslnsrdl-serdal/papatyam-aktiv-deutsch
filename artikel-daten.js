/* Original PAPATYAM teaching deck. Level bands are editorial, not official CEFR lists. */
window.ARTIKEL_DECK = (() => {
const raw = `
@Günlük yaşam|A1–A2
der|Tag|Tage|gün|Der Tag beginnt früh.|Gün erken başlıyor.
die|Woche|Wochen|hafta|Die Woche war anstrengend.|Hafta yorucuydu.
das|Jahr|Jahre|yıl|Das Jahr geht zu Ende.|Yıl sona eriyor.
der|Morgen|Morgen|sabah|Am Morgen trinke ich Kaffee.|Sabah kahve içiyorum.
die|Nacht|Nächte|gece|Die Nacht war ruhig.|Gece sakindi.
das|Buch|Bücher|kitap|Das Buch liegt auf dem Tisch.|Kitap masanın üzerinde.
der|Tisch|Tische|masa|Der Tisch steht am Fenster.|Masa pencerenin yanında.
die|Tür|Türen|kapı|Die Tür ist geschlossen.|Kapı kapalı.
das|Fenster|Fenster|pencere|Das Fenster bleibt offen.|Pencere açık kalıyor.
der|Schlüssel|Schlüssel|anahtar|Der Schlüssel steckt im Schloss.|Anahtar kilitte takılı.
die|Tasche|Taschen|çanta|Die Tasche ist schwer.|Çanta ağır.
das|Handy|Handys|cep telefonu|Das Handy muss geladen werden.|Telefonun şarj edilmesi gerekiyor.
der|Stuhl|Stühle|sandalye|Der Stuhl ist bequem.|Sandalye rahat.
die|Lampe|Lampen|lamba|Die Lampe leuchtet hell.|Lamba parlak yanıyor.
das|Bett|Betten|yatak|Das Bett steht an der Wand.|Yatak duvarın yanında.
der|Kühlschrank|Kühlschränke|buzdolabı|Der Kühlschrank ist fast leer.|Buzdolabı neredeyse boş.
die|Küche|Küchen|mutfak|Die Küche ist sauber.|Mutfak temiz.
das|Zimmer|Zimmer|oda|Das Zimmer ist sehr hell.|Oda çok aydınlık.
der|Garten|Gärten|bahçe|Der Garten braucht Wasser.|Bahçenin suya ihtiyacı var.
die|Straße|Straßen|cadde, yol|Die Straße ist gesperrt.|Yol trafiğe kapalı.
das|Auto|Autos|araba|Das Auto steht vor dem Haus.|Araba evin önünde.
der|Bahnhof|Bahnhöfe|tren istasyonu|Der Bahnhof ist nicht weit.|Tren istasyonu uzak değil.
die|Haltestelle|Haltestellen|durak|Die Haltestelle wurde verlegt.|Durak taşındı.
das|Fahrrad|Fahrräder|bisiklet|Das Fahrrad hat einen Platten.|Bisikletin lastiği patlak.
der|Zug|Züge|tren|Der Zug kommt später.|Tren daha geç geliyor.
die|Reise|Reisen|seyahat|Die Reise dauert zwei Stunden.|Seyahat iki saat sürüyor.
das|Ticket|Tickets|bilet|Das Ticket ist noch gültig.|Bilet hâlâ geçerli.
die|Familie|Familien|aile|Die Familie isst zusammen.|Aile birlikte yemek yiyor.
das|Kind|Kinder|çocuk|Das Kind spielt draußen.|Çocuk dışarıda oynuyor.
der|Nachbar|Nachbarn|erkek komşu|Der Nachbar hilft uns.|Komşu bize yardım ediyor.
@İş ve iletişim|B1–B2
der|Termin|Termine|randevu, tarih|Der Termin wurde verschoben.|Randevu ertelendi.
die|Besprechung|Besprechungen|toplantı|Die Besprechung dauert länger.|Toplantı daha uzun sürüyor.
das|Gespräch|Gespräche|konuşma, görüşme|Das Gespräch war sehr hilfreich.|Görüşme çok yararlıydı.
der|Vorschlag|Vorschläge|öneri|Der Vorschlag überzeugt mich.|Öneri beni ikna ediyor.
die|Entscheidung|Entscheidungen|karar|Die Entscheidung steht noch aus.|Karar henüz verilmedi.
das|Ergebnis|Ergebnisse|sonuç|Das Ergebnis liegt bereits vor.|Sonuç zaten mevcut.
der|Auftrag|Aufträge|iş emri, sipariş|Der Auftrag wurde bestätigt.|Sipariş onaylandı.
die|Aufgabe|Aufgaben|görev|Die Aufgabe ist anspruchsvoll.|Görev oldukça zorlayıcı.
das|Ziel|Ziele|hedef|Das Ziel ist erreichbar.|Hedef ulaşılabilir.
der|Bericht|Berichte|rapor|Der Bericht enthält alle Angaben.|Rapor tüm bilgileri içeriyor.
die|Nachricht|Nachrichten|mesaj, haber|Die Nachricht ist angekommen.|Mesaj ulaştı.
das|Angebot|Angebote|teklif|Das Angebot ist verbindlich.|Teklif bağlayıcıdır.
der|Vertrag|Verträge|sözleşme|Der Vertrag muss geprüft werden.|Sözleşme incelenmeli.
die|Rechnung|Rechnungen|fatura|Die Rechnung wurde bezahlt.|Fatura ödendi.
das|Dokument|Dokumente|belge|Das Dokument fehlt noch.|Belge henüz eksik.
der|Hinweis|Hinweise|uyarı, ipucu|Der Hinweis ist wichtig.|Bilgilendirme önemli.
die|Rückmeldung|Rückmeldungen|geri bildirim|Die Rückmeldung steht noch aus.|Geri bildirim henüz gelmedi.
das|Protokoll|Protokolle|tutanak|Das Protokoll wird verteilt.|Tutanak dağıtılacak.
der|Kollege|Kollegen|erkek iş arkadaşı|Der Kollege übernimmt die Aufgabe.|İş arkadaşı görevi üstleniyor.
die|Abteilung|Abteilungen|departman|Die Abteilung sucht Personal.|Departman personel arıyor.
das|Team|Teams|ekip|Das Team arbeitet zuverlässig.|Ekip güvenilir biçimde çalışıyor.
der|Fortschritt|Fortschritte|ilerleme|Der Fortschritt ist erkennbar.|İlerleme fark ediliyor.
die|Frist|Fristen|süre, son tarih|Die Frist endet morgen.|Süre yarın sona eriyor.
das|Missverständnis|Missverständnisse|yanlış anlaşılma|Das Missverständnis wurde geklärt.|Yanlış anlaşılma giderildi.
der|Ansprechpartner|Ansprechpartner|irtibat kişisi|Der Ansprechpartner ist erreichbar.|İrtibat kişisine ulaşılabiliyor.
die|Verantwortung|Verantwortungen|sorumluluk|Die Verantwortung liegt bei uns.|Sorumluluk bizde.
das|Verfahren|Verfahren|yöntem, süreç|Das Verfahren ist standardisiert.|Yöntem standartlaştırılmıştır.
der|Einwand|Einwände|itiraz|Der Einwand ist berechtigt.|İtiraz haklı.
die|Zusage|Zusagen|olumlu yanıt, taahhüt|Die Zusage kam gestern.|Olumlu yanıt dün geldi.
das|Vorhaben|Vorhaben|girişim, planlanan iş|Das Vorhaben erfordert Zeit.|Planlanan iş zaman gerektiriyor.
@İnşaat ve jeoteknik|B2–C1
der|Baugrund|Baugründe|inşaat zemini|Der Baugrund wurde untersucht.|İnşaat zemini incelendi.
die|Baustelle|Baustellen|şantiye|Die Baustelle ist abgesichert.|Şantiye güvenlik altına alınmıştır.
das|Fundament|Fundamente|temel|Das Fundament wird betoniert.|Temelin betonu dökülüyor.
der|Aushub|Aushübe|kazı, hafriyat|Der Aushub erfolgt abschnittsweise.|Kazı etaplar hâlinde yapılıyor.
die|Baugrube|Baugruben|temel kazısı|Die Baugrube wird gesichert.|Temel kazısı güvenli hâle getiriliyor.
das|Planum|Plana|tesviye edilmiş zemin yüzeyi|Das Planum muss eben sein.|Tesviye yüzeyi düz olmalı.
der|Verbau|Verbaue|iksa, kazı destek sistemi|Der Verbau muss kontrolliert werden.|İksa kontrol edilmeli.
die|Böschung|Böschungen|şev|Die Böschung wird überwacht.|Şev izleniyor.
das|Bohrloch|Bohrlöcher|sondaj deliği|Das Bohrloch wird verfüllt.|Sondaj deliği dolduruluyor.
der|Bohrkern|Bohrkerne|karot|Der Bohrkern wird dokumentiert.|Karot belgeleniyor.
die|Bodenprobe|Bodenproben|zemin numunesi|Die Bodenprobe wird untersucht.|Zemin numunesi inceleniyor.
das|Gutachten|Gutachten|uzman raporu|Das Gutachten liegt vor.|Uzman raporu mevcut.
der|Schichtaufbau|Schichtaufbauten|tabaka düzeni|Der Schichtaufbau ist im Plan dargestellt.|Tabaka düzeni planda gösterilmiştir.
die|Setzung|Setzungen|oturma|Die Setzung wird gemessen.|Oturma ölçülüyor.
das|Messgerät|Messgeräte|ölçüm cihazı|Das Messgerät wurde kalibriert.|Ölçüm cihazı kalibre edildi.
der|Pfahl|Pfähle|kazık|Der Pfahl ist eingebaut.|Kazık yerleştirildi.
die|Bewehrung|Bewehrungen|donatı|Die Bewehrung wird vor der Betonage geprüft.|Donatı beton dökümünden önce kontrol ediliyor.
das|Bauteil|Bauteile|yapı elemanı|Das Bauteil wurde montiert.|Yapı elemanı monte edildi.
der|Bauleiter|Bauleiter|şantiye yöneticisi|Der Bauleiter koordiniert die Arbeiten.|Şantiye yöneticisi işleri koordine ediyor.
die|Abnahme|Abnahmen|işin resmî kabulü|Die Abnahme findet am Freitag statt.|İşin resmî kabulü cuma günü yapılacak.
das|Aufmaß|Aufmaße|metraj ölçümü|Das Aufmaß wird gemeinsam erstellt.|Metraj birlikte hazırlanıyor.
der|Mangel|Mängel|kusur, eksiklik|Der Mangel muss behoben werden.|Kusur giderilmeli.
die|Dehnungsfuge|Dehnungsfugen|genleşme derzi|Die Dehnungsfuge wurde kontrolliert.|Genleşme derzi kontrol edildi.
das|Gefälle|Gefälle|eğim|Das Gefälle wurde überprüft.|Eğim kontrol edildi.
der|Lieferschein|Lieferscheine|irsaliye|Der Lieferschein wird abgezeichnet.|İrsaliye imzalanıyor.
die|Betonage|Betonagen|beton dökümü|Die Betonage beginnt nach der Freigabe.|Beton dökümü onaydan sonra başlıyor.
das|Gerüst|Gerüste|iskele|Das Gerüst ist noch nicht freigegeben.|İskele henüz kullanıma onaylanmadı.
der|Nachtrag|Nachträge|ek iş talebi, ek sözleşme|Der Nachtrag wird geprüft.|Ek iş talebi inceleniyor.
die|Ausschreibung|Ausschreibungen|ihale, teklif çağrısı|Die Ausschreibung wurde veröffentlicht.|İhale yayımlandı.
das|Leistungsverzeichnis|Leistungsverzeichnisse|iş kalemleri listesi|Das Leistungsverzeichnis enthält die Mengen.|İş kalemleri listesi miktarları içeriyor.
@Almanya'da yaşam|B1–B2
der|Antrag|Anträge|başvuru|Der Antrag wurde gestellt.|Başvuru yapıldı.
die|Behörde|Behörden|resmî kurum|Die Behörde braucht weitere Unterlagen.|Kurum ek belgelere ihtiyaç duyuyor.
das|Formular|Formulare|form|Das Formular ist vollständig ausgefüllt.|Form eksiksiz dolduruldu.
der|Bescheid|Bescheide|resmî karar yazısı|Der Bescheid kam per Post.|Karar yazısı postayla geldi.
die|Aufenthaltserlaubnis|Aufenthaltserlaubnisse|oturum izni|Die Aufenthaltserlaubnis ist gültig.|Oturum izni geçerli.
das|Visum|Visa|vize|Das Visum läuft bald ab.|Vizenin süresi yakında doluyor.
der|Ausweis|Ausweise|kimlik|Der Ausweis muss vorgelegt werden.|Kimlik ibraz edilmeli.
die|Bescheinigung|Bescheinigungen|belge, tasdik|Die Bescheinigung wird ausgestellt.|Belge düzenleniyor.
das|Zeugnis|Zeugnisse|karne, belge|Das Zeugnis wurde anerkannt.|Belge tanındı.
der|Nachweis|Nachweise|kanıt, belge|Der Nachweis fehlt noch.|Kanıt niteliğindeki belge henüz eksik.
die|Voraussetzung|Voraussetzungen|ön koşul|Die Voraussetzung ist erfüllt.|Ön koşul sağlandı.
das|Konto|Konten|hesap|Das Konto wurde eröffnet.|Hesap açıldı.
der|Betrag|Beträge|tutar|Der Betrag wurde überwiesen.|Tutar havale edildi.
die|Gebühr|Gebühren|harç, ücret|Die Gebühr ist fällig.|Ücretin ödeme zamanı geldi.
das|Gehalt|Gehälter|maaş|Das Gehalt wird monatlich gezahlt.|Maaş aylık ödeniyor.
der|Beitrag|Beiträge|katkı payı, prim|Der Beitrag wurde angepasst.|Prim yeniden düzenlendi.
die|Versicherung|Versicherungen|sigorta|Die Versicherung übernimmt die Kosten.|Sigorta masrafları karşılıyor.
das|Darlehen|Darlehen|kredi, borç|Das Darlehen muss zurückgezahlt werden.|Kredi geri ödenmeli.
der|Vermieter|Vermieter|erkek ev sahibi|Der Vermieter wurde informiert.|Ev sahibine bilgi verildi.
die|Wohnung|Wohnungen|daire|Die Wohnung ist frei.|Daire boş.
das|Gebäude|Gebäude|bina|Das Gebäude wird saniert.|Bina yenileniyor.
der|Schaden|Schäden|hasar, zarar|Der Schaden wurde gemeldet.|Hasar bildirildi.
die|Kündigung|Kündigungen|fesih bildirimi|Die Kündigung muss schriftlich erfolgen.|Fesih bildirimi yazılı yapılmalı.
das|Schreiben|Schreiben|yazı, yazılı bildirim|Das Schreiben ist angekommen.|Yazı ulaştı.
der|Widerspruch|Widersprüche|itiraz|Der Widerspruch wurde eingelegt.|İtirazda bulunuldu.
die|Genehmigung|Genehmigungen|izin, onay|Die Genehmigung liegt vor.|İzin mevcut.
das|Recht|Rechte|hak|Das Recht gilt für alle.|Hak herkes için geçerli.
der|Anschluss|Anschlüsse|bağlantı|Der Anschluss wird freigeschaltet.|Bağlantı etkinleştiriliyor.
die|Lieferung|Lieferungen|teslimat|Die Lieferung verzögert sich.|Teslimat gecikiyor.
das|Paket|Pakete|paket|Das Paket wurde zugestellt.|Paket teslim edildi.
@Sağlık ve eğitim|B1–B2
der|Arzt|Ärzte|erkek doktor|Der Arzt erklärt den Befund.|Doktor bulguyu açıklıyor.
die|Ärztin|Ärztinnen|kadın doktor|Die Ärztin stellt Fragen.|Doktor sorular soruyor.
das|Gelenk|Gelenke|eklem|Das Gelenk ist beweglich.|Eklem hareketli.
der|Muskel|Muskeln|kas|Der Muskel ist angespannt.|Kas gergin.
die|Sehne|Sehnen|tendon|Die Sehne verbindet Muskel und Knochen.|Tendon kası kemiğe bağlar.
das|Band|Bänder|bağ, şerit|Das Band stabilisiert das Gelenk.|Bağ eklemi stabilize eder.
der|Knochen|Knochen|kemik|Der Knochen muss heilen.|Kemik iyileşmeli.
die|Wirbelsäule|Wirbelsäulen|omurga|Die Wirbelsäule trägt den Oberkörper.|Omurga üst gövdeyi taşır.
das|Knie|Knie|diz|Das Knie ist geschwollen.|Diz şiş.
der|Nerv|Nerven|sinir|Der Nerv leitet Signale weiter.|Sinir sinyalleri iletir.
die|Bewegung|Bewegungen|hareket|Die Bewegung ist kontrolliert.|Hareket kontrollü.
das|Symptom|Symptome|belirti|Das Symptom wird dokumentiert.|Belirti kaydediliyor.
der|Befund|Befunde|bulgu|Der Befund wird besprochen.|Bulgu görüşülüyor.
die|Untersuchung|Untersuchungen|muayene, inceleme|Die Untersuchung ist abgeschlossen.|Muayene tamamlandı.
das|Rezept|Rezepte|reçete, tarif|Das Rezept liegt in der Praxis bereit.|Reçete muayenehanede hazır.
der|Patient|Patienten|erkek hasta|Der Patient beschreibt seine Beschwerden.|Hasta şikâyetlerini anlatıyor.
die|Behandlung|Behandlungen|tedavi|Die Behandlung wird besprochen.|Tedavi görüşülüyor.
das|Training|Trainings|antrenman, çalışma|Das Training wird angepasst.|Antrenman uyarlanıyor.
der|Unterricht|—|ders, öğretim|Der Unterricht beginnt um acht.|Ders saat sekizde başlıyor.
die|Schule|Schulen|okul|Die Schule organisiert ein Fest.|Okul bir şenlik düzenliyor.
das|Heft|Hefte|defter|Das Heft liegt in der Tasche.|Defter çantada.
der|Stift|Stifte|kalem|Der Stift schreibt gut.|Kalem iyi yazıyor.
die|Prüfung|Prüfungen|sınav|Die Prüfung wird vorbereitet.|Sınava hazırlık yapılıyor.
das|Fach|Fächer|ders, alan|Das Fach interessiert mich.|Ders ilgimi çekiyor.
der|Fehler|Fehler|hata|Der Fehler wurde korrigiert.|Hata düzeltildi.
die|Lösung|Lösungen|çözüm|Die Lösung ist nachvollziehbar.|Çözüm anlaşılabilir.
das|Beispiel|Beispiele|örnek|Das Beispiel verdeutlicht die Regel.|Örnek kuralı açıklığa kavuşturuyor.
der|Begriff|Begriffe|kavram, terim|Der Begriff wird erklärt.|Kavram açıklanıyor.
die|Bedeutung|Bedeutungen|anlam|Die Bedeutung hängt vom Kontext ab.|Anlam bağlama bağlıdır.
das|Wissen|—|bilgi|Das Wissen wird angewendet.|Bilgi uygulanıyor.
@İleri seviye ve soyut kavramlar|B2–C1
der|Zusammenhang|Zusammenhänge|bağlantı, ilişki|Der Zusammenhang ist nicht eindeutig.|Bağlantı kesin değil.
die|Erkenntnis|Erkenntnisse|bilimsel çıkarım, içgörü|Die Erkenntnis verändert unsere Sichtweise.|Çıkarım bakış açımızı değiştiriyor.
das|Ausmaß|Ausmaße|boyut, kapsam|Das Ausmaß wurde unterschätzt.|Boyut hafife alındı.
der|Ansatz|Ansätze|yaklaşım|Der Ansatz ist vielversprechend.|Yaklaşım umut verici.
die|Auswirkung|Auswirkungen|etki, sonuç|Die Auswirkung wurde untersucht.|Etki incelendi.
das|Kriterium|Kriterien|ölçüt|Das Kriterium ist entscheidend.|Ölçüt belirleyici.
der|Umstand|Umstände|koşul, durum|Der Umstand erschwert die Planung.|Bu durum planlamayı zorlaştırıyor.
die|Maßnahme|Maßnahmen|önlem, tedbir|Die Maßnahme zeigt Wirkung.|Önlem etkisini gösteriyor.
das|Risiko|Risiken|risk|Das Risiko lässt sich reduzieren.|Risk azaltılabilir.
der|Aufwand|Aufwände|çaba, emek|Der Aufwand ist erheblich.|Gereken çaba önemli boyutta.
die|Herausforderung|Herausforderungen|zorluk|Die Herausforderung ist lösbar.|Zorluğun üstesinden gelinebilir.
das|Verhältnis|Verhältnisse|oran, ilişki|Das Verhältnis blieb unverändert.|Oran değişmedi.
der|Unterschied|Unterschiede|fark|Der Unterschied ist deutlich.|Fark belirgin.
die|Übereinstimmung|Übereinstimmungen|uyum, örtüşme|Die Übereinstimmung ist bemerkenswert.|Örtüşme dikkat çekici.
das|Merkmal|Merkmale|özellik|Das Merkmal ist typisch.|Özellik tipiktir.
der|Wert|Werte|değer|Der Wert wurde neu berechnet.|Değer yeniden hesaplandı.
die|Abweichung|Abweichungen|sapma|Die Abweichung liegt im Toleranzbereich.|Sapma tolerans aralığında.
das|Defizit|Defizite|eksiklik, açık|Das Defizit wurde festgestellt.|Eksiklik belirlendi.
der|Einfluss|Einflüsse|etki|Der Einfluss ist messbar.|Etki ölçülebilir.
die|Ursache|Ursachen|neden|Die Ursache bleibt unklar.|Neden belirsizliğini koruyor.
das|Phänomen|Phänomene|olgu|Das Phänomen ist gut dokumentiert.|Olgu iyi belgelenmiştir.
der|Wandel|—|değişim, dönüşüm|Der Wandel vollzieht sich langsam.|Dönüşüm yavaş gerçekleşiyor.
die|Entwicklung|Entwicklungen|gelişim, gelişme|Die Entwicklung geht weiter.|Gelişim devam ediyor.
das|Potenzial|Potenziale|potansiyel|Das Potenzial ist noch nicht ausgeschöpft.|Potansiyel henüz tam kullanılmadı.
der|Rahmen|Rahmen|çerçeve|Der Rahmen wurde festgelegt.|Çerçeve belirlendi.
die|Einschätzung|Einschätzungen|değerlendirme|Die Einschätzung basiert auf Daten.|Değerlendirme verilere dayanıyor.
das|Argument|Argumente|argüman, gerekçe|Das Argument ist überzeugend.|Argüman ikna edici.
der|Schwerpunkt|Schwerpunkte|odak noktası|Der Schwerpunkt liegt auf der Praxis.|Odak uygulamada.
die|Grundlage|Grundlagen|temel, dayanak|Die Grundlage ist wissenschaftlich fundiert.|Dayanak bilimsel temele sahip.
das|Verständnis|—|anlayış|Das Verständnis wächst mit der Erfahrung.|Anlayış deneyimle gelişiyor.
`;
let category='',level='';
return raw.trim().split('\n').flatMap(line=>{
 if(line.startsWith('@')){[category,level]=line.slice(1).split('|');return []}
 const [a,w,p,tr,de,t]=line.split('|');
 return [{id:'core:'+a+':'+w,a,w,p:p==='—'?'':p,noPlural:p==='—',tr,de,t,category,level,source:'core'}];
});
})();
