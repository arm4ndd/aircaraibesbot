const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('rank')
        .setDescription('Afficher le niveau d\'un membre')
        .addUserOption(option =>
            option
                .setName('utilisateur')
                .setDescription('Utilisateur à vérifier')
                .setRequired(false)
        ),

    async execute(interaction, context) {
        const target = interaction.options.getUser('utilisateur') || interaction.user;
        const stats = context.getLevelData(interaction.guild.id, target.id);

        const embed = new EmbedBuilder()
            .setColor(0x00a8e8)
            .setTitle(`Niveau de ${target.username}`)
            .addFields(
                { name: 'Niveau', value: String(stats.level), inline: true },
                { name: 'XP', value: `${stats.xp} / ${stats.nextLevelXp}`, inline: true },
                { name: 'Total XP', value: String(stats.totalXp), inline: true }
            )
            .setThumbnail(target.displayAvatarURL({ size: 256 }))
            .setTimestamp();

        return interaction.reply({ embeds: [embed] });
    },
};
