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

android {
    namespace = "com.brotherstwin.akshara"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.brotherstwin.akshara"
        minSdk = 24
        targetSdk = 35
        versionCode = runNumber
        versionName = "1.0.$runNumber"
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
    }

    buildTypes {
        getByName("release") {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("sideload")
        }
        getByName("debug") {
            signingConfig = signingConfigs.getByName("sideload")
        }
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
