import { winston } from '@strapi/logger';

// .claude/rules/strapi.md: JSON to stdout; the collector ships it to ELK.
// Top-level format replaces Strapi's default prettyPrint, which colours the level field.
export default {
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.Console({ level: 'http' })],
};
