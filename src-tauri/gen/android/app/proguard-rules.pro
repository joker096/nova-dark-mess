# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

# PushBridge is called from Rust by its fully-qualified JNI name
# (`com/messanger/e2e/PushBridge`), so R8 must not rename or strip it.
# Without this rule the release build throws ClassNotFoundException on a
# native thread and the whole process dies with no JS error.
-keep class com.messanger.e2e.PushBridge { *; }