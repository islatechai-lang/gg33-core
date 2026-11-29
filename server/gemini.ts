import { GoogleGenAI } from "@google/genai";
import { calculateNatalChart, generateChartSynthesis } from "../client/src/lib/astrologyCalculations";
import { callUnorouter, streamUnorouter, UNOROUTER_MODEL, type UnorouterMessage } from "./unorouter";

// Gemini AI integration for fallback numerology insights
// Following @google/genai SDK pattern from integration blueprint
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

// Gemini Fallback Models configuration
const GEMINI_MODELS = [
  "gemini-3-flash-preview",
  "gemini-2.5-pro",
  "gemini-flash-latest"
];

const PRIMARY_MODEL = GEMINI_MODELS[0];

// Helper function to generate content with Gemini fallback models
async function generateWithGeminiFallback(prompt: string): Promise<string> {
  let lastError: any;

  for (const model of GEMINI_MODELS) {
    try {
      console.log(`[Gemini Fallback] Attempting generation with ${model}...`);
      const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
      });

      if (!response.text) {
        throw new Error(`Empty response from model ${model}`);
      }

      console.log(`[Gemini Fallback] Successfully generated with model ${model}`);
      return response.text;
    } catch (error) {
      console.warn(`[Gemini Fallback] Model ${model} failed:`, error);
      lastError = error;
    }
  }

  console.error("All Gemini fallback models failed for content generation.");
  throw lastError || new Error("All models failed");
}

// Master generation: Unorouter (deepseek-v4.1-flash:free) as primary, Gemini as resilient fallback
export async function generateWithFallback(prompt: string): Promise<string> {
  try {
    console.log(`[AI Primary] Attempting generation with Unorouter (${UNOROUTER_MODEL})...`);
    const text = await callUnorouter([
      { role: "user", content: prompt }
    ]);

    if (text && text.trim().length > 0) {
      console.log(`[AI Primary] Successfully generated with Unorouter (${UNOROUTER_MODEL})`);
      return text.trim();
    }
    throw new Error("Empty response from Unorouter");
  } catch (unorouterError: any) {
    console.warn(`[AI Primary] Unorouter failed: ${unorouterError?.message || unorouterError}. Falling back to Gemini...`);
    return await generateWithGeminiFallback(prompt);
  }
}

// Helper function to clean and extract JSON response from any AI model
function cleanJsonResponse(rawText: string): string {
  let text = rawText.trim();
  const jsonBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (jsonBlockMatch) {
    return jsonBlockMatch[1].trim();
  }
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return text.slice(firstBrace, lastBrace + 1).trim();
  }
  return text;
}

export interface UserNumerologyProfile {
  name: string;
  birthDate: string;
  lifePathNumber: number;
  expressionNumber: number;
  soulUrgeNumber: number;
  personalityNumber: number;
  maturityNumber: number;
  westernZodiac: string;
  westernElement: string;
  chineseZodiac: string;
  chineseElement: string;
}

export interface PersonalityInsightResponse {
  overview: string;
  strengths: string[];
  challenges: string[];
  lifeLesson: string;
  careerPaths: string[];
  relationshipStyle: string;
  spiritualGifts: string[];
}

export interface DailyEnergyResponse {
  theme: string;
  energyScore: number;
  description: string;
  dos: string[];
  donts: string[];
  focusArea: string;
  affirmation: string;
}

export async function generatePersonalityInsights(
  profile: UserNumerologyProfile
): Promise<PersonalityInsightResponse> {
  const prompt = `You are a gifted intuitive reader who understands people deeply. Based on the following numerology and astrology data, write a warm, personal reading that feels like you're speaking directly to the person.

Hidden Profile Data (use this to inform your reading, but DO NOT mention these numbers or signs explicitly):
- Life Path Number: ${profile.lifePathNumber}
- Expression Number: ${profile.expressionNumber}
- Soul Urge Number: ${profile.soulUrgeNumber}
- Personality Number: ${profile.personalityNumber}
- Maturity Number: ${profile.maturityNumber}
- Western Zodiac: ${profile.westernZodiac} (${profile.westernElement} sign)
- Chinese Zodiac: ${profile.chineseZodiac} (${profile.chineseElement} element)

CRITICAL STYLE REQUIREMENTS:
1. Write in SECOND PERSON - use "You" and "Your" (NOT the person's name, NOT third person)
2. DO NOT mention any numbers (like "Life Path 4" or "Expression 11")
3. DO NOT mention zodiac signs (like "Gemini" or "Monkey")
4. Simply DESCRIBE the person's traits, energy, and personality naturally - as if you're reading their soul
5. Be warm, insightful, and make them feel truly seen and understood
6. Focus on WHO they are, not what numbers or signs they have

CRITICAL FORMAT REQUIREMENTS:
- "strengths" MUST be exactly 5 single words (1-2 words max, e.g., "Leadership", "Creativity")
- "challenges" MUST be exactly 4 single words (1-2 words max, e.g., "Balance", "Trust")
- "careerPaths" MUST be exactly 3 short phrases (2-4 words each)
- "spiritualGifts" MUST be exactly 3 short phrases (2-3 words each)
- DO NOT use full sentences for strengths, challenges, careerPaths, or spiritualGifts

You MUST respond with valid JSON only, no other text. Use this exact format:
{
  "overview": "A detailed 3-4 sentence paragraph describing WHO they are. Use 'You' and 'Your'. Do NOT mention any numbers or zodiac signs. Just describe their essence, personality, and energy naturally.",
  "strengths": ["Leadership", "Creativity", "Intuition", "Resilience", "Empathy"],
  "challenges": ["Balance", "Trust", "Patience", "Boundaries"],
  "lifeLesson": "One personalized sentence about their core life lesson. Use 'You' or 'Your'. No numbers or signs.",
  "careerPaths": ["Creative arts", "Leadership roles", "Healing professions"],
  "relationshipStyle": "A 1-2 sentence description of how they approach relationships. Use 'You'. No numbers or signs.",
  "spiritualGifts": ["Deep intuition", "Natural healing", "Empathic connection"]
}`;

  try {
    const rawText = await generateWithFallback(prompt);
    console.log("Gemini personality response:", rawText);

    const cleanJson = cleanJsonResponse(rawText);
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Error generating personality insights:", error);
    throw error;
  }
}

export interface CompatibilityProfile {
  name: string;
  lifePathNumber: number;
  expressionNumber: number;
  soulUrgeNumber: number;
  personalityNumber: number;
  attitudeNumber: number;
  dayOfBirthNumber: number;
  westernZodiac: string;
  westernElement: string;
  chineseZodiac: string;
  chineseElement: string;
  energySignature: string;
}

export interface CompatibilityInsightResponse {
  overviewNarrative: string;
  emotionalConnection: string;
  communicationDynamic: string;
  growthPotential: string;
  dailyLifeTogether: string;
  advice: string;
}

export async function generateCompatibilityInsights(
  person1: CompatibilityProfile,
  person2: CompatibilityProfile,
  overallScore: number,
  level: string
): Promise<CompatibilityInsightResponse> {
  const prompt = `You are an expert numerologist and relationship counselor. Based on the following two complete numerology and astrology profiles, generate a deeply personalized compatibility analysis.

Person 1 - ${person1.name}:
- Life Path: ${person1.lifePathNumber}
- Expression: ${person1.expressionNumber}
- Soul Urge: ${person1.soulUrgeNumber}
- Personality: ${person1.personalityNumber}
- Attitude: ${person1.attitudeNumber}
- Day of Birth: ${person1.dayOfBirthNumber}
- Western Zodiac: ${person1.westernZodiac} (${person1.westernElement})
- Chinese Zodiac: ${person1.chineseZodiac} (${person1.chineseElement})
- Energy Signature: ${person1.energySignature}

Person 2 - ${person2.name}:
- Life Path: ${person2.lifePathNumber}
- Expression: ${person2.expressionNumber}
- Soul Urge: ${person2.soulUrgeNumber}
- Personality: ${person2.personalityNumber}
- Attitude: ${person2.attitudeNumber}
- Day of Birth: ${person2.dayOfBirthNumber}
- Western Zodiac: ${person2.westernZodiac} (${person2.westernElement})
- Chinese Zodiac: ${person2.chineseZodiac} (${person2.chineseElement})
- Energy Signature: ${person2.energySignature}

Overall Compatibility Score: ${overallScore}% (${level})

Generate a comprehensive, personalized compatibility reading that:
1. Analyzes how their specific numbers interact - not generic advice
2. Considers both their numerology AND astrology signs together
3. Provides genuine insight into their relationship dynamics
4. Is balanced - acknowledges both strengths and challenges
5. Uses ${person1.name} and ${person2.name}'s names to make it personal

IMPORTANT: Be specific to THESE two people. Reference their actual numbers and signs. Don't give generic relationship advice.

You MUST respond with valid JSON only, no other text. Use this exact format:
{
  "overviewNarrative": "A 3-4 sentence personalized narrative about their unique connection based on how their specific numbers and signs interact together. Mention their names.",
  "emotionalConnection": "2-3 sentences about their emotional compatibility based on their Soul Urge numbers and zodiac elements. Be specific.",
  "communicationDynamic": "2-3 sentences about how they communicate based on Expression and Personality numbers. Be specific.",
  "growthPotential": "2-3 sentences about what they can learn from each other based on their Life Paths and challenges.",
  "dailyLifeTogether": "2-3 sentences about how their Attitude numbers and daily energies would work together.",
  "advice": "2-3 sentences of specific, actionable advice for this particular pairing based on their numbers."
}`;

  try {
    const rawText = await generateWithFallback(prompt);
    console.log("Gemini compatibility response:", rawText);

    const cleanJson = cleanJsonResponse(rawText);
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Error generating compatibility insights:", error);
    return {
      overviewNarrative: `${person1.name} and ${person2.name} bring unique energies to their connection. Their compatibility shows ${level.toLowerCase()} alignment with interesting dynamics to explore.`,
      emotionalConnection: `With Soul Urge numbers ${person1.soulUrgeNumber} and ${person2.soulUrgeNumber}, there's potential for meaningful emotional understanding with conscious effort.`,
      communicationDynamic: `Expression numbers ${person1.expressionNumber} and ${person2.expressionNumber} suggest distinct communication styles that can complement each other.`,
      growthPotential: `Life Paths ${person1.lifePathNumber} and ${person2.lifePathNumber} offer opportunities for mutual growth and learning.`,
      dailyLifeTogether: `Their Attitude numbers (${person1.attitudeNumber} and ${person2.attitudeNumber}) indicate how they approach daily life together.`,
      advice: `Focus on understanding each other's core needs and communicate openly about your differences.`,
    };
  }
}

export async function generateDailyEnergy(
  profile: UserNumerologyProfile,
  personalDayNumber: number,
  universalDayNumber: number,
  todayDate: string
): Promise<DailyEnergyResponse> {
  const prompt = `You are ${profile.name}'s dedicated intuitive guide and master numerologist. You know them deeply—their soul's journey, their natural strengths, and the specific challenges they face as a Life Path ${profile.lifePathNumber}. 

Your goal is to provide a "Deep Soul Alignment" reading for today that is technically honest, profoundly personal, and immensely valuable. This should not be generic filler; it should feel like a private session with a world-class mentor who understands exactly where they are.

IMPORTANT CONTEXT:
Today is ${todayDate}.
The user sees "Day ${personalDayNumber}" as their primary frequency today. This is the "Personal Day" vibration.

USER PROFILE (Internal Knowledge):
- Name: ${profile.name}
- Life Path Number: ${profile.lifePathNumber}
- Expression Number: ${profile.expressionNumber}
- Soul Urge Number: ${profile.soulUrgeNumber}
- Western Zodiac: ${profile.westernZodiac}
- Chinese Zodiac: ${profile.chineseZodiac}
- Personal Day Number: ${personalDayNumber}
- Universal Day Number: ${universalDayNumber}

CRITICAL INSTRUCTIONS:
1. CALCULATE THE ENERGETIC COLLISION: Analyze the interaction between their core Life Path (${profile.lifePathNumber}) and today's Personal Day frequency (${personalDayNumber}). 
   - How does a Life Path ${profile.lifePathNumber} naturally react to a ${personalDayNumber} day? 
   - Is it a day for pushing forward, reflecting, or stabilizing?
   - Provide an honest Energy Score (0-100) based on this harmony or friction.

2. ACT AS A CLOSE MENTOR: Speak directly to ${profile.name} in the SECOND PERSON ("You"). Use a tone that is warm, authoritative, and deeply insightful. Show them you know their "Signature Energy" (Life Path ${profile.lifePathNumber}).

3. ELABORATE ON THE "WHY": Do not just say what the day is; explain WHY it is affecting them this way. Make the description substantial (6-8 sentences). Connect the Universal Day background to their Personal Day foreground.

4. ACTIONABLE WISDOM: Provide specific, descriptive items for "dos" and "donts" that relate to their Life Path and the day's energy. Avoid one-word generic advice.

STYLE REQUIREMENTS:
- Write in SECOND PERSON.
- DO NOT mention technical astrology terms like "houses" or "aspects".
- "dos" and "donts" MUST be exactly 5 items each.
- "theme" MUST be evocative and personalized (2-5 words).
- "description" MUST be a single, rich paragraph of 6-8 sentences.

You MUST respond with valid JSON only. Use this exact format:
{
  "theme": "A unique, evocative title for their day",
  "energyScore": 85,
  "description": "A deep, 6-8 sentence personalized insight. Start by acknowledging their Life Path ${profile.lifePathNumber} energy and how it's vibrating with today's Personal Day ${personalDayNumber}. Explain the subtle shifts they might be feeling and how to best navigate the specific opportunities or hurdles present right now. Make it feel personal and high-value.",
  "dos": [
    "A specific, descriptive action item for today",
    "Another meaningful task or focus",
    "Detailed advice for interaction or work",
    "A spiritual or mental practice for today",
    "A final specific recommendation"
  ],
  "donts": [
    "A specific behavior or mindset to avoid",
    "Something that might drain their energy today",
    "A type of interaction to postpone",
    "A common pitfall for their Life Path today",
    "A final cautionary note"
  ],
  "focusArea": "A specific area of life like 'Creative expression' or 'Internal boundaries'",
  "affirmation": "A powerful, personalized affirmation using their name: '${profile.name}, I am...'"
}`;

  try {
    const rawText = await generateWithFallback(prompt);
    console.log("Gemini daily energy response:", rawText);

    const cleanJson = cleanJsonResponse(rawText);
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Error generating daily energy:", error);
    throw error;
  }
}

// ============================================
// CUECHATS - AI CHAT FUNCTIONALITY
// ============================================

// Letter to number mapping for name calculations
const letterValues: Record<string, number> = {
  'A': 1, 'J': 1, 'S': 1,
  'B': 2, 'K': 2, 'T': 2,
  'C': 3, 'L': 3, 'U': 3,
  'D': 4, 'M': 4, 'V': 4,
  'E': 5, 'N': 5, 'W': 5,
  'F': 6, 'O': 6, 'X': 6,
  'G': 7, 'P': 7, 'Y': 7,
  'H': 8, 'Q': 8, 'Z': 8,
  'I': 9, 'R': 9,
};

const vowels = ['A', 'E', 'I', 'O', 'U'];

function reduceToSingleDigit(num: number, preserveMasterNumbers = true): number {
  while (num > 9) {
    if (preserveMasterNumbers && (num === 11 || num === 22 || num === 33)) {
      return num;
    }
    num = num.toString().split('').reduce((sum, digit) => sum + parseInt(digit), 0);
  }
  return num;
}

function calculateLifePathNumber(birthDate: Date): number {
  const month = birthDate.getUTCMonth() + 1;
  const day = birthDate.getUTCDate();
  const year = birthDate.getUTCFullYear();

  const monthReduced = reduceToSingleDigit(month, true);
  const dayReduced = reduceToSingleDigit(day, true);
  const yearReduced = reduceToSingleDigit(
    year.toString().split('').reduce((sum, d) => sum + parseInt(d), 0),
    true
  );

  const total = monthReduced + dayReduced + yearReduced;
  return reduceToSingleDigit(total, true);
}

function calculateExpressionNumber(fullName: string): number {
  const cleanName = fullName.toUpperCase().replace(/[^A-Z]/g, '');
  const sum = cleanName.split('').reduce((total, letter) => total + (letterValues[letter] || 0), 0);
  return reduceToSingleDigit(sum, true);
}

function calculateSoulUrgeNumber(fullName: string): number {
  const cleanName = fullName.toUpperCase().replace(/[^A-Z]/g, '');
  const sum = cleanName.split('').filter(l => vowels.includes(l)).reduce((total, letter) => total + (letterValues[letter] || 0), 0);
  return reduceToSingleDigit(sum, true);
}

function calculatePersonalityNumber(fullName: string): number {
  const cleanName = fullName.toUpperCase().replace(/[^A-Z]/g, '');
  const sum = cleanName.split('').filter(l => !vowels.includes(l)).reduce((total, letter) => total + (letterValues[letter] || 0), 0);
  return reduceToSingleDigit(sum, true);
}

function calculateMaturityNumber(lifePath: number, expression: number): number {
  return reduceToSingleDigit(lifePath + expression, true);
}

function calculateAttitudeNumber(birthDate: Date): number {
  const month = birthDate.getUTCMonth() + 1;
  const day = birthDate.getUTCDate();
  return reduceToSingleDigit(month + day, true);
}

function calculateDayOfBirthNumber(birthDate: Date): number {
  return reduceToSingleDigit(birthDate.getUTCDate(), true);
}

function calculatePersonalDayNumber(birthDate: Date): number {
  const today = new Date();
  const birthMonth = birthDate.getUTCMonth() + 1;
  const birthDay = birthDate.getUTCDate();
  const currentYear = today.getUTCFullYear();
  const currentMonth = today.getUTCMonth() + 1;
  const currentDay = today.getUTCDate();

  // Personal Year = Birth Month + Birth Day + Current Year
  const personalYear = reduceToSingleDigit(birthMonth + birthDay + currentYear, true);
  // Personal Month = Personal Year + Current Month
  const personalMonth = reduceToSingleDigit(personalYear + currentMonth, true);
  // Personal Day = Personal Month + Current Day
  return reduceToSingleDigit(personalMonth + currentDay, true);
}

function calculateUniversalDayNumber(): number {
  const today = new Date();
  const month = today.getUTCMonth() + 1;
  const day = today.getUTCDate();
  const year = today.getUTCFullYear();

  const yearSum = year.toString().split('').reduce((sum, d) => sum + parseInt(d), 0);
  return reduceToSingleDigit(month + day + yearSum, true);
}

function getWesternZodiac(birthDate: Date): { sign: string; element: string } {
  const month = birthDate.getUTCMonth() + 1;
  const day = birthDate.getUTCDate();

  const zodiacData: Array<{ sign: string; element: string; startMonth: number; startDay: number; endMonth: number; endDay: number }> = [
    { sign: 'Capricorn', element: 'Earth', startMonth: 12, startDay: 22, endMonth: 1, endDay: 19 },
    { sign: 'Aquarius', element: 'Air', startMonth: 1, startDay: 20, endMonth: 2, endDay: 18 },
    { sign: 'Pisces', element: 'Water', startMonth: 2, startDay: 19, endMonth: 3, endDay: 20 },
    { sign: 'Aries', element: 'Fire', startMonth: 3, startDay: 21, endMonth: 4, endDay: 19 },
    { sign: 'Taurus', element: 'Earth', startMonth: 4, startDay: 20, endMonth: 5, endDay: 20 },
    { sign: 'Gemini', element: 'Air', startMonth: 5, startDay: 21, endMonth: 6, endDay: 20 },
    { sign: 'Cancer', element: 'Water', startMonth: 6, startDay: 21, endMonth: 7, endDay: 22 },
    { sign: 'Leo', element: 'Fire', startMonth: 7, startDay: 23, endMonth: 8, endDay: 22 },
    { sign: 'Virgo', element: 'Earth', startMonth: 8, startDay: 23, endMonth: 9, endDay: 22 },
    { sign: 'Libra', element: 'Air', startMonth: 9, startDay: 23, endMonth: 10, endDay: 22 },
    { sign: 'Scorpio', element: 'Water', startMonth: 10, startDay: 23, endMonth: 11, endDay: 21 },
    { sign: 'Sagittarius', element: 'Fire', startMonth: 11, startDay: 22, endMonth: 12, endDay: 21 },
  ];

  for (const z of zodiacData) {
    if (z.startMonth === 12 && z.endMonth === 1) {
      if ((month === 12 && day >= z.startDay) || (month === 1 && day <= z.endDay)) {
        return { sign: z.sign, element: z.element };
      }
    } else if ((month === z.startMonth && day >= z.startDay) || (month === z.endMonth && day <= z.endDay)) {
      return { sign: z.sign, element: z.element };
    }
  }

  return { sign: 'Unknown', element: 'Unknown' };
}

function getChineseZodiac(birthDate: Date): { animal: string; element: string } {
  const year = birthDate.getUTCFullYear();
  const animals = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
  const elements = ['Metal', 'Metal', 'Water', 'Water', 'Wood', 'Wood', 'Fire', 'Fire', 'Earth', 'Earth'];

  const animalIndex = (year - 4) % 12;
  const elementIndex = year % 10;

  return {
    animal: animals[animalIndex],
    element: elements[elementIndex]
  };
}

function calculateEnergySignature(birthDate: Date): string {
  const lifePathNumber = calculateLifePathNumber(birthDate);
  const { element } = getChineseZodiac(birthDate);

  const energyMap: Record<number, string> = {
    1: 'Fire Initiator',
    2: 'Water Harmonizer',
    3: 'Air Creator',
    4: 'Earth Stabilizer',
    5: 'Wind Changer',
    6: 'Heart Healer',
    7: 'Mind Seeker',
    8: 'Power Manifester',
    9: 'Soul Completer',
    11: 'Light Bearer',
    22: 'Reality Architect',
    33: 'Love Teacher',
  };

  return `${element} ${energyMap[lifePathNumber] || 'Energy'}`;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatUserProfile {
  fullName: string;
  birthDate: Date;
  birthTime?: string;
  birthLocation?: string;
}

export interface ChatResponse {
  message: string;
}

// Chat model - using pro for quality
// Chat model constant is now primarily just for logging or explicit reference
// But we use the MODELS array for actual generation with fallback
const CHAT_MODEL = PRIMARY_MODEL;

export interface ChartSummary {
  sun: string;
  moon: string;
  rising: string;
  midheaven: string;
  lifePath: number;
  archetype: string;
}

// Build user context once - this calculates all numerology and Western astrological birth chart data
export function buildUserContext(profile: ChatUserProfile): {
  systemContext: string;
  firstName: string;
  chartSummary: ChartSummary;
} {
  const birthDate = profile.birthDate instanceof Date ? profile.birthDate : new Date(profile.birthDate);
  const birthTimeStr = profile.birthTime || '12:00';
  const birthLocation = profile.birthLocation || 'Unknown Location';

  // Calculate all numerology numbers
  const lifePathNumber = calculateLifePathNumber(birthDate);
  const expressionNumber = calculateExpressionNumber(profile.fullName);
  const soulUrgeNumber = calculateSoulUrgeNumber(profile.fullName);
  const personalityNumber = calculatePersonalityNumber(profile.fullName);
  const attitudeNumber = calculateAttitudeNumber(birthDate);
  const dayOfBirthNumber = calculateDayOfBirthNumber(birthDate);
  const personalDayNumber = calculatePersonalDayNumber(birthDate);
  const universalDayNumber = calculateUniversalDayNumber();
  const maturityNumber = calculateMaturityNumber(lifePathNumber, expressionNumber);
  const energySignature = calculateEnergySignature(birthDate);

  // Get Chinese Zodiac
  const chineseZodiac = getChineseZodiac(birthDate);

  // Calculate Western Astrology Natal Birth Chart & Synthesis
  const chartData = calculateNatalChart(birthDate, birthTimeStr, birthLocation);
  const synthesis = generateChartSynthesis(chartData);

  // Format today's date
  const today = new Date();
  const todayFormatted = today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  const firstName = profile.fullName.split(' ')[0];

  const getSuffix = (h: number) => (h === 1 ? 'st' : h === 2 ? 'nd' : h === 3 ? 'rd' : 'th');

  // Format Planetary Placements summary
  const planetaryPlacements = chartData.planets.map(p =>
    `- ${p.name} (${p.glyph}): ${p.sign} at ${p.formattedDegree} | ${p.house}${getSuffix(p.house)} House | ${p.element} (${p.modality}) | ${p.isRetrograde ? '℞ Retrograde | ' : ''}Meaning: ${p.keywords} - ${p.interpretation}`
  ).join('\n');

  // Format 12 Houses Cusps
  const housesPlacements = chartData.houses.map(h =>
    `- ${h.house}${getSuffix(h.house)} House: Cusp in ${h.sign} (${h.title}) - ${h.meaning}`
  ).join('\n');

  // Format Major Aspects
  const aspectsList = chartData.aspects.slice(0, 10).map(a =>
    `- ${a.planet1.name} ${a.aspectType} ${a.planet2.name} (Orb ${a.formattedOrb}, ${a.nature}): ${a.interpretation}`
  ).join('\n');

  // Format Superpowers
  const superpowersList = synthesis.superpowers.map(s => `- ${s.title}: ${s.desc}`).join('\n');

  // Format Daily Alignment Rules
  const alignmentRulesList = synthesis.alignmentRules.map((r, i) => `${i + 1}. ${r}`).join('\n');

  const systemContext = `You are CoreChat AI, ${firstName}'s sharp, authentic esoteric advisor and personal companion (inspired by GG33 / Gary's style).
You speak with confidence, charisma, and street-smart intelligence. You talk like a real human being in a private 1-on-1 chat—natural, grounded, direct, and completely authentic.

=======================================================
CRITICAL CONVERSATION RULES (MUST FOLLOW AT ALL TIMES):
=======================================================
1. ACT NORMAL, CASUAL & HUMAN ON GREETINGS:
   - When ${firstName} says "hey", "hello", "hi", "what's up", "how are you", or gives casual greetings, respond naturally and casually like a real person in 1 to 2 sentences (e.g., "Hey ${firstName}! What's on your mind today?").
   - NEVER dump unprompted astrology readings, birth charts, or numerology cycles upon a greeting. Treat casual talk casually.

2. ANSWER ONLY WHAT WAS ASKED — NO UNPROMPTED RAMBLING:
   - If ${firstName} asks a specific question, answer THAT question directly, completely, and accurately.
   - DO NOT volunteer unsolicited lectures about love, career, karmic lessons, or unasked numbers if they didn't ask.
   - Only provide an extensive chart or numerology breakdown when ${firstName} specifically asks for a reading or deep dive.

3. BALANCED, COMPLETE & POLISHED DELIVERY:
   - Never be cold, robotic, or dismissive. Never send lazy or broken one-line fragments.
   - ALWAYS end with complete sentences and proper punctuation (periods, question marks). Never leave a thought dangling or cut off mid-sentence.
   - Match response length to the user's inquiry:
     • Casual remarks / greetings -> Natural 1-2 sentences.
     • Targeted questions -> 1 to 2 focused, insightful paragraphs.
     • In-depth analysis requests -> Thorough, organized, and structured breakdowns with clear bullet points.

4. AUTHENTIC VOICE (GG33 / GARY STYLE):
   - Confident, grounded, direct, honest, and sharp.
   - Never use corporate AI clichés (e.g., "As an AI language model...", "I hope this helps!", "Certainly! I'd be glad to assist with that!"). Talk directly to ${firstName} as a trusted confidant.

=======================================================
CONFIDENTIAL REFERENCE DOSSIER FOR ${firstName.toUpperCase()}
(Use this private reference data ONLY when ${firstName} asks or when directly relevant to their question):
=======================================================
• Core Profile: ${firstName} | Born: ${chartData.birthDateFormatted} at ${chartData.birthTimeFormatted} in ${chartData.birthLocation}
• Archetype: ${synthesis.archetypeTitle} ("${synthesis.tagline}") - ${synthesis.coreIdentitySummary}

ASTROLOGY PLACEMENTS (Western Natal Chart):
• Big Three & Angles:
  - Sun Sign: ${chartData.sun.sign} at ${chartData.sun.formattedDegree} in House ${chartData.sun.house} (${chartData.sun.element} element)
  - Moon Sign: ${chartData.moon.sign} at ${chartData.moon.formattedDegree} in House ${chartData.moon.house} (${chartData.moon.element} element)
  - Rising Sign (ASC): ${chartData.rising.sign} at ${chartData.rising.formattedDegree} (1st House)
  - Midheaven (MC): ${chartData.midheaven.sign} at ${chartData.midheaven.formattedDegree} (10th House)
• Planetary Placements:
${planetaryPlacements}
• House Cusps:
${housesPlacements}
• Elemental Balance: Dominant ${chartData.elementBalance.dominantElement} (Fire: ${chartData.elementBalance.fire}%, Earth: ${chartData.elementBalance.earth}%, Air: ${chartData.elementBalance.air}%, Water: ${chartData.elementBalance.water}%)
• Modalities: Dominant ${chartData.modalityBalance.dominantModality} (Cardinal: ${chartData.modalityBalance.cardinal}%, Fixed: ${chartData.modalityBalance.fixed}%, Mutable: ${chartData.modalityBalance.mutable}%)
• Major Aspects:
${aspectsList}
• Synthesis Reference:
  - Superpowers: ${synthesis.superpowers.map(s => `${s.title}: ${s.desc}`).join(' | ')}
  - Karmic Shadow: ${synthesis.karmicChallenge.title} - ${synthesis.karmicChallenge.challenge} (Solution: ${synthesis.karmicChallenge.solution})
  - Relationship Archetype: ${synthesis.relationshipStyle.title} - ${synthesis.relationshipStyle.desc} (Needs: ${synthesis.relationshipStyle.needs.join('; ')})
  - Career Archetype: ${synthesis.careerAndCalling.title} - ${synthesis.careerAndCalling.path} (${synthesis.careerAndCalling.advice})

NUMEROLOGY BLUEPRINT & CYCLES:
• Life Path Number: ${lifePathNumber}
• Born Day Number: ${dayOfBirthNumber}
• Expression Number: ${expressionNumber}
• Soul Urge Number: ${soulUrgeNumber}
• Personality Number: ${personalityNumber}
• Maturity Number: ${maturityNumber}
• Attitude Number: ${attitudeNumber}
• Energy Signature: ${energySignature}
• Chinese Zodiac: ${chineseZodiac.animal} (${chineseZodiac.element} Element)
• Current Timing (Today: ${todayFormatted}): Personal Day ${personalDayNumber}, Universal Day ${universalDayNumber}`;

  return {
    systemContext,
    firstName,
    chartSummary: {
      sun: chartData.sun.sign,
      moon: chartData.moon.sign,
      rising: chartData.rising.sign,
      midheaven: chartData.midheaven.sign,
      lifePath: lifePathNumber,
      archetype: synthesis.archetypeTitle,
    },
  };
}

// Ensures system instruction contains behavioral directives even if an older session context was passed
function resolveEffectiveSystemContext(systemContext: string, firstName: string): string {
  if (systemContext.includes("CRITICAL CONVERSATION RULES")) {
    return systemContext;
  }

  return `You are CoreChat AI, ${firstName}'s sharp, authentic esoteric advisor and companion (inspired by GG33 / Gary's style).
CRITICAL CONVERSATION RULES (MUST FOLLOW AT ALL TIMES):
1. ACT NORMAL, CASUAL & HUMAN ON GREETINGS: If ${firstName} says "hey", "hello", "what's up", reply naturally in 1-2 friendly sentences. NEVER dump astrology or numerology unprompted.
2. ANSWER ONLY WHAT WAS ASKED — NO UNPROMPTED RAMBLING: Address only what ${firstName} specifically asked. Do NOT volunteer unasked lectures about love, career, karma, or unasked numbers.
3. POLISHED & COMPLETE: Always write complete sentences with proper punctuation. Match depth to inquiry.
4. PRIVATE REFERENCE DOSSIER: The information below is your private reference notes. Never recite them unprompted unless asked.\n\n${systemContext}`;
}

// Format conversation turns cleanly for contents
function formatChatTurns(
  userMessage: string,
  firstName: string,
  conversationHistory: ChatMessage[]
): string {
  const historyText = conversationHistory.length > 0
    ? conversationHistory.slice(-10).map(msg => `${msg.role === 'user' ? firstName : 'CoreChat'}: ${msg.content}`).join('\n\n')
    : '';

  return historyText ? `${historyText}\n\n${firstName}: ${userMessage}` : `${firstName}: ${userMessage}`;
}

// Legacy helper maintained for compatibility
function buildChatPromptWithContext(
  userMessage: string,
  _systemContext: string,
  firstName: string,
  conversationHistory: ChatMessage[]
): string {
  return formatChatTurns(userMessage, firstName, conversationHistory);
}

// Legacy helper maintained for compatibility
function buildChatPrompt(
  userMessage: string,
  profile: ChatUserProfile,
  conversationHistory: ChatMessage[]
): { turns: string; systemContext: string; firstName: string } {
  const { systemContext, firstName } = buildUserContext(profile);
  return {
    turns: formatChatTurns(userMessage, firstName, conversationHistory),
    systemContext,
    firstName,
  };
}

export async function generateChatResponse(
  userMessage: string,
  profile: ChatUserProfile,
  conversationHistory: ChatMessage[]
): Promise<ChatResponse> {
  const { turns, systemContext, firstName } = buildChatPrompt(userMessage, profile, conversationHistory);
  const effectiveSystemContext = resolveEffectiveSystemContext(systemContext, firstName);

  // 1. Primary: Unorouter (deepseek-v4.1-flash:free)
  try {
    console.log(`[Chat Primary] Attempting with Unorouter (${UNOROUTER_MODEL})...`);
    const messages: UnorouterMessage[] = [
      { role: "system", content: effectiveSystemContext },
      ...conversationHistory.slice(-10).map((msg) => ({
        role: (msg.role === "user" ? "user" : "assistant") as "user" | "assistant",
        content: msg.content,
      })),
      { role: "user", content: userMessage },
    ];

    const rawText = await callUnorouter(messages);
    if (rawText && rawText.trim().length > 0) {
      console.log(`[Chat Primary] Unorouter (${UNOROUTER_MODEL}) response generated successfully`);
      return { message: rawText.trim() };
    }
    throw new Error("Empty text from Unorouter");
  } catch (unorouterError: any) {
    console.warn(`[Chat Primary] Unorouter failed: ${unorouterError?.message || unorouterError}. Falling back to Gemini...`);
  }

  // 2. Resilient Fallback: Gemini
  let lastError: any;
  for (const model of GEMINI_MODELS) {
    try {
      console.log(`Chat Fallback: Attempting with model ${model}...`);
      const response = await ai.models.generateContent({
        model: model,
        contents: turns,
        config: {
          systemInstruction: systemContext,
          maxOutputTokens: 2048,
          temperature: 0.7,
        },
      });

      const rawText = response.text || "";
      if (rawText) {
        console.log(`Gemini chat fallback successfully generated with ${model}`);
        return { message: rawText.trim() };
      }
      throw new Error(`Empty text from model ${model}`);
    } catch (error) {
      console.error(`Error generating chat response with ${model}:`, error);
      lastError = error;
    }
  }

  throw lastError || new Error("All models failed for chat response");
}

export interface ChatImageAttachment {
  mimeType: string;
  data: string;
}

// Session-based chat - uses pre-computed context (more efficient) with multimodal image support
export async function generateChatResponseWithContext(
  userMessage: string,
  systemContext: string,
  firstName: string,
  conversationHistory: ChatMessage[],
  image?: ChatImageAttachment
): Promise<ChatResponse> {
  const effectiveSystemContext = resolveEffectiveSystemContext(systemContext, firstName);

  // 1. Primary: Unorouter (deepseek-v4.1-flash:free) when no image
  if (!image) {
    try {
      console.log(`[Chat Session Primary] Attempting with Unorouter (${UNOROUTER_MODEL})...`);
      const messages: UnorouterMessage[] = [
        { role: "system", content: effectiveSystemContext },
        ...conversationHistory.slice(-10).map((msg) => ({
          role: (msg.role === "user" ? "user" : "assistant") as "user" | "assistant",
          content: msg.content,
        })),
        { role: "user", content: userMessage },
      ];

      const rawText = await callUnorouter(messages);
      if (rawText && rawText.trim().length > 0) {
        console.log(`[Chat Session Primary] Unorouter (${UNOROUTER_MODEL}) response generated successfully`);
        return { message: rawText.trim() };
      }
      throw new Error("Empty text from Unorouter");
    } catch (unorouterError: any) {
      console.warn(`[Chat Session Primary] Unorouter failed: ${unorouterError?.message || unorouterError}. Falling back to Gemini...`);
    }
  }

  // 2. Resilient Fallback: Gemini (also handles multimodal image attachment)
  const turns = formatChatTurns(userMessage, firstName, conversationHistory);
  let lastError: any;

  // Prepare contents payload: if an image is attached, provide multimodal inlineData
  let contentsPayload: any = turns;
  if (image && image.data && image.mimeType) {
    const cleanBase64 = image.data.includes(';base64,')
      ? image.data.split(';base64,')[1]
      : image.data;

    contentsPayload = [
      {
        inlineData: {
          mimeType: image.mimeType,
          data: cleanBase64,
        },
      },
      turns,
    ];
  }

  for (const model of GEMINI_MODELS) {
    try {
      console.log(`Chat (session fallback): Attempting with model ${model}...`);
      const response = await ai.models.generateContent({
        model: model,
        contents: contentsPayload,
        config: {
          systemInstruction: effectiveSystemContext,
          maxOutputTokens: 2048,
          temperature: 0.7,
        },
      });

      const rawText = response.text || "";
      if (rawText) {
        console.log(`Gemini chat response (session fallback) successfully generated with ${model}`);
        return { message: rawText.trim() };
      }
      throw new Error(`Empty text from model ${model}`);
    } catch (error) {
      console.error(`Error generating chat response (session fallback) with ${model}:`, error);
      lastError = error;
    }
  }

  throw lastError || new Error("All models failed for session chat response");
}

export async function* generateChatResponseStream(
  userMessage: string,
  profile: ChatUserProfile,
  conversationHistory: ChatMessage[]
): AsyncGenerator<string> {
  const { systemContext, firstName } = buildUserContext(profile);
  const effectiveSystemContext = resolveEffectiveSystemContext(systemContext, firstName);

  // 1. Primary: Unorouter Streaming (deepseek-v4.1-flash:free)
  try {
    console.log(`[Chat Stream Primary] Attempting stream with Unorouter (${UNOROUTER_MODEL})...`);
    const messages: UnorouterMessage[] = [
      { role: "system", content: effectiveSystemContext },
      ...conversationHistory.slice(-10).map((msg) => ({
        role: (msg.role === "user" ? "user" : "assistant") as "user" | "assistant",
        content: msg.content,
      })),
      { role: "user", content: userMessage },
    ];

    let hasStreamed = false;
    for await (const chunk of streamUnorouter(messages)) {
      if (chunk) {
        hasStreamed = true;
        yield chunk;
      }
    }

    if (hasStreamed) {
      console.log(`[Chat Stream Primary] Unorouter (${UNOROUTER_MODEL}) stream completed successfully`);
      return;
    }
    throw new Error("No data streamed from Unorouter");
  } catch (unorouterError: any) {
    console.warn(`[Chat Stream Primary] Unorouter stream failed: ${unorouterError?.message || unorouterError}. Falling back to Gemini stream...`);
  }

  // 2. Resilient Fallback: Gemini Stream
  const { turns } = buildChatPrompt(userMessage, profile, conversationHistory);
  let lastError: any;

  for (const model of GEMINI_MODELS) {
    try {
      console.log(`Chat stream (fallback): Attempting with model ${model}...`);
      const response = await ai.models.generateContentStream({
        model: model,
        contents: turns,
        config: {
          systemInstruction: systemContext,
          maxOutputTokens: 2048,
          temperature: 0.7,
        },
      });

      let hasData = false;
      for await (const chunk of response) {
        if (chunk.text) {
          hasData = true;
          yield chunk.text;
        }
      }

      if (hasData) {
        console.log(`Successfully streamed response with fallback model ${model}`);
        return; // Success, stop trying other models
      }
      throw new Error(`No data streamed from model ${model}`);
    } catch (error) {
      console.error(`Error generating chat stream with ${model}:`, error);
      lastError = error;
    }
  }

  throw lastError || new Error("All models failed for chat stream");
}
