import { createStrapi } from '@strapi/strapi';
import { seedNotificationTemplates } from './notification-templates';
import data from './notification-templates.json';
import { seedUiStrings } from './ui-strings';
import uiStrings from './ui-strings.json';

// Dev/UAT only (.claude/rules/content-model.md): refuse unless the target is named explicitly and, inside a
// cluster, matches the pod's own environment (TMS_ENV, set by Helm), so a PROD pod never seeds (QA Q12 / S28).
const target = process.env.SEED_TARGET ?? '';
const podEnv = process.env.TMS_ENV;
if (!['dev', 'uat'].includes(target) || (podEnv && podEnv !== target)) {
  console.error(`Set SEED_TARGET=dev or SEED_TARGET=uat matching TMS_ENV (${podEnv ?? 'unset'}). Seeding production is not allowed.`);
  process.exit(1);
}

(async () => {
  const strapi = await createStrapi({ appDir: process.cwd(), distDir: 'dist' }).load();
  try {
    strapi.log.info('seed done', { seed: 'notification-templates', created: await seedNotificationTemplates(strapi, data.templates) });
    strapi.log.info('seed done', { seed: 'ui-strings', created: await seedUiStrings(strapi, uiStrings) });
  } finally {
    await strapi.destroy();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
