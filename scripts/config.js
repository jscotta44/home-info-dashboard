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
  lottery: {
    enabled: true,
    endpoint: "/.netlify/functions/lottery-jackpots",
    refreshIntervalMinutes: 60,
    taxYear: 2026,
    filingStatus: "single",
    mississippiRate: 0.04,
    games: [
      {
        id: "powerball",
        name: "Powerball",
        sourceUrl: "https://www.mslottery.com/games/powerball/",
        logoSrc: "./assets/lottery/powerball.png",
        logoAlt: "Powerball logo"
      },
      {
        id: "mega-millions",
        name: "Mega Millions",
        sourceUrl: "https://www.mslottery.com/games/mega-millions/",
        logoSrc: "./assets/lottery/mega-millions.png",
        logoAlt: "Mega Millions logo"
      }
    ]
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
    enabled: ["main", "lottery", "weather", "sailing", "night"],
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
