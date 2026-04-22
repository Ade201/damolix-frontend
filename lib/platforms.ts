import {
  AtSign,
  MessageCircle,
  Shapes,
  SquareArrowOutUpRight,
  type LucideIcon,
  Mail,
  Send,
} from "lucide-react";
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { getPlatformDefinition, getSupportedPlatformList } = require("../../shared/platforms.js");

const iconMap: Record<string, LucideIcon> = {
  linkedin: SquareArrowOutUpRight,
  x: AtSign,
  facebook: Shapes,
  instagram: MessageCircle,
  email: Mail,
  whatsapp: MessageCircle,
};

export function listPlatforms() {
  return getSupportedPlatformList() as Array<{
    key: string;
    label: string;
    icon: string;
    supportedActions: Array<{ key: string; label: string }>;
    rateLimits: Record<string, number>;
  }>;
}

export function getPlatformMeta(platform: string) {
  const item = getPlatformDefinition(platform) as {
    key: string;
    label: string;
    icon: string;
    supportedActions: Array<{ key: string; label: string }>;
  };
  return {
    ...item,
    Icon: iconMap[item.icon] || Send,
  };
}

export function getActionLabel(platform: string, actionType: string) {
  const meta = getPlatformMeta(platform);
  return meta.supportedActions.find((item) => item.key === actionType)?.label || actionType.replace(/_/g, " ");
}
