const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { parseDuration, formatDuration } = require('../utils/time');

const MAX_TIMEOUT = 28 * 24 * 60 * 60 * 1000;

module.exports = {
    data: new SlashCommandBuilder()
        .setName('tempmute')
        .setDescription('Mute temporairement un membre (timeout Discord)')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addUserOption(option =>
            option
                .setName('utilisateur')
                .setDescription('Utilisateur à mute')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('duree')
                .setDescription('Durée: 10m, 2h, 3d...')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('raison')
                .setDescription('Raison du mute')
                .setRequired(false)
        ),

    async execute(interaction, context) {
        const user = interaction.options.getUser('utilisateur', true);
        const durationInput = interaction.options.getString('duree', true);
        const reason = interaction.options.getString('raison') || 'Aucune raison fournie';

        const durationMs = parseDuration(durationInput);
        if (!durationMs) {
            return interaction.reply({
                content: 'Durée invalide. Exemple: 10m, 2h, 3d.',
                ephemeral: true,
            });
        }

        if (durationMs > MAX_TIMEOUT) {
            return interaction.reply({
                content: 'La durée max pour un timeout Discord est 28 jours.',
                ephemeral: true,
            });
        }

        const member = interaction.options.getMember('utilisateur')
            || await interaction.guild.members.fetch(user.id).catch(() => null);
        if (!member) {
            return interaction.reply({
                content: 'Impossible de récupérer ce membre (active Guild Members Intent pour fiabiliser).',
                ephemeral: true,
            });
        }

        if (!member.moderatable) {
            return interaction.reply({ content: 'Je ne peux pas mute cet utilisateur.', ephemeral: true });
        }

        await member.timeout(durationMs, reason);

        const expiresAt = Date.now() + durationMs;
        context.saveTempmute({
            guildId: interaction.guild.id,
            userId: user.id,
            expiresAt,
        });

        return interaction.reply(
            `✅ ${user.tag} est mute pour ${formatDuration(durationMs)}. Raison: ${reason}`
        );
    },
};
