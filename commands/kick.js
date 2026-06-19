const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('kick')
        .setDescription('Expulser un membre du serveur')
        .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
        .addUserOption(option =>
            option
                .setName('utilisateur')
                .setDescription('Utilisateur à expulser')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('raison')
                .setDescription('Raison du kick')
                .setRequired(false)
        ),

    async execute(interaction) {
        const user = interaction.options.getUser('utilisateur', true);
        const reason = interaction.options.getString('raison') || 'Aucune raison fournie';
        const member = interaction.options.getMember('utilisateur')
            || await interaction.guild.members.fetch(user.id).catch(() => null);

        if (!member) {
            return interaction.reply({
                content: 'Impossible de récupérer ce membre (active Guild Members Intent pour fiabiliser).',
                ephemeral: true,
            });
        }

        if (!member.kickable) {
            return interaction.reply({ content: 'Je ne peux pas expulser cet utilisateur.', ephemeral: true });
        }

        await member.kick(reason);
        return interaction.reply(`✅ ${user.tag} a été expulsé. Raison: ${reason}`);
    },
};
