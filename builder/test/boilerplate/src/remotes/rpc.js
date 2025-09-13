// This module simulates a "remote" RPC service that deletes a user
// from the shared characters model.

import characters from "../models/characters.js";
import { success } from "../constants/message.js";

export function deleteUser(key) {
  delete characters[key]; // removes the character entry
  console.log(
    `[${success}]: User data is successfully deleted!`,
    JSON.stringify(characters, null, 1)
  );
};
