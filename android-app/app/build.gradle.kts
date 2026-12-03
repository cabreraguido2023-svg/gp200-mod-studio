plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.gp200.modstudio"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.gp200.modstudio"
        minSdk = 26
        targetSdk = 35
        versionCode = 20
        versionName = "1.5.2"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}
