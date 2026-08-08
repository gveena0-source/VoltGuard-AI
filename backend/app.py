import os
from dotenv import load_dotenv

load_dotenv()
from flask import Flask, request, jsonify
from flask_cors import CORS
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from twilio.rest import Client

app = Flask(__name__)
CORS(app)
relay_state = "ON"

# ESP32 connection status
esp32_connected = True;

EMAIL_ADDRESS = os.getenv("EMAIL_ADDRESS")
EMAIL_PASSWORD = os.getenv("EMAIL_PASSWORD")

TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID")
TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN")
TWILIO_WHATSAPP_NUMBER = "whatsapp:+14155238886"
YOUR_WHATSAPP_NUMBER = "whatsapp:+917975667822"


@app.route("/")
def home():
    return "VoltGuard AI Backend is Running!"


latest_sensor_data = {
    "voltage": 200,
    "current": 260,
    "temperature": 5000,
    "smoke": 780
}

@app.route("/esp32-status")
def esp32_status():
    return jsonify({
        "connected": esp32_connected,
        "data": latest_sensor_data
    })


def send_email(subject, message):

    msg = MIMEMultipart()

    msg["From"] = EMAIL_ADDRESS
    msg["To"] = EMAIL_ADDRESS
    msg["Subject"] = subject

    msg.attach(MIMEText(message, "plain"))

    try:
        server = smtplib.SMTP("smtp.gmail.com", 587)
        server.starttls()
        server.login(EMAIL_ADDRESS, EMAIL_PASSWORD)

        server.send_message(msg)
        server.quit()

        print("✅ Email Sent Successfully")

    except Exception as e:
        print("❌ Email Error:", e)


def send_whatsapp(message):

    print("Sending WhatsApp...")

    try:

        client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)

        client.messages.create(
            body=message,
            from_=TWILIO_WHATSAPP_NUMBER,
            to=YOUR_WHATSAPP_NUMBER
        )
           

        print("✅ WhatsApp Sent Successfully")

    except Exception as e:
        print("❌ WhatsApp Error:", e)


@app.route("/analyze", methods=["POST"])
def analyze():
    global relay_state

    data = request.get_json()

    voltage = data["voltage"]
    current = data["current"]
    temperature = float(data["temperature"])
    smoke = float(data["smoke"])

    temp = float(temperature)

    # ---------------- SAFE / WARNING / DANGER ---------------- #

    if temp >= 70 or smoke >= 300:
        relay_state = "OFF"

        result = "🔴 Danger: Electrical fault detected."

        send_email(
            "🚨 VoltGuard AI DANGER Alert",
            f"""Electrical Fault Detected!

Voltage: {voltage} V
Current: {current} A
Temperature: {temperature} °C
Smoke: {smoke}

Power has been turned OFF.
Please check the system immediately.
"""
        )

        print("Calling send_whatsapp")

        send_whatsapp(
            f"""🚨 VoltGuard AI DANGER Alert

Electrical Fault Detected!

Voltage: {voltage} V
Current: {current} A
Temperature: {temperature} °C
Smoke: {smoke}

Power has been turned OFF.
Please check the system immediately.
"""
        )
        return jsonify({"response:result"})

    elif temp >= 50 or smoke >= 150:
        relay_state = "ON"

        result = "⚠️ Warning: High temperature detected."
        return jsonify({"response:result"})

    else:
        relay_state = "ON"
        result = "✅ Safe: All readings are normal."
        return jsonify({"response": result})

@app.route("/relay", methods=["GET"])
def get_relay_state():
    return jsonify({"relay": relay_state})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
