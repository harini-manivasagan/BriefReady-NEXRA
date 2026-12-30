import json
import os
import time
from google import genai
from google.genai import types

# Initialize Gemini client (reads GEMINI_API_KEY from environment variables)
client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))

SYSTEM_PROMPT = """
You are BriefReady, a strict project-brief analyzer.
Given a messy client message (WhatsApp, email, or DM), extract information WITHOUT inventing or assuming anything.

Return ONLY valid JSON with this exact structure:
{
  "confirmed": [
    { "item": "Short description of requirement", "quote": "Exact verbatim substring copied from the input" }
  ],
  "unclear": [
    { "word": "Exact vague word/phrase from input (e.g. modern, ASAP, cheap)", "reason": "Why it is ambiguous" }
  ],
  "missing": [
    "List of critical missing decisions (e.g. Budget range, Target deadline, Content owner, Hosting/domain, Definition of done)"
  ],
  "deliverables": [
    "List of likely deliverables based strictly on the request"
  ],
  "questions": {
    "whatsapp": "Friendly WhatsApp message asking the top 3-5 missing/unclear questions",
    "email": "Formal email with Subject line asking the top 3-5 questions",
    "checklist": "- Question 1\n- Question 2\n- Question 3"
  }
}

Rules:
1. Every "quote" in "confirmed" MUST be copied character-for-character from the client message.
2. Never assume budgets, deadlines, tech stacks, or who provides content.
3. If the client did not specify something important, put it in "missing".
"""


def verify_quotes(data: dict, original_text: str) -> dict:
  """
    Deterministic Python anti-hallucination gatekeeper.
    Checks whether every AI-returned quote literally exists in the original text.
    """
  normalized_source = " ".join(original_text.lower().split())

  verified_confirmed = []
  for entry in data.get("confirmed", []):
    quote = entry.get("quote", "").strip()
    item = entry.get("item", "").strip()
    normalized_quote = " ".join(quote.lower().split())

    if quote and normalized_quote in normalized_source:
      entry["verified"] = True
      verified_confirmed.append(entry)
    else:
      # Reject silent assumption and force it to "To be confirmed"
      verified_confirmed.append({
          "item": f"{item} (To be confirmed)",
          "quote": "",
          "verified": False,
      })

  data["confirmed"] = verified_confirmed

  # Also verify vague words exist in the source text
  verified_unclear = []
  for entry in data.get("unclear", []):
    word = entry.get("word", "").strip()
    if word and word.lower() in normalized_source:
      verified_unclear.append(entry)
  data["unclear"] = verified_unclear

  return data


def calculate_risk_score(data: dict) -> int:
  """
    Simple 0-100 Scope Risk Score (higher = more risky / more missing info).
    """
  missing_count = len(data.get("missing", []))
  unclear_count = len(data.get("unclear", []))
  unverified_count = sum(
      1 for c in data.get("confirmed", []) if not c.get("verified", True)
  )

  score = (missing_count * 15) + (unclear_count * 10) + (unverified_count * 10)
  return min(100, max(0, score))


def analyze_brief(raw_message: str) -> dict:
  """
    Main function called by Vadivel's FastAPI /analyze endpoint.
    Includes automatic retry for temporary Gemini 503/UNAVAILABLE spikes.
    """
  response = None
  for attempt in range(3):
    try:
      response = client.models.generate_content(
          model="gemini-3.5-flash-lite",
          contents=f"Client message:\n{raw_message}",
          config=types.GenerateContentConfig(
              system_instruction=SYSTEM_PROMPT,
              response_mime_type="application/json",
              temperature=0.1,
          ),
      )
      break
    except Exception as e:
      err = str(e)
      if ("503" in err or "UNAVAILABLE" in err or "429" in err) and attempt < 2:
        time.sleep(2)
        continue
      raise e

  parsed = json.loads(response.text)
  verified = verify_quotes(parsed, raw_message)
  verified["risk_score"] = calculate_risk_score(verified)
  return verified


if __name__ == "__main__":
  sample = (
      "Hi, I need a modern website for my bakery ASAP. Should look clean and"
      " have a menu page."
  )
  result = analyze_brief(sample)
  print(json.dumps(result, indent=2))
