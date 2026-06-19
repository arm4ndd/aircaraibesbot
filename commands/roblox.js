const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const axios = require('axios');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('roblox')
        .setDescription('Infos d\'un joueur Roblox')
        .addStringOption(option =>
            option
                .setName('username')
                .setDescription('Pseudo Roblox')
                .setRequired(true)
        ),

    async execute(interaction) {
        const username = interaction.options.getString('username', true);

        const resolveResponse = await axios.post('https://users.roblox.com/v1/usernames/users', {
            usernames: [username],
            excludeBannedUsers: false,
        });

        const resolvedUser = resolveResponse.data?.data?.[0];
        if (!resolvedUser) {
            return interaction.reply({ content: 'Utilisateur Roblox introuvable.', ephemeral: true });
        }

        const [profileResponse, avatarResponse] = await Promise.all([
            axios.get(`https://users.roblox.com/v1/users/${resolvedUser.id}`),
            axios.get(
                `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${resolvedUser.id}&size=150x150&format=Png&isCircular=false`
            ),
        ]);

        const profile = profileResponse.data;
        const avatar = avatarResponse.data?.data?.[0]?.imageUrl;

        const embed = new EmbedBuilder()
            .setColor(0xe63946)
            .setTitle(`Profil Roblox: ${profile.name}`)
            .setURL(`https://www.roblox.com/users/${profile.id}/profile`)
            .addFields(
                { name: 'Display Name', value: profile.displayName || 'N/A', inline: true },
                { name: 'ID', value: String(profile.id), inline: true },
                { name: 'Compte crée', value: new Date(profile.created).toLocaleDateString('fr-FR'), inline: true },
                { name: 'Banni', value: profile.isBanned ? 'Oui' : 'Non', inline: true }
            )
            .setThumbnail(avatar || null)
            .setTimestamp();

        return interaction.reply({ embeds: [embed] });
    },
};
