plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Cada build no GitHub aumenta a versão, para o APK novo instalar por cima do antigo (sem perder dados).
val runNumber = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()

android {
    namespace = "pt.hugo.nutritreino"
    compileSdk = 34

    defaultConfig {
        applicationId = "pt.hugo.nutritreino"
        minSdk = 26
        targetSdk = 34
        versionCode = runNumber
        versionName = "1.0.$runNumber"
    }

    signingConfigs {
        create("release") {
            storeFile = rootProject.file("keystore/nutritreino.jks")
            storePassword = System.getenv("KEYSTORE_PASSWORD") ?: "nutritreino"
            keyAlias = "nutritreino"
            keyPassword = System.getenv("KEY_PASSWORD") ?: "nutritreino"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }
}

dependencies {
}
