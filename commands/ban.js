const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ban')
        .setDescription('Bannir un membre du serveur')
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
        .addUserOption(option =>
            option
                .setName('utilisateur')
                .setDescription('Utilisateur à bannir')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('raison')
                .setDescription('Raison du ban')
                .setRequired(false)
        ),

    async execute(interaction) {
        const user = interaction.options.getUser('utilisateur', true);
        const reason = interaction.options.getString('raison') || 'Aucune raison fournie';
        const member = interaction.options.getMember('utilisateur')
            || await interaction.guild.members.fetch(user.id).catch(() => null);

        if (member && !member.bannable) {
            return interaction.reply({ content: 'Je ne peux pas bannir cet utilisateur.', ephemeral: true });
        }

        await interaction.guild.members.ban(user.id, { reason });
        return interaction.reply(`✅ ${user.tag} a été banni. Raison: ${reason}`);
    },
};
