/** Reverse-engineering config for the Frent prototype (KK45103, Task 1 & 2) */
module.exports = {
  forbidden: [
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
    {
      name: "pages-not-to-database",
      comment: "Pages should go through hooks, not call Supabase directly",
      severity: "warn",
      from: { path: "^src/pages" },
      to: { path: "^src/integrations/supabase" },
    },
    {
      name: "components-not-to-database",
      severity: "warn",
      from: { path: "^src/components" },
      to: { path: "^src/integrations/supabase" },
    },
    {
      name: "orphan-module",
      comment: "Nothing imports this file: possible dead code",
      severity: "info",
      from: { orphan: true, pathNot: "\\.d\\.ts$" },
      to: {},
    },
    {
      name: "unreachable-from-main",
      comment: "Not reachable from src/main.tsx: possible dead code",
      severity: "info",
      from: { path: "^src/main\\.tsx$" },
      to: { path: "^src", pathNot: "(components/ui|\\.d\\.ts$)", reachable: false },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    includeOnly: "^src",
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.app.json" },
  },
};
