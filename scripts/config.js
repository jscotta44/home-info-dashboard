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
    provider: "open-meteo",
    location: {
      name: "Ross Barnett Reservoir",
      latitude: 32.4449,
      longitude: -90.0821
    },
    units: "imperial",
    refreshIntervalMinutes: 15
  },
  sailingRez: {
    title: "Sailing on the Rez",
    subtitle: "Beginner Helmsman · Pleasure Sailing"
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
    enabled: ["main", "weather", "sailing", "night"],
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
