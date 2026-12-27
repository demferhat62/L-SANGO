# Lisango - Dil Öğrenme Uygulaması

Lisango; çocuklar ve yetişkinler için hazırlanmış, **Duolingo benzeri** ama kendi tasarımına sahip bir dil öğrenme web uygulamasıdır.

## Öne çıkan özellikler
- **Sesli öğrenme**: Kelime/cümleleri tarayıcının TTS (Text-to-Speech) özelliğiyle dinleme
- **Önce öğren, sonra alıştır**: Her derste önce kelime kartı, sonra quiz
- **Alıştırma modları**: Dinleme, çeviri, hızlı tekrar, karışık günlük alıştırma
- **Puanlama (XP) ve seviye**: Doğru cevaplarla XP kazanma
- **Lig / sıralama**: Bronz → Gümüş → Altın → Elmas lig sistemi
- **Günlük hedef**: Günlük XP hedefi takibi
- **Seri (streak)**: Günlük çalışma serisi
- **Hatırlatma bildirimi**: Belirlenen saatte tarayıcı bildirimi (izin verilirse)
- **Zaman takibi**: Derste geçirilen süre kaydı
- **Video/animasyon ders görünümü**: Kısa sahnelerle kelime sunumu
- **Çeviri & mini sözlük**: Türkçe ↔ hedef dil çeviri ve kelime listesi
- **Çocuk / Yetişkin modu**: Farklı içerik akışı
- **Desteklenen diller**: İngilizce, Almanca, Fransızca, Rusça, Arapça
- **Yardımcı asistan**: "Lisango Asistan" sohbet paneli
- **PWA desteği**: Ana ekrana eklenebilir, offline temel önbellek

## Dosyalar
- `index.html` - Uygulama arayüzü
- `styles.css` - Tasarım
- `data.js` - Ders/kelime içerikleri ve çeviri sözlüğü
- `app.js` - Uygulama mantığı
- `manifest.json` - PWA manifest
- `sw.js` - Service worker (offline cache)
- `icons/` - Uygulama ikonları

## Çalıştırma (yerel)
Bu proje statik bir web uygulamasıdır. En kolay yol:

### Seçenek 1: Doğrudan açma
`index.html` dosyasına çift tıklayın. (Bazı tarayıcılarda service worker/PWA özellikleri için yerel sunucu önerilir.)

### Seçenek 2: Basit yerel sunucu (önerilir)
Python yüklüyse proje klasöründe:

```bash
python -m http.server 5500
```

Sonra tarayıcıda açın:
`http://localhost:5500`

> Not: PWA ve bildirimler için `localhost` veya HTTPS üzerinde çalıştırmak daha sağlıklıdır.

## APK nasıl alınır?
Bu ortamda Android SDK/Java olmadığı için **doğrudan APK derlenmedi**. Ancak uygulama PWA hazır; APK'ya dönüştürebilirsin:

1. Projeyi bir HTTPS adrese yayınla (GitHub Pages / Netlify / Vercel).
2. https://www.pwabuilder.com adresine git.
3. Yayınladığın URL'yi gir.
4. **Package for Stores → Android** seçeneğiyle APK/AAB paketini üret.
5. İndirip Android cihaza kur.

## Önemli notlar
- Bildirimler, tarayıcı izni verildiyse ve uygulama/sayfa açıkken tetiklenir (PWA kurulu olsa bile platform kısıtları olabilir).
- Sesli okuma için cihaz/tarayıcı TTS desteği gerekir.
- İlerleme `localStorage` ile bu cihazda saklanır.

## İsim
Uygulama adı: **Lisango**  
Yardımcı asistan: **Lisango Asistan**
