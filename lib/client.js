const { Client, GatewayIntentBits, Options } = require('discord.js');

const keepSelf = (item) => item.id === item.client.user?.id;

// The bot only reads objects as they arrive in events or fetch results, never
// from these caches later, so storing them just costs RAM while it idles.
// Guilds, channels, roles and permission overwrites must stay cached:
// discord.js relies on them internally.
const CACHE_LIMITS = {
  MessageManager: 0,
  ReactionManager: 0,
  ReactionUserManager: 0,
  ThreadMemberManager: 0,
  GuildEmojiManager: 0,
  GuildStickerManager: 0,
  GuildSoundboardSoundManager: 0,
  GuildScheduledEventManager: 0,
  StageInstanceManager: 0,
  PresenceManager: 0,
  VoiceStateManager: 0,
  GuildMemberManager: { maxSize: 10, keepOverLimit: keepSelf },
  UserManager: { maxSize: 10, keepOverLimit: keepSelf },
};

function createClient() {
  return new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
    presence: { status: 'invisible' },
    makeCache: Options.cacheWithLimits(CACHE_LIMITS),
  });
}

module.exports = { createClient };
