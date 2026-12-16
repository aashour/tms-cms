// Internal tool: the admin must not poll api.github.com for Strapi release notes.
export default {
  config: {
    notifications: { releases: false },
  },
};
