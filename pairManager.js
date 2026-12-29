const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys");

const path = require("path");

async function startMay(number) {
  try {
    const authFolder = path.join(__dirname, "auth", number);

    const { state, saveCreds } = await useMultiFileAuthState(authFolder);

    const sock = makeWASocket({
      auth: state,
      printQRInTerminal: false,
      browser: ["May", "Chrome", "1.0"]
    });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect } = update;

      if (connection === "close") {
        const reason = lastDisconnect?.error?.output?.statusCode;
        console.log("May disconnected. Reason:", reason);

        if (reason !== DisconnectReason.loggedOut) {
          setTimeout(() => {
            startMay(number).catch((err) => {
              console.error("Restart error:", err);
            });
          }, 3000);
        }
      }

      if (connection === "open") {
        console.log("May connected!");
      }
    });

    const code = await sock.requestPairingCode(number);
    console.log("Pairing code:", code);

    return code;

  } catch (err) {
    console.error("PairManager error:", err);
    throw err;
  }
}

module.exports = { startMay };
