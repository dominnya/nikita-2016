import { ApplicationCommandOptionType, EmbedBuilder } from 'discord.js';

import { fetchWallet } from '~/api/casino';
import { room } from '~/features/casino/guards';
import { CREDITS_PER_VOICE_MINUTE, formatCredits } from '~/features/casino/round';
import { define } from '~/utils/define';

const USER_OPTION = 'пользователь';

const GAMES = [
  '`/slots` - слоты с ролями и рангами, три Радианта x250',
  '`/coinflip` - Vandal или Phantom, x1.96',
  '`/wheel` - колесо рангов, от x0 до x5',
  '`/crash` - множитель растёт по рангам до деранка',
].join('\n');

export const route = 'balance';
export const description = 'Баланс кредитов казино и список игр';
export const dmPermission = false;

export const options = [
  {
    type: ApplicationCommandOptionType.User,
    name: USER_OPTION,
    description: 'Чей баланс показать (по умолчанию ваш)',
    required: false,
  },
];

export default define<'command'>()
  .guard([room])
  .handle(async interaction => {
    const user = interaction.options.getUser(USER_OPTION) ?? interaction.user;
    const wallet = interaction.guildId ? await fetchWallet(user.id, interaction.guildId) : null;
    if (!wallet) return interaction.table.open({ content: '❌ Казино недоступно, попробуйте позже.' });

    const embed = new EmbedBuilder()
      .setColor(0xff4655)
      .setAuthor({ name: user.tag, iconURL: user.displayAvatarURL() })
      .setTitle(`💰 ${formatCredits(wallet.balance)}`)
      .setDescription(
        `Старт: 10 000 кр. Кредиты капают за время в голосовых каналах: ${CREDITS_PER_VOICE_MINUTE} кр. за каждую минуту.\n\n${GAMES}`
      );

    const earned = wallet.earned > 0 ? `🎙️ За время в войсе начислено ${formatCredits(wallet.earned)}.` : undefined;
    await interaction.table.open({ content: earned, embeds: [embed] });
  });
