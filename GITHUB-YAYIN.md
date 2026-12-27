# Lisango'yu GitHub'a Yayınlama (GitHub Pages)

Bu proje statik olduğu için GitHub Pages ile kolayca yayınlanır.

## 1) GitHub'da repo oluştur
- GitHub'da yeni bir repo aç (ör. `lisango`).
- Repo **Public** olursa Pages daha kolay olur.

## 2) Dosyaları repoya yükle
Bu klasördeki tüm dosyaları repoya koy:
- `index.html`, `styles.css`, `app.js`, `data.js`
- `manifest.json`, `sw.js`
- `icons/` klasörü
- `.github/workflows/pages.yml` (otomatik yayın için)
- `.nojekyll`

### A) Git kuruluysa (bilgisayarında)
Repo klasöründe:
```bash
git init
git add .
git commit -m "Lisango ilk surum"
git branch -M main
git remote add origin https://github.com/KULLANICI_ADIN/lisango.git
git push -u origin main
```

### B) Git yoksa (en kolay)
- GitHub repo sayfasında **Add file > Upload files** ile tüm dosyaları sürükle bırak.
- `.github/workflows/pages.yml` dosyasının da yüklendiğinden emin ol.

## 3) GitHub Pages'i aç
- Repo > **Settings > Pages**
- **Source**: `GitHub Actions` seçili olsun.
- `main` branch'ine push/yükleme sonrası Actions çalışır ve site yayınlanır.

Yayın adresi genelde:
`https://KULLANICI_ADIN.github.io/lisango/`

## 4) APK yapmak (PWABuilder)
Site yayınlandıktan sonra:
1. https://www.pwabuilder.com aç
2. Pages URL'ni yapıştır
3. **Package for Stores > Android** ile APK/AAB üret

## Not
- Bu ortamda Git/GitHub CLI yüklü olmadığı için repo'yu senin adına pushlayamadım.
- Ama proje **Pages için hazır** (workflow + manifest + service worker dahil).
