// Akshara Android app — Copyright (c) 2026 brotherstwin. All rights reserved.
plugins {
    id("com.android.application")
}

// The web app (index.html, css, js, data, fonts, icons) is bundled into the APK so it works offline.
val webRoot = rootProject.projectDir.parentFile
val webOut = layout.buildDirectory.dir("generated/webassets")

val copyWebApp by tasks.registering(Sync::class) {
    from(webRoot) {
        include("index.html", "manifest.webmanifest", "css/**", "js/**", "data/**", "fonts/**", "icons/**")
    }
    into(webOut.map { it.dir("www") })
}

val runNumber = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
fun env(name: String): String? = System.getenv(name)?.takeIf { it.isNotBlank() }

// AdMob IDs come from GitHub secrets. Without them, Google's official TEST ids are used (no earnings).
val admobAppId = env("ADMOB_APP_ID") ?: "ca-app-pub-3940256099942544~3347511713"
val admobBanner = env("ADMOB_BANNER_ID") ?: "ca-app-pub-3940256099942544/9214589741"
val admobInterstitial = env("ADMOB_INTERSTITIAL_ID") ?: "ca-app-pub-3940256099942544/1033173712"

// Play Store upload key (private, from GitHub secrets). Without it, builds use the sideload key.
val uploadKeystore = env("AKSHARA_UPLOAD_KEYSTORE")?.let { file(it) }?.takeIf { it.exists() }

android {
    namespace = "com.brotherstwin.akshara"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.brotherstwin.akshara"
        minSdk = 24
        targetSdk = 36
        versionCode = runNumber
        versionName = "1.0.$runNumber"
        manifestPlaceholders["admobAppId"] = admobAppId
        buildConfigField("String", "ADMOB_BANNER_ID", "\"$admobBanner\"")
        buildConfigField("String", "ADMOB_INTERSTITIAL_ID", "\"$admobInterstitial\"")
        buildConfigField("boolean", "ADS_ENABLED", "true")
    }

    signingConfigs {
        // Sideload key kept in the repo so every build installs over the previous one.
        // For the Play Store, use a private key stored in GitHub secrets instead.
        create("sideload") {
            storeFile = file("../keystore/akshara-sideload.keystore")
            storePassword = "akshara-sideload"
            keyAlias = "akshara"
            keyPassword = "akshara-sideload"
            enableV1Signing = true   // older / phone-brand installers
            enableV2Signing = true
        }
        if (uploadKeystore != null) {
            create("upload") {
                storeFile = uploadKeystore
                storePassword = env("AKSHARA_UPLOAD_PASSWORD")
                keyAlias = "akshara-upload"
                keyPassword = env("AKSHARA_UPLOAD_PASSWORD")
            }
        }
    }

    buildTypes {
        getByName("release") {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName(if (uploadKeystore != null) "upload" else "sideload")
        }
        getByName("debug") {
            signingConfig = signingConfigs.getByName("sideload")
        }
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    sourceSets {
        getByName("main") {
            assets.srcDir(webOut)
        }
    }

    lint {
        abortOnError = false
        checkReleaseBuilds = false
    }

    packaging {
        resources.excludes += setOf("META-INF/*.kotlin_module")
    }
}

tasks.named("preBuild") { dependsOn(copyWebApp) }

dependencies {
    implementation("com.google.android.gms:play-services-ads:25.5.0")
    implementation("com.google.android.ump:user-messaging-platform:3.2.0")
    implementation("com.android.billingclient:billing:8.3.0")
}
