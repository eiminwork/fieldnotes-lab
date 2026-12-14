/**
 * POST /api/npcs/dialogue
 *
 * NPC conversation endpoint:
 * 1. Loads NPC data with personality seed and relationship history
 * 2. Generates NPC response based on player action
 * 3. Updates relationship disposition based on action sentiment
 * 4. Returns NPC speech, mood, relationship delta, and follow-up options
 */
import { NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import { createDbClient } from "@/lib/db";
import { hasTokenmixKey, callTokenmixLLM } from "@/lib/tokenmix";

export async function POST(request: Request) {
  try {
    const { npcId, playerId, actionText, characterName } = await request.json();
    if (!npcId || !playerId || !actionText) {
      return NextResponse.json({ error: "INVALID_INPUT", message: "npcId, playerId, and actionText are required." }, { status: 400 });
    }

    const db = createDbClient();
    const npc = await db.query.npcs.findFirst({ where: { id: npcId } });
    if (!npc) {
      return NextResponse.json({ error: "NPC_NOT_FOUND", message: "This soul is not present." }, { status: 404 });
    }

    // Parse relationship data
    const relationships = typeof npc.relationship_map === "string" ? JSON.parse(npc.relationship_map) : (npc.relationship_map || {});
    const currentDisposition = relationships[playerId] || 0;
    const dialogueHistory = typeof npc.dialogue_history === "string" ? JSON.parse(npc.dialogue_history) : (npc.dialogue_history || []);

    // Determine action sentiment
    const isPolite = /hello|greet|thank|please|bow|respect/i.test(actionText);
    const isAggressive = /attack|strike|kill|threaten|demand|insult/i.test(actionText);
    const isGift = /offer|give|gift|present|trade|barter/i.test(actionText);
    const isQuestion = /\?/.test(actionText) || /ask|tell|know|where|who|what/i.test(actionText);

    // Calculate disposition change
    let dispositionDelta = 0;
    if (isPolite) dispositionDelta += 5;
    if (isAggressive) dispositionDelta -= 15;
    if (isGift) dispositionDelta += 10;
    if (isQuestion) dispositionDelta += 1;

    // Generate NPC response text
    let npcSpeech: string;
    let npcMood: string;
    const dispositionLevel = currentDisposition + dispositionDelta;

    // Sentiment-based response generation
    if (isAggressive) {
      npcMood = "defensive";
      npcSpeech = `${npc.name} steps back, eyes narrowing. "${Math.random() > 0.5 ? "There's no need for hostility, young one." : "I have done nothing to warrant such aggression."}"`;
    } else if (isGift && dispositionLevel > 10) {
      npcMood = "grateful";
      npcSpeech = `${npc.name} examines the offering with visible appreciation. "${Math.random() > 0.5 ? "This is... unexpectedly generous. I am in your debt." : "You have my thanks. Such kindness is rare in these times."}"`;
    } else if (isPolite || dispositionLevel > 20) {
      npcMood = "warm";
      const historyContext = dialogueHistory.length > 0 ? "I remember you from before." : "A familiar face in these parts.";
      npcSpeech = `${npc.name} offers a ${dispositionLevel > 50 ? "warm" : "guarded"} smile. "${historyContext} ${isQuestion ? "I may have information, but knowledge has its price." : "It is good to see a friendly face."}"`;
    } else {
      npcMood = "neutral";
      npcSpeech = `${npc.name} regards you with ${dispositionLevel < -10 ? "suspicion" : "curiosity"}. "${isQuestion ? "Questions are cheap. Answers... less so." : "State your purpose, wanderer."}"`;
    }

    // Update relationship data
    const updatedRelationships = { ...relationships, [playerId]: Math.max(-100, Math.min(100, dispositionLevel)) };
    
    // Store dialogue in history
    const newDialogue = {
      id: uuid(),
      speakerId: playerId,
      content: actionText,
      timestamp: new Date().toISOString(),
      wasPlayerAction: true,
    };
    const npcResponse = {
      id: uuid(),
      speakerId: npcId,
      content: npcSpeech,
      timestamp: new Date().toISOString(),
      wasPlayerAction: false,
    };
    const updatedHistory = [...dialogueHistory, newDialogue, npcResponse].slice(-50); // keep last 50 exchanges

    await db.update("npcs").set({
      relationship_map: JSON.stringify(updatedRelationships),
      dialogue_history: JSON.stringify(updatedHistory),
    }).where({ id: npcId });

    // Generate follow-up options based on mood
    const options = npcMood === "warm"
      ? ["Ask about local news", "Request a service or item", "Share a story of your travels", "Ask about their past"]
      : npcMood === "grateful"
      ? ["Ask what they need help with", "Inquire about rare items for sale", "Request guidance", "Ask about the area"]
      : npcMood === "defensive"
      ? ["Apologize and step back", "Explain your intentions", "Leave peacefully", "Offer a peace gesture"]
      : ["Greet them politely", "Ask about the area", "Offer to help with something", "Inquire about their services"];

    return NextResponse.json({
      npcId,
      npcName: npc.name,
      npcRole: npc.role,
      speech: npcSpeech,
      mood: npcMood,
      relationshipDelta: dispositionDelta,
      currentDisposition: dispositionLevel,
      dialogueHistory: updatedHistory.slice(-5),
      options,
    });
  } catch (err: any) {
    console.error("[NPC Dialogue] Error:", err);
    return NextResponse.json({ error: "DIALOGUE_FAILED", message: "The Oracle could not reach this soul." }, { status: 500 });
  }
}