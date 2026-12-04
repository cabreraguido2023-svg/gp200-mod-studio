import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val signingPropsFile = file(
    System.getenv("LIVESTAGE_SIGNING_PROPS")
        ?: "${System.getProperty("user.home")}/.config/livestage-labs/signing/signing.properties"
)
val signingProps = Properties().apply {
    if (signingPropsFile.isFile) signingPropsFile.inputStream().use { load(it) }
}
val hasReleaseSigning = signingProps.getProperty("storeFile")?.let { file(it).isFile } == true

android {
    namespace = "com.gp200.modstudio"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.gp200.modstudio"
        minSdk = 26
        targetSdk = 35
        versionCode = 34
        versionName = "1.7.2"
    }

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = file(signingProps.getProperty("storeFile"))
                storePassword = signingProps.getProperty("storePassword")
                keyAlias = signingProps.getProperty("keyAlias")
                keyPassword = signingProps.getProperty("keyPassword")
                enableV1Signing = true
                enableV2Signing = true
                enableV3Signing = true
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            isDebuggable = false
            signingConfig = if (hasReleaseSigning) signingConfigs.getByName("release") else signingConfigs.getByName("debug")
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
