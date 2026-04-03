const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');

const axios = require('axios');

// 🔑 PUT YOUR TOKEN HERE
const TOKEN = "MTQ4OTcxODk4MjQ2MTA5NjA2Nw.GYsDeg.8DPb36f0nbIMa0YebZgw44dkejKMLNlbCEIliI";

// ⚠️ MUST MATCH YOUR OLLAMA MODEL
const MODEL = "llama3";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// ---- AI FUNCTION ----
async function askAI(prompt) {
  try {
    const res = await axios.post(
      "http://localhost:11434/api/generate",
      {
        model: MODEL,
        prompt: prompt,
        stream: false,
        options: {
          num_predict: 100,
          temperature: 0.2 // 👈 strict, less randomness
        }
      }
    );

    return res.data.response;

  } catch (err) {
    console.error("AI ERROR:", err.message);
    return "Error: AI not responding. Ensure Ollama is running.";
  }
}

// ---- READY ----
client.once("clientReady", () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
});

// ---- MESSAGE HANDLER ----
client.on("messageCreate", async (message) => {
  if (message.author.bot) return;

  // only respond if mentioned OR replied to
  if (!message.mentions.has(client.user) && !message.reference) return;

  await message.channel.sendTyping();

  // 🧠 STRICT PROMPT
  const systemPrompt = `
You are a strict academic assistant.

Rules:
- Answer only the question asked.
- Be concise, clear, and accurate.
- Do not include jokes or personality.
- Do not add extra explanation unless necessary.
- If unclear, ask for clarification.
- Focus on math, physics, science, and general knowledge.
`;

  const fullPrompt = `
${systemPrompt}

QUESTION:
${message.content}

ANSWER:
`;

  const reply = await askAI(fullPrompt);

  // buttons (optional but kept)
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`regen_${message.content}`)
      .setLabel("Regenerate")
      .setStyle(ButtonStyle.Primary),

    new ButtonBuilder()
      .setCustomId(`short_${message.content}`)
      .setLabel("Shorten")
      .setStyle(ButtonStyle.Secondary)
  );

  await message.reply({
    content: reply.slice(0, 2000),
    components: [row]
  });
});

// ---- BUTTON HANDLER ----
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isButton()) return;

  const [type, ...rest] = interaction.customId.split("_");
  const originalPrompt = rest.join("_");

  await interaction.deferUpdate();

  let newPrompt = originalPrompt;

  if (type === "short") {
    newPrompt = `Shorten this answer:\n${originalPrompt}`;
  }

  const systemPrompt = `
You are a strict academic assistant.
Answer clearly and concisely without extra commentary.
`;

  const fullPrompt = `
${systemPrompt}

QUESTION:
${newPrompt}

ANSWER:
`;

  const newReply = await askAI(fullPrompt);

  await interaction.editReply({
    content: newReply.slice(0, 2000)
  });
});

// ---- LOGIN ----
client.login(TOKEN)
  .then(() => console.log("🔐 Logging in..."))
  .catch(err => console.error("❌ Login failed:", err));