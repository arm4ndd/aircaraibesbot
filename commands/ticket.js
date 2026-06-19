const {
    SlashCommandBuilder,
    PermissionFlagsBits,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelType,
} = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ticketpanel')
        .setDescription('Envoyer le panneau de création de ticket')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setColor(0x2a9d8f)
            .setTitle('Support Air Caraibes')
            .setDescription('Clique sur le bouton ci-dessous pour ouvrir un ticket privé avec le staff.');

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('ticket_open')
                .setLabel('Ouvrir un ticket')
                .setStyle(ButtonStyle.Primary)
        );

        await interaction.channel.send({ embeds: [embed], components: [row] });
        return interaction.reply({ content: 'Panneau ticket envoyé.', ephemeral: true });
    },

    async handleButton(interaction) {
        if (interaction.customId === 'ticket_open') {
            const guild = interaction.guild;
            const supportRoleId = process.env.SUPPORT_ROLE_ID;
            const categoryId = process.env.TICKET_CATEGORY_ID;
            const channelName = `ticket-${interaction.user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, '');

            const existing = guild.channels.cache.find(
                channel => channel.name === channelName && channel.type === ChannelType.GuildText
            );

            if (existing) {
                return interaction.reply({
                    content: `Tu as deja un ticket ouvert: ${existing}`,
                    ephemeral: true,
                });
            }

            const overwrites = [
                {
                    id: guild.roles.everyone.id,
                    deny: ['ViewChannel'],
                },
                {
                    id: interaction.user.id,
                    allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'],
                },
            ];

            if (supportRoleId) {
                overwrites.push({
                    id: supportRoleId,
                    allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'],
                });
            }

            const ticketChannel = await guild.channels.create({
                name: channelName,
                type: ChannelType.GuildText,
                parent: categoryId || null,
                permissionOverwrites: overwrites,
            });

            const closeRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('ticket_close')
                    .setLabel('Fermer le ticket')
                    .setStyle(ButtonStyle.Danger)
            );

            const embed = new EmbedBuilder()
                .setColor(0x2a9d8f)
                .setTitle('Ticket cree')
                .setDescription('Explique ton probleme. Un membre du staff va te repondre rapidement.');

            await ticketChannel.send({
                content: supportRoleId ? `<@&${supportRoleId}>` : undefined,
                embeds: [embed],
                components: [closeRow],
            });

            return interaction.reply({
                content: `Ticket ouvert: ${ticketChannel}`,
                ephemeral: true,
            });
        }

        if (interaction.customId === 'ticket_close') {
            await interaction.reply({ content: 'Ticket ferme dans 5 secondes.', ephemeral: true });
            setTimeout(() => {
                interaction.channel.delete('Ticket ferme').catch(() => {});
            }, 5000);
        }
    },
};
