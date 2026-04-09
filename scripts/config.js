export const config = {
  clock: {
    mode: "12h",
    showSeconds: false,
    blinkColon: false
  },
  date: {
    formatStyle: "long"
  },
  weather: {
    enabled: true,
    provider: "mock",
    location: {
      name: "Sample Location",
      latitude: 41.8781,
      longitude: -87.6298
    },
    units: "imperial",
    refreshIntervalMinutes: 15
  },
  placeholderPanel: {
    title: "Info Panel",
    bodyLines: [
      "Reserved for future module",
      "Generic public information only",
      "Additional screen content later"
    ]
  },
  screens: {
    defaultScreenId: "main",
    enabled: ["main", "night"],
    manualNavVisible: true
  },
  rotation: {
    enabled: false,
    intervalSeconds: 180
  },
  scheduledScreenRules: [
    {
      id: "night-window",
      enabled: false,
      start: "22:00",
      end: "06:00",
      screenId: "night"
    }
  ]
};
