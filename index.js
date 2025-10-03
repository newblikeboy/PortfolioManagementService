// index.js
import axios from "axios";
import { authenticator } from "otplib";

// =================== CONFIG ===================
const API_KEY = "Mhm8M9RK";          // SmartAPI Key
const CLIENT_CODE = "A824572";  // AngelOne Client Code
const PASSWORD = "5985";        // AngelOne Password / PIN
const TOTP_SECRET = "JUBMPYNGIDJBL5TARQ3W44YXK4";  // Base32 TOTP Secret
const STOCK_TOKENS = [3045, 26000];      // Example NSE stock tokens
const INTERVAL = "ONE_MINUTE";           // Interval: ONE_MINUTE, FIVE_MINUTE, DAY
const FROM_DATE = "2025-02-08 09:00";    // YYYY-MM-DD HH:mm
const TO_DATE = "2025-02-08 09:16";      // YYYY-MM-DD HH:mm

// =================== FUNCTIONS ===================

// Generate TOTP automatically
function generateTOTP() {
  return authenticator.generate(TOTP_SECRET);
}

// Login to AngelOne SmartAPI and return JWT token
async function login() {
  const url = "https://apiconnect.angelone.in/rest/auth/angelbroking/user/v1/loginByPassword";
  const data = {
    clientcode: CLIENT_CODE,
    password: PASSWORD,
    totp: generateTOTP(),
  };

  const headers = {
    "Content-Type": "application/json",
    "X-PrivateKey": API_KEY,
  };

  try {
    const response = await axios.post(url, data, { headers });
    if (response.data?.status === true) {
      console.log("✅ Login Successful");
      return response.data.data.jwtToken; // JWT Token
    } else {
      console.error("❌ Login failed:", response.data?.message);
      return null;
    }
  } catch (error) {
    console.error("❌ Login Error:", error.response?.data || error.message);
    return null;
  }
}

// Fetch candle data for a single stock
async function fetchCandleData(jwtToken, symbolToken, interval, fromDate, toDate) {
  const data = {
    exchange: "NSE",
    symboltoken: String(symbolToken),
    interval,
    fromdate: fromDate,
    todate: toDate,
  };

  const headers = {
    "Content-Type": "application/json",
    "X-PrivateKey": API_KEY,
    "Authorization": `Bearer ${jwtToken}`,
  };

  try {
    const response = await axios.post(
      "https://apiconnect.angelone.in/rest/secure/angelbroking/historical/v1/getCandleData",
      data,
      { headers }
    );
    return { symbolToken, data: response.data };
  } catch (error) {
    return { symbolToken, error: error.response?.data || error.message };
  }
}

// Fetch candle data for multiple stocks
async function fetchMultipleStocks(jwtToken, tokens) {
  const promises = tokens.map(token =>
    fetchCandleData(jwtToken, token, INTERVAL, FROM_DATE, TO_DATE)
  );
  return Promise.all(promises);
}

// =================== MAIN ===================
(async () => {
  const token = await login();
  if (!token) return;

  console.log("👉 Fetching candle data for stocks...");
  const results = await fetchMultipleStocks(token, STOCK_TOKENS);

  results.forEach(res => {
    if (res.error) {
      console.log(`❌ Failed for token ${res.symbolToken}:`, res.error);
    } else {
      console.log(`✅ Data for token ${res.symbolToken}:`);
      console.log(JSON.stringify(res.data, null, 2));
    }
  });
})();
