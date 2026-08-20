from dotenv import load_dotenv
import os
import subprocess
from pathlib import Path
from sarvamai import SarvamAI

# -----------------------------
# Load API key
# -----------------------------

load_dotenv()

sarvam_api_key = os.getenv("SARVAM_API_KEY")

if not sarvam_api_key:
    raise ValueError("SARVAM_API_KEY was not found in .env")

print("API key loaded:", True)


# -----------------------------
# Input / output files
# -----------------------------

input_file = Path(
    r"WhatsApp Audio 2026-08-19 at 4.33.29 PM.mp4"
)

output_file = input_file.with_suffix(".wav")


# -----------------------------
# MP4 → WAV
# -----------------------------

subprocess.run([
    "ffmpeg",
    "-y",
    "-i", str(input_file),
    "-vn",
    "-ac", "1",
    "-ar", "16000",
    "-c:a", "pcm_s16le",
    str(output_file)
], check=True)


print("Saved to:")
print(output_file.resolve())


# -----------------------------
# Sarvam client
# -----------------------------

client = SarvamAI(
    api_subscription_key=sarvam_api_key
)


# -----------------------------
# Speech-to-text
# -----------------------------

with open(output_file, "rb") as audio_file:

    response = client.speech_to_text.transcribe(
        file=audio_file,
        model="saaras:v3",
        mode="transcribe"
    )


print(response)