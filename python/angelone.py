import requests
import pyotp
import json

# =================== CONFIG ===================
API_KEY = "Mhm8M9RK"
CLIENT_CODE = "A824572"
PASSWORD = "5985"
TOTP_SECRET = "JUBMPYNGIDJBL5TARQ3W44YXK4"  # Base32 key from AngelOne
STOCK_TOKENS = [3045, 26000]
INTERVAL = "ONE_MINUTE"
FROM_DATE = "2025-02-08 09:00"
TO_DATE = "2025-02-08 09:16"

# =================== FUNCTIONS ===================

# Generate TOTP automatically
def generate_totp():
    totp = pyotp.TOTP(TOTP_SECRET)
    return totp.now()   

# Login to AngelOne and return JWT token
def login():
    url = "https://apiconnect.angelone.in/rest/auth/angelbroking/user/v1/loginByPassword"
    data = {
        "clientcode": CLIENT_CODE,
        "password": PASSWORD,
        "totp": generate_totp()
    }
    headers = {
        "Content-Type": "application/json",
        "X-PrivateKey": API_KEY
    }

    try:
        response = requests.post(url, headers=headers, json=data)
        resp_json = response.json()
        if resp_json.get("status") == True:
            print("✅ Login Successful")
            return resp_json["data"]["jwtToken"]
        else:
            print("❌ Login Failed:", resp_json.get("message"))
            return None
    except Exception as e:
        print("❌ Login Error:", e)
        return None

# Fetch candle data for a single stock
def fetch_candle_data(jwt_token, symbol_token):
    url = "https://apiconnect.angelone.in/rest/secure/angelbroking/historical/v1/getCandleData"
    data = {
        "exchange": "NSE",
        "symboltoken": str(symbol_token),
        "interval": INTERVAL,
        "fromdate": FROM_DATE,
        "todate": TO_DATE
    }
    headers = {
        "Content-Type": "application/json",
        "X-PrivateKey": API_KEY,
        "Authorization": f"Bearer {jwt_token}"
    }

    try:
        response = requests.post(url, headers=headers, json=data)
        return {"symbolToken": symbol_token, "data": response.json()}
    except Exception as e:
        return {"symbolToken": symbol_token, "error": str(e)}

# Fetch candle data for multiple stocks
def fetch_multiple_stocks(jwt_token, tokens):
    results = []
    for token in tokens:
        results.append(fetch_candle_data(jwt_token, token))
    return results

# =================== MAIN ===================
if __name__ == "__main__":
    jwt_token = login()
    if not jwt_token:
        exit()

    print("👉 Fetching candle data for stocks...")
    results = fetch_multiple_stocks(jwt_token, STOCK_TOKENS)

    for res in results:
        if "error" in res:
            print(f"❌ Failed for token {res['symbolToken']}: {res['error']}")
        else:
            print(f"✅ Data for token {res['symbolToken']}:")
            print(json.dumps(res["data"], indent=2))
