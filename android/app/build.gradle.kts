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

android {
    namespace = "com.brotherstwin.akshara"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.brotherstwin.akshara"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }

    buildTypes {
        getByName("release") {
            isMinifyEnabled = false
            // Android Studio: Build → Generate Signed App Bundle / APK… signs this with your own key.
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
