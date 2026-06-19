// fichier : giverole.js

const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('giverole')
        .setDescription('Donne le rôle automatiquement'),

    async execute(interaction) {

        // ID du rôle
        const roleId = '1223285868505075854';

        // récupère le membre
        const member = interaction.member;

        // vérifie si le rôle existe
        const role = interaction.guild.roles.cache.get(roleId);

        if (!role) {
            return interaction.reply({
                content: '❌ Le rôle est introuvable.',
                ephemeral: true
            });
        }

        // vérifie si le membre a déjà le rôle
        if (member.roles.cache.has(roleId)) {
            return interaction.reply({
                content: '⚠️ Tu as déjà ce rôle.',
                ephemeral: true
            });
        }

        try {

            // ajoute le rôle
            await member.roles.add(role);

            return interaction.reply({
                content: `✅ Le rôle ${role} t’a été ajouté !`,
                ephemeral: true
            });

        } catch (err) {

            console.error(err);

            return interaction.reply({
                content: '❌ Impossible de donner le rôle.',
                ephemeral: true
            });
        }
    }
};