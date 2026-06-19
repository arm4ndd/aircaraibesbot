const {
    SlashCommandBuilder,
    PermissionFlagsBits,
    EmbedBuilder,
    ChannelType,
} = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('broadcast')
        .setDescription('Envoyer une annonce')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addStringOption(option =>
            option
                .setName('titre')
                .setDescription('Titre de l\'annonce')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('message')
                .setDescription('Contenu de l\'annonce')
                .setRequired(true)
        )
        .addChannelOption(option =>
            option
                .setName('salon')
                .setDescription('Salon cible (sinon BROADCAST_CHANNEL_ID)')
                .addChannelTypes(ChannelType.GuildText)
                .setRequired(false)
        ),

    async execute(interaction) {
        const title = interaction.options.getString('titre', true);
        const message = interaction.options.getString('message', true);
        const selectedChannel = interaction.options.getChannel('salon');
        const fallbackChannelId = process.env.BROADCAST_CHANNEL_ID;

        const channel = selectedChannel || interaction.client.channels.cache.get(fallbackChannelId);

        if (!channel) {
            return interaction.reply({
                content: 'Salon d\'annonce introuvable. Défini BROADCAST_CHANNEL_ID ou passe un salon en option.',
                ephemeral: true,
            });
        }

        const embed = new EmbedBuilder()
            .setColor(0x264653)
            .setTitle(title)
            .setDescription(message)
            .setFooter({ text: `Annonce de ${interaction.user.tag}` })
            .setTimestamp();

        await channel.send({ embeds: [embed] });
        return interaction.reply({ content: 'Annonce envoyée.', ephemeral: true });
    },
};
