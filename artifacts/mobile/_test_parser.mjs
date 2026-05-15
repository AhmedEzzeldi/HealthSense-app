import { parseSymptoms } from "./services/symptomParser.ts";
const cases = [
  ["📎 I attached an X-ray.pdf", []],
  ["🖼️ I attached an image: scan.jpg", []],
  ["📄 report.pdf", []],
  ["📎 I attached an image\nAlso I have a headache and back pain", ["Headache","Back Pain"]],
  ["🎤 I have severe stomach pain since yesterday", ["Abdominal Pain"]],
  ["my throat is sore and I keep coughing", ["Sore Throat","Cough"]],
  ["hello there", []],
  ["Hi 📎 attached", []],
  ["", []],
];
let pass=0,fail=0;
for (const [text, exp] of cases) {
  const got = parseSymptoms(text);
  const ok = JSON.stringify(got.sort()) === JSON.stringify([...exp].sort());
  console.log((ok ? "PASS" : "FAIL"), JSON.stringify(text).padEnd(60), "->", JSON.stringify(got), ok ? "" : "  expected " + JSON.stringify(exp));
  ok ? pass++ : fail++;
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
