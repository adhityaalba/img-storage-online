import { applySchema } from "../../database/schema.mjs";
import { db } from "./db";

let setup: Promise<void> | undefined;

// Run only after admin authentication. Retry on the next visit if the database was unavailable.
export function prepareDashboard() {
  setup ??= applySchema(db()).catch((error: unknown) => {
    setup = undefined;
    throw error;
  });
  return setup;
}
