import { defineRailway, github, project, service } from "railway/iac";
// This repository manages only its own resources in the environment. Other
// repositories export their own partial name.
// See https://docs.railway.com/infrastructure-as-code#multi-repo-projects
export const partial = "zrreposter";
export default defineRailway(() => {
  const zrreposter = service("zrreposter", {
    source: github("bryanygan/zrreposter", { branch: "main", checkSuites: false }),
    build: { buildEnvironment: "V3", builder: "NIXPACKS" },
    start: "node --max-old-space-size=192 --max-semi-space-size=4 index.js",
    deploy: { restartPolicyType: "ON_FAILURE", restartPolicyMaxRetries: 10 },
    replicas: { "us-east4-eqdc4a": 1 },
  });

  return project("zrreposter", {
    variables: { managed: false },
    resources: [zrreposter],
  });
});
