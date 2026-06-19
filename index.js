const {
    Client,
    GatewayIntentBits,
    REST,
    Routes,
    Collection,
    EmbedBuilder,
} = require('discord.js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const { readJson, writeJson } = require('./utils/storage');

const LEVELS_PATH = path.join(__dirname, 'data', 'levels.json');
const TEMPMUTES_PATH = path.join(__dirname, 'data', 'tempmutes.json');
const LEVEL_COOLDOWN_MS = 15 * 1000;
const enableGuildMembersIntent = process.env.ENABLE_GUILD_MEMBERS_INTENT === 'true';
const enableMessageContentIntent = process.env.ENABLE_MESSAGE_CONTENT_INTENT === 'true';
const targetGuildId = process.env.GUILD_ID;

const intents = [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
];

if (enableGuildMembersIntent) intents.push(GatewayIntentBits.GuildMembers);
if (enableMessageContentIntent) intents.push(GatewayIntentBits.MessageContent);

const client = new Client({
    intents,
});

client.commands = new Collection();

const levelCooldown = new Map();
const levelsData = readJson(LEVELS_PATH, {});
const tempmutesData = readJson(TEMPMUTES_PATH, { entries: [] });

function xpForNextLevel(level) {
    return level * 100;
}

function getLevelData(guildId, userId) {
    if (!levelsData[guildId]) levelsData[guildId] = {};
    if (!levelsData[guildId][userId]) {
        levelsData[guildId][userId] = {
            level: 1,
            xp: 0,
            totalXp: 0,
        };
    }

    const current = levelsData[guildId][userId];
    return {
        ...current,
        nextLevelXp: xpForNextLevel(current.level),
    };
}

function saveLevels() {
    writeJson(LEVELS_PATH, levelsData);
}

function addXp(guildId, userId, amount) {
    const userData = getLevelData(guildId, userId);
    userData.xp += amount;
    userData.totalXp += amount;

    while (userData.xp >= xpForNextLevel(userData.level)) {
        userData.xp -= xpForNextLevel(userData.level);
        userData.level += 1;
    }

    levelsData[guildId][userId] = {
        level: userData.level,
        xp: userData.xp,
        totalXp: userData.totalXp,
    };

    saveLevels();
}

function getLeaderboard(guildId, limit = 10) {
    const guildData = levelsData[guildId] || {};

    return Object.entries(guildData)
        .map(([userId, data]) => ({ userId, ...data }))
        .sort((a, b) => {
            if (b.level !== a.level) return b.level - a.level;
            return b.totalXp - a.totalXp;
        })
        .slice(0, limit);
}

function saveTempmutes() {
    writeJson(TEMPMUTES_PATH, tempmutesData);
}

function saveTempmute(entry) {
    const index = tempmutesData.entries.findIndex(
        item => item.guildId === entry.guildId && item.userId === entry.userId
    );

    if (index >= 0) {
        tempmutesData.entries[index] = entry;
    } else {
        tempmutesData.entries.push(entry);
    }

    saveTempmutes();
}

async function processTempmutes() {
    const now = Date.now();
    const remaining = [];

    for (const entry of tempmutesData.entries) {
        if (entry.expiresAt > now) {
            remaining.push(entry);
            continue;
        }

        const guild = await client.guilds.fetch(entry.guildId).catch(() => null);
        if (!guild) continue;

        const member = await guild.members.fetch(entry.userId).catch(() => null);
        if (!member) continue;

        await member.timeout(null, 'Tempmute expiré').catch(() => null);
    }

    tempmutesData.entries = remaining;
    saveTempmutes();
}

const commands = [];
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const command = require(path.join(commandsPath, file));
    client.commands.set(command.data.name, command);
    commands.push(command.data.toJSON());
}

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

async function registerCommands() {
    const guildIds = Array.from(new Set([
        ...Array.from(client.guilds.cache.keys()),
        ...(targetGuildId ? [targetGuildId] : []),
    ]));

    if (guildIds.length === 0) {
        console.warn('Aucun serveur trouvé pour enregistrer les commandes slash.');
        return;
    }

    for (const guildId of guildIds) {
        try {
            await rest.put(
                Routes.applicationGuildCommands(process.env.CLIENT_ID, guildId),
                { body: commands }
            );
            console.log(`Commandes slash enregistrées pour le serveur ${guildId}.`);
        } catch (error) {
            console.error(`Échec enregistrement commandes pour ${guildId}:`, error.message || error);
        }
    }
}

client.on('interactionCreate', async interaction => {
    try {
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);
            if (!command) return;

            await command.execute(interaction, {
                getLevelData,
                getLeaderboard,
                saveTempmute,
            });
            return;
        }

        if (interaction.isButton()) {
            const ticketCommand = client.commands.get('ticketpanel');
            if (ticketCommand?.handleButton) {
                await ticketCommand.handleButton(interaction);
            }
        }
    } catch (error) {
        console.error('Erreur interaction:', error);
        const message = { content: "Une erreur s'est produite.", ephemeral: true };

        if (interaction.replied || interaction.deferred) {
            await interaction.followUp(message).catch(() => null);
        } else {
            await interaction.reply(message).catch(() => null);
        }
    }
});

client.on('messageCreate', message => {
    if (!message.guild || message.author.bot) return;

    const key = `${message.guild.id}:${message.author.id}`;
    const now = Date.now();
    const cooldownEndsAt = levelCooldown.get(key) || 0;

    if (now < cooldownEndsAt) return;

    levelCooldown.set(key, now + LEVEL_COOLDOWN_MS);
    const xpGain = Math.floor(Math.random() * 8) + 8;
    addXp(message.guild.id, message.author.id, xpGain);
});

client.on('guildMemberAdd', member => {
    if (!enableGuildMembersIntent) return;

    const channelId = process.env.WELCOME_CHANNEL_ID;
    const channel = member.guild.channels.cache.get(channelId);
    if (!channel) return;

    const embed = new EmbedBuilder()
        .setColor(0x2a9d8f)
        .setTitle('Bienvenue !')
        .setDescription(`Bienvenue ${member} sur **${member.guild.name}** !`)
        .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
        .setTimestamp();

    channel.send({ embeds: [embed] }).catch(() => null);
});

client.on('guildMemberRemove', member => {
    if (!enableGuildMembersIntent) return;

    const channelId = process.env.GOODBYE_CHANNEL_ID || process.env.WELCOME_CHANNEL_ID;
    const channel = member.guild.channels.cache.get(channelId);
    if (!channel) return;

    const embed = new EmbedBuilder()
        .setColor(0xe76f51)
        .setTitle('Départ')
        .setDescription(`${member.user.tag} a quitté le serveur.`)
        .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
        .setTimestamp();

    channel.send({ embeds: [embed] }).catch(() => null);
});


client.once('clientReady', () => {
    console.log(`Connecté en tant que ${client.user.tag}`);
    if (!enableGuildMembersIntent) {
        console.warn('GuildMembers intent désactivé: welcome/leave embeds et certaines modérations peuvent être limitées.');
    }
    if (!enableMessageContentIntent) {
        console.warn('MessageContent intent désactivé: le bot fonctionne, mais la lecture du contenu des messages est limitée.');
    }

    processTempmutes().catch(() => null);
    setInterval(() => {
        processTempmutes().catch(() => null);
    }, 30 * 1000);

    registerCommands().catch(error => {
        console.error('Impossible d\'enregistrer les commandes slash:', error);
    });

    client.user.setActivity({
        name: 'En vacances à Pointe-à-Pitre avec Air Caraïbes! 🏝️',
        type: 1,
        url: 'https://www.discord.gg/aircaraibes'
    });
});

client.login(process.env.DISCORD_TOKEN);
