import { timeseriesLast30 } from "../parser/aggregate.js";
import { loadAllSessions } from "../parser/sessions.js";

export function timeseriesPayload() {
  return timeseriesLast30(loadAllSessions());
}
