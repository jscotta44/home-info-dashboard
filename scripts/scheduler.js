import { isInTimeWindow, parseTimeStringToMinutes } from "./utils/time.js";

export function createScheduler(options) {
  const screenManager = options.screenManager;
  const config = options.config;

  let rotateTimer = null;
  let ruleTimer = null;

  function getScheduledScreenId(now) {
    const rules = config.scheduledScreenRules;

    if (!Array.isArray(rules) || rules.length === 0) {
      return null;
    }

    for (let i = 0; i < rules.length; i += 1) {
      const rule = rules[i];
      if (!rule || !rule.enabled) {
        continue;
      }

      const start = parseTimeStringToMinutes(rule.start);
      const end = parseTimeStringToMinutes(rule.end);

      if (isInTimeWindow(now, start, end)) {
        return rule.screenId;
      }
    }

    return null;
  }

  function evaluateRules() {
    const target = getScheduledScreenId(new Date());
    if (target && target !== screenManager.getActiveScreenId()) {
      screenManager.switchScreen(target, { reason: "scheduled-rule" });
    }
  }

  function rotateScreens() {
    const forcedByRule = getScheduledScreenId(new Date());
    if (forcedByRule) {
      if (forcedByRule !== screenManager.getActiveScreenId()) {
        screenManager.switchScreen(forcedByRule, { reason: "scheduled-rule" });
      }
      return;
    }

    const enabled = screenManager.getEnabledScreenIds();
    if (enabled.length < 2) {
      return;
    }

    const current = screenManager.getActiveScreenId();
    const currentIndex = enabled.indexOf(current);
    const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % enabled.length;
    const nextId = enabled[nextIndex];

    screenManager.switchScreen(nextId, { reason: "rotation" });
  }

  function startRotationTimer() {
    if (!config.rotation || !config.rotation.enabled) {
      return;
    }

    const seconds = Number(config.rotation.intervalSeconds) || 180;

    rotateTimer = window.setInterval(function onRotate() {
      rotateScreens();
    }, seconds * 1000);
  }

  function startRuleTimer() {
    const rules = config.scheduledScreenRules;
    if (!Array.isArray(rules) || rules.length === 0) {
      return;
    }

    ruleTimer = window.setInterval(function onRuleTick() {
      evaluateRules();
    }, 60 * 1000);
  }

  function start() {
    stop();
    evaluateRules();
    startRotationTimer();
    startRuleTimer();
  }

  function stop() {
    if (rotateTimer !== null) {
      window.clearInterval(rotateTimer);
      rotateTimer = null;
    }

    if (ruleTimer !== null) {
      window.clearInterval(ruleTimer);
      ruleTimer = null;
    }
  }

  function onManualScreenChange() {
    if (!config.rotation || !config.rotation.enabled) {
      return;
    }

    if (rotateTimer !== null) {
      window.clearInterval(rotateTimer);
      rotateTimer = null;
    }

    startRotationTimer();
  }

  return {
    start,
    stop,
    onManualScreenChange,
    getScheduledScreenId
  };
}
