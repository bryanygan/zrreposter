const test = require('node:test');
const assert = require('node:assert');
const { ClientUser, Events } = require('discord.js');
const PacketHandlers = require('../node_modules/discord.js/src/client/websocket/handlers');
const { createClient } = require('./client');

const GUILD = '100';
const CHANNEL = '200';
const SELF = '1';
const user = (id) => ({ id, username: `u${id}`, discriminator: '0', avatar: null });
const member = (id) => ({ user: user(id), roles: [], joined_at: '2026-01-01T00:00:00Z', flags: 0 });

function setup(t) {
  const client = createClient();
  t.after(() => client.destroy());
  client.user = new ClientUser(client, user(SELF));
  client.users.cache.set(SELF, client.user);
  const dispatch = (type, d) => PacketHandlers[type](client, { t: type, d }, { id: 0 });
  dispatch('GUILD_CREATE', {
    id: GUILD,
    name: 'g',
    owner_id: '2',
    features: [],
    member_count: 1,
    roles: [{ id: GUILD, name: '@everyone', permissions: '0', position: 0, color: 0 }],
    channels: [{ id: CHANNEL, type: 0, name: 'c', position: 0, permission_overwrites: [] }],
    threads: [],
    emojis: [{ id: '300', name: 'e', roles: [] }],
    stickers: [],
    members: [member(SELF)],
    presences: [],
    voice_states: [],
    stage_instances: [],
    guild_scheduled_events: [],
  });
  const send = (id, authorId) => {
    let seen;
    client.once(Events.MessageCreate, (m) => (seen = m));
    dispatch('MESSAGE_CREATE', {
      id, channel_id: CHANNEL, guild_id: GUILD, type: 0, content: `hello ${id}`,
      author: user(authorId), member: { ...member(authorId), user: undefined },
      timestamp: '2026-01-01T00:00:00Z', edited_timestamp: null,
      attachments: [], embeds: [], mentions: [], mention_roles: [],
    });
    return seen;
  };
  return { client, send };
}

test('messages are delivered complete but not retained', (t) => {
  const { client, send } = setup(t);
  for (let i = 0; i < 50; i++) {
    const m = send(String(1000 + i), String(5000 + i));
    assert.strictEqual(m.content, `hello ${1000 + i}`);
    assert.strictEqual(m.author.tag, `u${5000 + i}`);
    assert.strictEqual(m.guildId, GUILD);
    assert.strictEqual(m.channel.id, CHANNEL);
  }
  const guild = client.guilds.cache.get(GUILD);
  assert.strictEqual(guild.channels.cache.get(CHANNEL).messages.cache.size, 0);
  assert.strictEqual(guild.emojis.cache.size, 0);
  assert.ok(client.users.cache.size <= 11);
  assert.ok(guild.members.cache.size <= 11);
});

test('the bot user, its member, channels and roles stay cached', (t) => {
  const { client, send } = setup(t);
  for (let i = 0; i < 50; i++) send(String(1000 + i), String(5000 + i));
  const guild = client.guilds.cache.get(GUILD);
  assert.strictEqual(client.users.cache.get(SELF), client.user);
  assert.strictEqual(guild.members.me.id, SELF);
  assert.ok(guild.roles.everyone);
  assert.ok(guild.channels.cache.has(CHANNEL));
});

test('replying to an uncached message works', async (t) => {
  const { client, send } = setup(t);
  const message = send('1000', '5000');
  let body;
  client.rest.post = async (_route, options) => {
    body = options.body;
    return {
      id: '9999', channel_id: CHANNEL, type: 19, content: body.content, author: user(SELF),
      timestamp: '2026-01-01T00:00:00Z', attachments: [], embeds: [], mentions: [], mention_roles: [],
    };
  };
  const reply = await message.reply({ content: 'ok', allowedMentions: { repliedUser: false } });
  assert.strictEqual(reply.id, '9999');
  assert.strictEqual(body.message_reference.message_id, '1000');
});
