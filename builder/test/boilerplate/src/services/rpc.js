// This module simulates "local" RPC services for interacting with characters.
// It can read and update user data from the shared model.

import characters from "../models/characters.js";
import { success } from "../constants/message.js";

export function getUser(key) {
  return characters[key];
};

export function updateUser(user, attributeName, attributeValue) {
  user[attributeName] = attributeValue; // updates the given attribute
  console.log(
    `[${success}]: User data is successfully updated!`,
    JSON.stringify(characters, null, 1)
  );
};
