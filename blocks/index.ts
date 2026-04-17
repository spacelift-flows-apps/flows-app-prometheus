/**
 * Block Registry for Prometheus App
 *
 * This file exports all blocks as a dictionary for easy registration.
 */

import { instantQuery } from "./instantQuery";
import { rangeQuery } from "./rangeQuery";
import { getSeries } from "./getSeries";
import { getLabels } from "./getLabels";
import { getTargets } from "./getTargets";
import { getAlerts } from "./getAlerts";
import { getRules } from "./getRules";
import { getMetricMetadata } from "./getMetricMetadata";
import { apiRequest } from "./apiRequest";

/**
 * Dictionary of all available blocks
 */
export const blocks = {
  instantQuery,
  rangeQuery,
  getSeries,
  getLabels,
  getTargets,
  getAlerts,
  getRules,
  getMetricMetadata,
  apiRequest,
} as const;

// Named exports for individual blocks
export {
  instantQuery,
  rangeQuery,
  getSeries,
  getLabels,
  getTargets,
  getAlerts,
  getRules,
  getMetricMetadata,
  apiRequest,
};
