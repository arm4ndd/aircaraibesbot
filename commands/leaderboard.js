const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription('Top XP du serveur'),

    async execute(interaction, context) {
        const top = context.getLeaderboard(interaction.guild.id, 10);

        if (top.length === 0) {
            return interaction.reply({ content: 'Aucune donnée XP pour le moment.', ephemeral: true });
        }

        const lines = await Promise.all(
            top.map(async (entry, index) => {
                const user = await interaction.client.users.fetch(entry.userId).catch(() => null);
                const name = user ? user.username : `Utilisateur ${entry.userId}`;
                return `${index + 1}. **${name}** - Niveau ${entry.level} (${entry.totalXp} XP)`;
            })
        );

        const embed = new EmbedBuilder()
            .setColor(0xf4a261)
            .setTitle('🏆 Leaderboard')
            .setDescription(lines.join('\n'))
            .setTimestamp();

        return interaction.reply({ embeds: [embed] });
    },
};
