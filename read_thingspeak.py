import requests
import time

CHANNEL_ID = "3455227"
READ_API_KEY = "4CGLBM8YGEE3U903"

URL = f"https://api.thingspeak.com/channels/{CHANNEL_ID}/feeds.json"

while True:

    params = {
        "api_key": READ_API_KEY,
        "results": 10
    }

    response = requests.get(URL, params=params, timeout=10)

    if response.status_code == 200:

        data = response.json()

        print("\n================================")
        print("       THINGSPEAK DATA")
        print("================================")

        for feed in data["feeds"]:

            timestamp = feed["created_at"]
            port1 = feed["field1"]
            port2 = feed["field2"]

            print(f"Time   : {timestamp}")
            print(f"Port 1 : {port1} A")
            print(f"Port 2 : {port2} A")
            print("--------------------------------")

    else:
        print(
            "ThingSpeak error:",
            response.status_code,
            response.text
        )

    time.sleep(15)