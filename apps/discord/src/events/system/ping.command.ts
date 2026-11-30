import { define } from '~/utils/define';

export const route = 'ping';
export const description = 'Проверить, что бот на связи';

export default define<'command'>().handle(async interaction => {
  await interaction.reply({
    content: `🏓 Понг! ${interaction.client.ws.ping} мс`,
    flags: ['Ephemeral'],
  });
});
