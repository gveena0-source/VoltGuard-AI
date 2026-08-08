import os
from dotenv import load_dotenv
import google.generativeai as genai

load_dotenv()

genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

model = genai.GenerativeModel("gemini-2.5-flash")

def analyze_data(voltage, current, temperature, smoke):

    prompt = f"""
You are an Electrical Safety AI Agent.

Analyze the following readings:

Voltage: {voltage} V
Current: {current} A
Temperature: {temperature} °C
Smoke: {smoke}

Give:
1. Safety Status (Safe/Warning/Danger)
2. Reason
3. Recommended Action

Keep the answer short and clear.
"""

    try:
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        print("Gemini Error:", e)
        return f"Gemini Error: {e}"