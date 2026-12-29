const btn = document.getElementById("generateBtn");
const phoneInput = document.getElementById("phone");
const countrySelect = document.getElementById("countryCode");
const resultDiv = document.getElementById("result");
const errorDiv = document.getElementById("error");

if (btn) {
  btn.addEventListener("click", async () => {
    btn.disabled = true;
    btn.textContent = "Generating...";
    resultDiv.style.display = "none";
    errorDiv.style.display = "none";

    const phone = phoneInput.value.trim();
    const country = countrySelect.value;

    if (!phone) {
      errorDiv.textContent = "Enter your phone number";
      errorDiv.style.display = "block";
      btn.disabled = false;
      btn.textContent = "Generate Pairing Code";
      return;
    }

    const fullNumber = country + phone;

    try {
      const res = await fetch("/pair", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ number: fullNumber })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate code");
      }

      resultDiv.textContent = "Code: " + data.code;
      resultDiv.style.display = "block";
    } catch (err) {
      errorDiv.textContent = err.message;
      errorDiv.style.display = "block";
    } finally {
      btn.disabled = false;
      btn.textContent = "Generate Pairing Code";
    }
  });
}
