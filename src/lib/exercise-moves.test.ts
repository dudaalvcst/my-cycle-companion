import { test } from "node:test";
import { strict as assert } from "node:assert";
import { moveFor } from "./exercise-moves";

test("valid AI move wins over the name", () => assert.equal(moveFor("Agachamento", "plank"), "plank"));
test("name decides when AI move is missing or invalid", () => {
  assert.equal(moveFor("Agachamento livre"), "squat");
  assert.equal(moveFor("Postura do cachorro olhando para baixo", "xyz"), "downward_dog");
});
test("unknown exercise falls back to stretch", () => assert.equal(moveFor("Respiração"), "stretch"));
