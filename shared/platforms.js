"use strict";

const PLATFORM_DEFINITIONS = {
  linkedin: {
    key: "linkedin",
    label: "LinkedIn",
    icon: "linkedin",
    aliases: ["linkedin"],
    supportedActions: [
      { key: "connect_request", label: "Connect request" },
      { key: "send_linkedin_message", label: "Direct message" },
      { key: "follow_up", label: "Follow-up" },
    ],
    queue: { attempts: 3, backoffMs: 60_000 },
    rateLimits: { connect_request: 25, send_linkedin_message: 40, follow_up: 30 },
  },
  x: {
    key: "x",
    label: "X",
    icon: "x",
    aliases: ["x", "twitter"],
    supportedActions: [
      { key: "follow_account", label: "Follow account" },
      { key: "send_x_message", label: "Direct message" },
      { key: "follow_up", label: "Follow-up" },
    ],
    queue: { attempts: 3, backoffMs: 45_000 },
    rateLimits: { follow_account: 35, send_x_message: 35, follow_up: 30 },
  },
  facebook: {
    key: "facebook",
    label: "Facebook",
    icon: "facebook",
    aliases: ["facebook"],
    supportedActions: [
      { key: "friend_request", label: "Friend request" },
      { key: "send_facebook_message", label: "Message" },
      { key: "follow_up", label: "Follow-up" },
    ],
    queue: { attempts: 3, backoffMs: 45_000 },
    rateLimits: { friend_request: 20, send_facebook_message: 30, follow_up: 25 },
  },
  instagram: {
    key: "instagram",
    label: "Instagram",
    icon: "instagram",
    aliases: ["instagram"],
    supportedActions: [
      { key: "follow_profile", label: "Follow profile" },
      { key: "send_instagram_message", label: "DM" },
      { key: "follow_up", label: "Follow-up" },
    ],
    queue: { attempts: 3, backoffMs: 45_000 },
    rateLimits: { follow_profile: 30, send_instagram_message: 30, follow_up: 25 },
  },
  email: {
    key: "email",
    label: "Email",
    icon: "email",
    aliases: ["email", "gmail"],
    supportedActions: [
      { key: "send_email", label: "Send email" },
      { key: "follow_up", label: "Follow-up" },
      { key: "send_recovery_email", label: "Recovery email" },
    ],
    queue: { attempts: 4, backoffMs: 30_000 },
    rateLimits: { send_email: 120, follow_up: 90, send_recovery_email: 60 },
  },
  whatsapp: {
    key: "whatsapp",
    label: "WhatsApp",
    icon: "whatsapp",
    aliases: ["whatsapp"],
    supportedActions: [
      { key: "send_whatsapp_message", label: "Send message" },
      { key: "follow_up", label: "Follow-up" },
    ],
    queue: { attempts: 3, backoffMs: 30_000 },
    rateLimits: { send_whatsapp_message: 80, follow_up: 60 },
  },
};

function normalizePlatformKey(value) {
  const normalized = String(value || "").trim().toLowerCase();
  for (const platform of Object.values(PLATFORM_DEFINITIONS)) {
    if (platform.aliases.includes(normalized) || platform.key === normalized) {
      return platform.key;
    }
  }
  return normalized || "linkedin";
}

function getPlatformDefinition(value) {
  return PLATFORM_DEFINITIONS[normalizePlatformKey(value)] || PLATFORM_DEFINITIONS.linkedin;
}

function isSupportedPlatform(value) {
  return Boolean(PLATFORM_DEFINITIONS[normalizePlatformKey(value)]);
}

function getSupportedPlatformList() {
  return Object.values(PLATFORM_DEFINITIONS).map((platform) => ({
    key: platform.key,
    label: platform.label,
    icon: platform.icon,
    supportedActions: platform.supportedActions,
    rateLimits: platform.rateLimits,
  }));
}

function isSupportedActionForPlatform(platform, actionType) {
  const definition = getPlatformDefinition(platform);
  return definition.supportedActions.some((item) => item.key === actionType);
}

function defaultActionForPlatform(platform, stepOrder = 1) {
  const definition = getPlatformDefinition(platform);
  if (stepOrder > 1) {
    const followUp = definition.supportedActions.find((item) => item.key === "follow_up");
    if (followUp) return followUp.key;
  }
  return definition.supportedActions[0]?.key || "follow_up";
}

module.exports = {
  PLATFORM_DEFINITIONS,
  defaultActionForPlatform,
  getPlatformDefinition,
  getSupportedPlatformList,
  isSupportedActionForPlatform,
  isSupportedPlatform,
  normalizePlatformKey,
};
