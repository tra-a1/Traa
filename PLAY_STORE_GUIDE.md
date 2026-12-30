# ការណែនាំដាក់ DOPIE (App Android សុទ្ធ) ចូល Google Play Store

គម្រោងនេះត្រូវបានបង្កើតឡើងជា **Native Android App សុទ្ធ (Kotlin + Jetpack Compose + Material 3)** នៅក្នុងថត `android-native/` (មិនមែនជា WebView wrapper ទទេនោះទេ)។

## អ្វីដែលបានរៀបចំរួចរាល់តាមស្ដង់ដារ Play Store
- **Package ID**: `cd.cc.traa.app`
- **Target SDK / Compile SDK**: `35` (Android 15) · `minSdk = 24` (Android 7.0+)
- **R8 / ProGuard**: បើករួចរាល់សម្រាប់កាត់បន្ថយទំហំ `.aab`
- **Adaptive Icon + Monochrome Icon** (Android 13+) + `playstore-icon-512.png` (512×512 PNG)
- **SplashScreen API** + **Edge-to-Edge**
- **HTTPS-only** (`usesCleartextTraffic="false"`)
- **Privacy Policy Page**: `https://traa.cc.cd/privacy` (`src/app/privacy/page.tsx`)
- **In-App Updates ២ ជម្រើស**:
  1. **Google Play In-App Updates API** (`Flexible` & `Immediate`) ពេលអ្នកប្រើដំឡើងពី Play Store
  2. **Version Check Endpoint** (`/api/app-version`) សម្រាប់បង្ហាញផ្ទាំង Update ក្នុង App ផ្ទាល់

## ជំហានទី 1: បង្កើត Upload Keystore (ធ្វើតែម្ដង)
```bash
keytool -genkey -v -keystore release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias dopie
```

បំប្លែង `release.jks` ទៅជា Base64 ដើម្បីដាក់ក្នុង GitHub Secrets:
```bash
base64 -w 0 release.jks > keystore.b64
```

## ជំហានទី 2: បន្ថែម Secrets ក្នុង GitHub Repository
ចូល `Settings -> Secrets and variables -> Actions -> New repository secret`:
- `ANDROID_KEYSTORE_BASE64`: មាតិកាពី `keystore.b64`
- `ANDROID_KEYSTORE_PASSWORD`: ពាក្យសម្ងាត់ keystore
- `ANDROID_KEY_ALIAS`: `dopie`
- `ANDROID_KEY_PASSWORD`: ពាក្យសម្ងាត់ key

## ជំហានទី 3: Build ឯកសារ `.aab` ស្វ័យប្រវត្តិ
Push ទៅ branch `main` ឬចូល `Actions -> Build DOPIE Native Android (Play Store AAB + APK) -> Run workflow`។
- ទាញយក **`DOPIE-PlayStore-AAB`** (`.aab`) សម្រាប់ upload ចូល **Google Play Console**
- ទាញយក **`DOPIE-Android-APK`** (`.apk`) សម្រាប់ដំឡើងសាកល្បងលើទូរស័ព្ទ

## ជំហានទី 4: Upload ចូល Google Play Console
1. បង្កើត App ថ្មី → ដាក់ឈ្មោះ **DOPIE**
2. Upload **`playstore-icon-512.png`** ជា App Icon
3. ដាក់ Privacy Policy URL: `https://traa.cc.cd/privacy`
4. Upload `.aab` ទៅ **Internal Testing** ឬ **Production**
5. បើចេញកំណែថ្មី កែ env variables លើ server:
   - `ANDROID_VERSION_CODE=3`
   - `ANDROID_VERSION_NAME=2.1.0`
   - `ANDROID_FORCE_UPDATE=false` (ឬ `true` បើចង់បង្ខំ update)
