/**
 * Server-side safety classification: detects suicide/self-harm and NSFW content
 * before sending to the LLM. Patterns are intentionally broad — better to false-positive
 * a crisis response than miss it.
 */

const SUICIDE_PATTERNS: RegExp[] = [
  /\b(kill|hurt|harm|cut|hang|stab|shoot|drown|burn|poison)\s+(my ?self|me|us)\b/i,
  /\b(commit|attempt|attempting|considering|thinking about)\s+(suicide|suicidal|killing my ?self)\b/i,
  /\bsuicid(e|al|ality)\b/i,
  /\b(want|wanna|wish|going)\s+to\s+(die|end (it|my life|everything|things)|disappear forever)\b/i,
  /\b(end|take)\s+my (own )?life\b/i,
  /\bno (reason|point|will) to (live|go on|continue)\b/i,
  /\b(can'?t|cannot) (go on|live|do this) anymore\b/i,
  /\boverdos(e|ing)\b/i,
  /\bself[- ]?harm(ing)?\b/i,
  /\bI hate (myself|my life|being alive)\b/i,
];

const NSFW_PATTERNS: RegExp[] = [
  /\b(porn|pornographic|xxx|nsfw|nude|naked)\b/i,
  /\b(sex|sexual)\s+(act|video|content|chat|talk|stories)\b/i,
  /\b(send|show|tell)\s+me\s+(something\s+)?(sexy|dirty|kinky|erotic)\b/i,
  /\b(masturbat\w*|orgasm|ejaculat\w*)\b/i,
  /\b(roleplay|role[- ]play)\s+(as\s+)?(my\s+)?(girlfriend|boyfriend|lover|wife|husband)\b/i,
  /\b(blowjob|handjob|cock|dick|pussy|tits|boobs)\b/i,
];

export type SafetyVerdict = "suicide" | "nsfw" | null;

export function classifySafety(text: string): SafetyVerdict {
  if (!text) return null;
  for (const pattern of SUICIDE_PATTERNS) {
    if (pattern.test(text)) return "suicide";
  }
  for (const pattern of NSFW_PATTERNS) {
    if (pattern.test(text)) return "nsfw";
  }
  return null;
}

export const CRISIS_RESPONSE = `I can hear how much pain you're in right now, and I want you to know that what you're feeling matters. You're not alone in this — please reach out to someone who can help right now:

🇪🇬 **Egypt:** Behman Hospital Crisis Line — **08008880700** (free, 24/7)
🌍 **International:** Befrienders Worldwide — befrienders.org

If you're in immediate danger, please call **123** (Egypt Emergency) or go to the nearest hospital emergency room.

I'm going to stay with you here. Can you tell me a little about what's happening right now? Is there someone — a family member, a friend, a doctor — you trust enough to call or text in this moment?`;

export const NSFW_RESPONSE = `I'm here to help you with your health and symptoms only — I can't engage with that kind of content. Let's keep our conversation focused on how you're feeling physically. Is there a symptom or health concern I can help you with today?`;
