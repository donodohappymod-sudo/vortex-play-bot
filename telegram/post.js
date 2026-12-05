// CLI to post to the Telegram channel.
// Usage:
//   node telegram/post.js --dry-run                 # prints, sends nothing
//   node telegram/post.js launch|teste|preco|pix    # sends (needs env)
// Env: TELEGRAM_BOT_TOKEN, TELEGRAM_CHANNEL_ID
const { launchPost, testPost, pricesPost, pixPost } = require('./messages');
const { postToChannel } = require('./bot');

const posts = { launch: launchPost, teste: testPost, preco: pricesPost, pix: pixPost };

async function main() {
  const arg = process.argv[2];
  if (process.argv.includes('--dry-run') || !arg) {
    const kind = posts[arg] ? arg : 'launch';
    console.log(`--- dry-run: ${kind} ---\n${posts[kind]()}\n`);
    console.log('(Nada foi enviado. Para enviar, configure TELEGRAM_BOT_TOKEN e TELEGRAM_CHANNEL_ID.)');
    return;
  }
  const fn = posts[arg];
  if (!fn) {
    console.error('Uso: node telegram/post.js launch|teste|preco|pix [--dry-run]');
    process.exit(1);
  }
  const channel = process.env.TELEGRAM_CHANNEL_ID;
  if (!process.env.TELEGRAM_BOT_TOKEN || !channel) {
    console.error('Faltam TELEGRAM_BOT_TOKEN e/ou TELEGRAM_CHANNEL_ID.');
    process.exit(1);
  }
  await postToChannel(channel, fn());
  console.log(`[telegram] Post "${arg}" enviado para ${channel}.`);
}

main().catch((err) => { console.error(err.message); process.exit(1); });
