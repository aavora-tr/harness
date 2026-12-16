import type { Policy } from '@harness/protocol';

/**
 * Shipping defaults. Deny rules encode safety invariant 1: nothing here may
 * merge a PR, deploy, restart a service or change cloud/database config.
 */
export const DENY_ALWAYS: string[] = [
  'gh pr merge *',
  'gh release create *',
  'gh workflow run *',
  'git push --force*',
  'git push -f *',
  'git push * --delete *',
  'aws * delete-*',
  'aws * terminate-*',
  'aws * create-*',
  'aws * update-*',
  'aws * put-*',
  'aws * modify-*',
  'aws deploy *',
  'aws ecs update-service*',
  'aws lambda update-function-code*',
  'kubectl apply*',
  'kubectl delete*',
  'kubectl rollout*',
  'terraform apply*',
  'terraform destroy*',
  'serverless deploy*',
  'systemctl *',
  'docker push *',
  'npm publish*',
  'pnpm publish*',
  'rm -rf /*',
  'mongo* --eval *drop*',
];

export const ALLOW_DEFAULT: string[] = [
  'git status*',
  'git diff*',
  'git log*',
  'git show*',
  'git branch*',
  'git rev-parse*',
  'ls *',
  'cat *',
  'head *',
  'tail *',
  'grep *',
  'rg *',
  'find *',
  'aws logs filter-log-events *',
  'aws logs describe-log-groups*',
  'aws logs get-log-events *',
  'aws cloudwatch get-metric-statistics *',
  'aws sts get-caller-identity*',
  'gh pr list*',
  'gh pr view*',
  'gh pr diff*',
  'gh run list*',
  'gh api user*',
  'gh api repos/*',
];

export function defaultPolicy(): Policy {
  return {
    version: 1,
    tools: {},
    bash: { allow: [...ALLOW_DEFAULT], deny: [...DENY_ALWAYS] },
    oncall: {
      maxUsdPerIncident: 5,
      maxTurns: 60,
      maxMinutes: 20,
      shadow: true,
      logGroups: [],
    },
  };
}
