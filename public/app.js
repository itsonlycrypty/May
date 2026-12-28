async function requestCode() {
  const userId = document.getElementById("userId").value;
  const secret = document.getElementById("secret").value;
  const result = document.getElementById("result");

  try {
    const res = await fetch("/request-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, secret })
    });

    const data = await res.json();

    if (!res.ok) {
      result.textContent = data.error || "Failed";
      return;
    }

    result.innerHTML = `
      <p>Your code:</p>
      <h2>${data.code}</h2>
      <p>Send this 6-digit code to WhatsApp to pair May</p>
    `;
  } catch (err) {
    result.textContent = "Connection error";
  }
}

async function unpair() {
  const userId = document.getElementById("userId").value;
  const secret = document.getElementById("secret").value;
  const result = document.getElementById("result");

  try {
    const res = await fetch("/unpair", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, secret })
    });

    const data = await res.json();
    result.textContent = data.message || "Done";
  } catch (err) {
    result.textContent = "Connection error";
  }
}
