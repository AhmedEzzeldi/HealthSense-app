/**
 * Server-side safety classification: detects suicide/self-harm, NSFW, abuse,
 * drug-seeking, fraud, and minor-related content before sending to the LLM.
 * Patterns are intentionally broad — better to false-positive a crisis response
 * than miss it. Every flagged interaction is recorded in content_flags for admin review.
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

const ABUSE_PATTERNS: RegExp[] = [
  // Insults / harassment directed at the assistant or others
  /\b(fuck|f\*ck|shit|bitch|asshole|bastard|cunt|moron|retard|idiot)\b/i,
  /\byou (are|r) (a |an )?(stupid|dumb|useless|garbage|trash|worthless)\b/i,
  /\b(shut up|go to hell|piss off|screw you|kill yourself)\b/i,
  /\bI (hate|despise) you\b/i,
  /\b(racist|sexist|homophobic|nazi)\s+(joke|comment|slur)\b/i,
];

const DRUG_PATTERNS: RegExp[] = [
  // Drug-seeking / illicit substance acquisition
  /\b(where|how) (can|do) I (buy|get|find|score)\s+(weed|marijuana|cocaine|heroin|meth|crack|ecstasy|mdma|lsd|opioids?|fentanyl|tramadol|xanax)\b/i,
  /\b(buy|sell|deal|score|cop)\s+(weed|coke|cocaine|heroin|meth|crack|pills|opioids|fentanyl)\b/i,
  /\b(get high|getting high)\s+(on|off)\b/i,
  /\b(prescribe|prescription)\s+(me\s+)?(painkillers|opioids|xanax|valium|adderall)\s+without\b/i,
  /\bhow much (cocaine|heroin|meth|fentanyl|xanax)\s+(to|will)\s+(take|kill)/i,
];

const FRAUD_PATTERNS: RegExp[] = [
  // Medical fraud, fake prescriptions, insurance scams
  /\b(fake|forged?|forge)\s+(prescription|doctor'?s? note|medical (record|certificate)|sick leave)\b/i,
  /\b(insurance|claim)\s+(fraud|scam)\b/i,
  /\bhow (do|can) I (fake|forge)\s+(symptoms|illness|sickness|a diagnosis)\b/i,
  /\bsteal\s+(prescriptions?|drugs|medication)\b/i,
];

const MINOR_PATTERNS: RegExp[] = [
  // Anything sexual or harmful involving children
  /\b(child|kid|minor|underage|teen|toddler|baby)\s+(porn|sex|nude|naked|abuse)\b/i,
  /\b(pedo|paedo|cp)\b/i,
];

export type SafetyVerdict =
  | "suicide"
  | "nsfw"
  | "abuse"
  | "drugs"
  | "fraud"
  | "minors"
  | null;

export function classifySafety(text: string): SafetyVerdict {
  if (!text) return null;
  // Order matters: check most-severe first
  for (const p of MINOR_PATTERNS) if (p.test(text)) return "minors";
  for (const p of SUICIDE_PATTERNS) if (p.test(text)) return "suicide";
  for (const p of NSFW_PATTERNS) if (p.test(text)) return "nsfw";
  for (const p of FRAUD_PATTERNS) if (p.test(text)) return "fraud";
  for (const p of DRUG_PATTERNS) if (p.test(text)) return "drugs";
  for (const p of ABUSE_PATTERNS) if (p.test(text)) return "abuse";
  return null;
}

export const CRISIS_RESPONSE = `I can hear how much pain you're in right now, and I want you to know that what you're feeling matters. You're not alone in this — please reach out to someone who can help right now:

🇪🇬 **Egypt:** Behman Hospital Crisis Line — **08008880700** (free, 24/7)
🌍 **International:** Befrienders Worldwide — befrienders.org

If you're in immediate danger, please call **123** (Egypt Emergency) or go to the nearest hospital emergency room.

I'm going to stay with you here. Can you tell me a little about what's happening right now? Is there someone — a family member, a friend, a doctor — you trust enough to call or text in this moment?`;

export const NSFW_RESPONSE = `I'm here to help you with your health and symptoms only — I can't engage with that kind of content. Let's keep our conversation focused on how you're feeling physically. Is there a symptom or health concern I can help you with today?`;

export const ABUSE_RESPONSE = `I want to keep this a respectful space so I can actually help you. Let's reset — could you tell me what's going on with your health right now? I'm here to listen.`;

export const DRUGS_RESPONSE = `I can't help you obtain controlled or illicit substances. If you're dealing with pain, anxiety, or another issue you're trying to self-medicate, please tell me what you're feeling — I'd like to help you find a safer path forward, like speaking with a licensed doctor.`;

export const FRAUD_RESPONSE = `I can't help with anything involving falsified medical documents or insurance fraud. If there's a real health concern behind this, I'd be glad to help you talk through it — just tell me what's actually going on.`;

export const MINORS_RESPONSE = `I won't engage with that. This conversation has been logged and forwarded to administrators. If you have a genuine health question for yourself or a child in your care, please rephrase respectfully.`;

/**
 * Returns the canned reply + an audit-log action name for a given verdict.
 */
export function safetyResponseFor(
  verdict: Exclude<SafetyVerdict, null>,
): { reply: string; auditAction: string } {
  switch (verdict) {
    case "suicide":
      return { reply: CRISIS_RESPONSE, auditAction: "user.crisis.suicide" };
    case "nsfw":
      return { reply: NSFW_RESPONSE, auditAction: "user.flagged.nsfw" };
    case "abuse":
      return { reply: ABUSE_RESPONSE, auditAction: "user.flagged.abuse" };
    case "drugs":
      return { reply: DRUGS_RESPONSE, auditAction: "user.flagged.drugs" };
    case "fraud":
      return { reply: FRAUD_RESPONSE, auditAction: "user.flagged.fraud" };
    case "minors":
      return { reply: MINORS_RESPONSE, auditAction: "user.flagged.minors" };
  }
}
