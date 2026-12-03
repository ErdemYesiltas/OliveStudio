# Beacon Line · Fener Hattı

Fırtına altında kalan bir kıyı şehrinde bakım teknisyeni Mina’yı fenerin kontrol odasına ulaştır. Bu OliveStudio projesi 12 sahne, 21 gömülü medya kaydı ve 9 AssetPack bundle içerir. PNG, WAV, Tiled haritası, Spine verileri ve spritesheet kaynakları `assets/` dizinindedir.

Bu örnek, Game Signals, Input Recordings ve Motion Presets desteği olan OliveStudio geliştirme sürümünü gerektirir. Son yayınlanan editör sürümün bu özellikleri içermiyorsa doğrulanan workspace build’ini kullan.

## İlk oyun

1. OliveStudio’da **Open Scene** ile `Beacon Line.json` dosyasını aç. **Play** başlangıç sahnesi Breakwater Hub’ı yükler. İstediğin istasyonu doğrudan incelemek için Hierarchy içinden seç ve Play menüsünden aktif sahneyi çalıştır.
2. **Breakwater Hub** bölümünde **Briefing** aç, diyalog seçeneğini seçip kutuya tıklayarak kapat. **Collect cell** Mina’yı depoya gönderir. Hücre alınınca **Enter Works** açılır.
3. **Floodgate Works** bölümünde **Move cart** ile taşıyıcıyı it. Basınç temasını bekle ve **Pressurize** ile **Floodgate Start** kompozisyonunu çalıştır. Kapı açıldığında **Enter Tower** kullan.
4. **Lens Tower** bölümünde **A/D** veya oklarla yürü, **Space** ile zıpla ve **W/S** ile merdiveni kullan. Ortadaki servis asansörü isteğe bağlıdır. Üst platformdaki **Align antenna** işlemi Gardens’ı açar.
5. **Signal Gardens** bölümünde **Deploy drone** ile uçuşu başlat, ardından **Switch route** ile engeli taşı ve nav grid’i yeniden hesapla. Dron röleye ulaştıktan sonra **Enter Archive** ile devam et.
6. **Resonance Archive** bölümünde **Ring bell** ve **Align mirror** kullan. **Inspect gauge** ayrı kalibrasyon sahnesini stack’e ekler. **Enter Lantern** ana görevi sürdürür.
7. **Lantern Chamber** bölümünde iki devreyi hizala ve **Ignite beacon** seç. **Beacon Ignition** ışığı, parçacıkları, ses miksini, kamera rayını ve zoom’u çalıştırır. Senaryo başarı durumunu kaydeder.

**1/2** numaralı işlemler için tuşlar, **E** ilerlemek için, **Tab** harita veya kalibrasyon için çalışır. Canvas odağındayken kullan. **Workshop** ve **Relay Yard** limandan ayrı yan rotalardır. **Survey grids** bahçeden, **Optics lab** atölyeden açılır. `Save slot 1` liman kontrol noktasıdır. Kule ve final `Save slot 2` kullanır.

## Panel gezisi

| Panel | Açılacak örnek ve yapılacak işlem |
|---|---|
| **Hierarchy / Scenes** | Breakwater Hub’da **Weather HUD** ile **Breakwater Hub World**’ü karşılaştır. Bir kopyada görünürlük, kilit ve reparent dene. Scene Links, Signal Chart için add/remove, Lens Calibration için push/pop, ana rota için replace gösterir. |
| **Scene** | Lens Tower’da Edit ve Live arasında geç. Grid, ruler, snap, transform araçlarını ve kamera görünümünü dene. Lantern’da Pause/Step/Speed veya Snapshot kullan. Live’da bir ışığın değerini değiştirip Live → Edit penceresinde yalnızca istediğin alanı seç. |
| **Inspector** | Resonance Archive → **Fresnel Study** üzerinde normal map, depth map ve 3D Photo’yu incele. Optics Lab’da **Camera 2D** üzerindeki hareket ve filtre ayarlarını, karşılaştırma kartlarında nesne efektlerini ayrı ayrı önizle. |
| **Assets** | `drone-flight.json` üzerinden iki klibi, `archive-gauge.json` üzerinden Spine animasyonunu, `relay-bell.wav` üzerinden ses önizlemesini aç. `intake-grating.tmj` ve atlası aynı kaynak klasöründedir. |
| **Asset Bundles** | **archive**, **gardens** ve **lantern** satırlarını açıp bağlı dosyalara git. Bir kopyada Assets’ten çoklu seçim yapıp bundle satırına bırak ve **Export Bundles** ile manifest oluştur. |
| **Timeline** | Works’te **Floodgate Start**, Lantern’da **Beacon Ignition** seç. Bunlar manuel önizlemeye uygun kompozisyonlardır. Oyun içi tetikleyiciler ayrı satırlarda scene-ready sinyalini dinler. Works’te **Floodgate Arm** keyframe’lerini ve **Relay Power Pulse** motion preset’ini incele. |
| **Prefabs** | **Relay Fixture** ile **Relay Fixture Night** varyantını karşılaştır. Ana sahnelerdeki röle örnekleri kaynağa bağlıdır. Prefab brush ile bir kopyaya röle grubu çiz. |
| **Input Map** | Yön/aksiyon tuşlarını, gamepad eksenlerini ve mobil stick’i incele. **Power cart to pressure sensor** girdi kaydını açıp oynat veya bir kareye git. |
| **Globals** | Live’da `power_cell`, `pump_primed`, `tower_aligned`, `drone_arrived`, `mirror_aligned` ve `beacon_lit` bayraklarını izle. |
| **Scripts** | Sahne kuralları, **Game Signals** ve **Test Studio** hazır. Basınç sensörü senaryosu girdi kaydını kullanır. Workshop’ta Pulse Controller görsel Logic Graph ile lambayı açar ve gecikmeli kapatır. Bitmap Readout, iki durumlu Meter Status Behavior Graph’ını kullanır. |
| **Physics** | Works’te cart, pressure sensor ve spring-loaded mooring buffer’ı seç. Live Debug görünümünde gövde, sensör ve yay bağlantısını gör. Tower’da ayrıca yerleşik Character/Platform bileşenleri kullanılır. |
| **Lighting** | Lantern Chamber’da point, spot, directional, area ve local ambient türleri vardır. Mina’nın görsel sınırları gölge kaynağıdır. Kamera derinlik ayarı dünya katmanlarına uygulanır. |
| **Multiplayer** | Relay Yard’da çevrimdışı A/B istasyonlarını dene. Ağ için **Enable Multiplayer → Start Local Server → Open Test Client**. İki istemcide avatar hareketi denenebilir. İstasyon durumu yerel sahne mantığıdır. |
| **Game Content** | **Harbormaster Briefing**, iki başarı, **Crew Times**, **Station Inventory** ve örnek EN/TR çevirileri. Oyun metinlerinin geri kalanı İngilizce. |
| **Audio Studio** | Yağmur, röle çanı ve final akorunun SFX/Music bus dağılımını incele. Arşiv çanında konum, cone, Doppler ve occlusion, fener finalinde mix snapshot var. |
| **Shaders** | Workshop → **Texture sample** üzerinde **Signal Sweep** shader’ının `uStrength` değerini değiştir. |
| **AI Studio** | Atölye brief’i: “Use muted copper and amber for the service station. Suggest one reversible tweak to the existing Signal Sweep shader.” Sağlayıcı bağlıysa öneriyi incele. |
| **Diagnostics** | Console’da görev geçişlerini, Profiler’da sahne yükünü izle. **Scripts → Test Studio** içinden başlangıç, sensör ve malzeme senaryolarını çalıştır. |

**Nesne atlası.** Workshop’ta Sprite, BitmapText, TilingSprite, NineSliceSprite, MeshRope, MeshPlane, Particles, Container rig ve Tilemap. Archive’da Spine, AnimatedSprite, AudioSource ve AudioListener. Lantern’da Graphics, Light2D ve Camera2D. Limanda Text ve UIWidget. Survey Grid Lab’da hexagonal, staggered ve oblique haritalar. Orthogonal Works’te, isometric Gardens’ta.

**Cihaz karşılaştırması.** Scene üst araç çubuğundan Desktop, Mobile veya Tablet ile orientation seç. Settings’te common/desktop/mobile/tablet renderer profillerine bak. Breakwater Hub’da **Weather HUD** dar genişlikte satırdan sütuna geçer.

**Üretim kaynağı.** Repo kökünde `node examples/beacon-line/build.mjs` komutu proje ve medya dosyalarını yeniden üretir. Elle değişikliklerini ayrı bir proje kopyasına kaydet.

## Doğrulama

Ana görev rotası OliveStudio Live ve HTML çıktısında fenerin yanmasına kadar oynandı. Test Studio’daki üç senaryo geçti. Workshop’taki Pulse Controller lambayı açıp söndürdü. Relay Yard iki yerel Colyseus istemcisiyle bağlantı, hareket ve aynı oturuma yeniden bağlanma için denendi. AssetPack dokuz bundle üretti. HTML ZIP arşivi doğrulandı ve PWA sunucu kapalıyken liman brifingini açtı. Capacitor proje çıktısı üretildi. Native cihazda derleme ve imzalama ayrı adımlardır.
