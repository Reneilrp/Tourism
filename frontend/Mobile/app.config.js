require('dotenv').config();

module.exports = {
  expo: {
    name: "SafarGo",
    slug: "safargo",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.safargo.tourism"
    },
    android: {
      package: "com.safargo.tourism",
      adaptiveIcon: {
        backgroundColor: "#E6F4FE",
        foregroundImage: "./assets/android-icon-foreground.png",
        backgroundImage: "./assets/android-icon-background.png",
        monochromeImage: "./assets/android-icon-monochrome.png"
      }
    },
    web: {
      favicon: "./assets/favicon.png"
    },
    plugins: [
      "@rnmapbox/maps"
    ],
    extra: {
      eas: {
        projectId: "4f51e9c2-77b7-4bb7-8116-16d89b401b31"
      }
    },
    owner: "pheinz"
  }
};
