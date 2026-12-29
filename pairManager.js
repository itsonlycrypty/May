const { default: makeWASocket, DisconnectReason } = require("@whiskeysockets/baileys");

async function startMay(number) {
  return new Promise(async (resolve, reject) => {
    try {
      const sock = makeWASocket({
        auth: undefined,
        printQRInTerminal: false,
        browser: ["May", "Chrome", "1.0"]
      });

      let pairingDone = false;

      sock.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect } = update;

        if (connection === "close") {
          const reason = lastDisconnect?.error?.output?.statusCode;
          console.log("May disconnected. Reason:", reason);

          if (reason !== DisconnectReason.loggedOut) {
            setTimeout(() => {
              startMay(number).catch(() => {});
            }, 3000);
          }
        }

        if (connection === "open") {
          console.log("May connected!");
        }
      });

      const code = await sock.requestPairingCode(number);
      pairingDone = true;
      console.log("Pairing code:", code);
      resolve(code);

    } catch (err) {
      console.error("PairManager error:", err);
      reject(err);
    }
  });
}

module.exports = { startMay };
