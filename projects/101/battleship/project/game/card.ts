// The card over the sea, before and after a game.

import { Box, Button, type Node, type Script, Text } from "@lasse-engine/world";

/** `move` is whether you can still move your ships. */
export function showCard(script: Script, card: Node, title: string, text: string, button: string, move: boolean): void {
  card.find("title", Text).text = title;
  card.find("text", Text).text = text;
  card.find("go", Button).text = button;
  card.find("move", Button).visible = move;
  // At the end it's small, so that both seas can be seen.
  card.find("paper", Box).height = move ? 318 : 200;
  card.find("title").y = move ? -118 : -62;
  card.find("text").y = move ? -22 : -16;
  card.find("go").y = move ? 74 : 54;
  card.visible = true;
  card.alpha = 0;
  script.tween(card, { alpha: 1 }, 0.3);
}
