/// <reference path="./.sst/platform/config.d.ts" />

// Deploys to your AWS account:
//   CloudFront + Lambda (Next.js), DynamoDB (content, posts, bookings),
//   S3 (uploaded images), SES (contact + booking emails).
//
// First time:  npx sst secret set AnthropicApiKey sk-ant-...      --stage production
//              npx sst secret set AdminPasswordHash "$(npm run -s hash-password -- 'your password')" --stage production
//              npx sst secret set SessionSecret "$(openssl rand -hex 32)" --stage production
//              npx sst secret set LinkSigningSecret "$(openssl rand -hex 32)" --stage production
// Deploy:      npm run deploy
//
// Set DOMAIN below once you own the domain and it has a Route 53 hosted zone.

const DOMAIN: string | undefined = undefined; // e.g. "bimalpaul.com"
const OWNER_EMAIL = "bimal.paul@gmail.com";

export default $config({
  app(input) {
    return {
      name: "bimal-portfolio",
      removal: input?.stage === "production" ? "retain" : "remove",
      protect: input?.stage === "production",
      home: "aws",
      providers: { aws: { region: "us-east-1" } },
    };
  },
  async run() {
    const anthropicKey = new sst.Secret("AnthropicApiKey");
    const passwordHash = new sst.Secret("AdminPasswordHash");
    const sessionSecret = new sst.Secret("SessionSecret");
    // Signs share links to /view. Setting a new value invalidates every link issued with the old one.
    const linkSecret = new sst.Secret("LinkSigningSecret");

    const table = new sst.aws.Dynamo("Content", {
      fields: { pk: "string", sk: "string" },
      primaryIndex: { hashKey: "pk", rangeKey: "sk" },
      transform: {
        // Point-in-time recovery: restore the table to any second in the last 35 days.
        table: { pointInTimeRecovery: { enabled: true } },
      },
    });

    const media = new sst.aws.Bucket("Media", {
      access: "public",
      cors: {
        allowOrigins: ["*"],
        allowMethods: ["PUT", "GET"],
        allowHeaders: ["*"],
      },
    });

    // With a domain, mail is sent from hello@<domain>. Without one, SES sends from
    // your verified Gmail address to itself (SES sandbox), which is fine for contact mail.
    const email = new sst.aws.Email("Mailer", { sender: DOMAIN ?? OWNER_EMAIL });

    const site = new sst.aws.Nextjs("Site", {
      link: [table, media, email, anthropicKey, passwordHash, sessionSecret, linkSecret],
      environment: {
        TABLE_NAME: table.name,
        BUCKET_NAME: media.name,
        MEDIA_BASE_URL: $interpolate`https://${media.domain}`,
        EMAIL_FROM: DOMAIN ? `hello@${DOMAIN}` : OWNER_EMAIL,
        OWNER_EMAIL,
        ANTHROPIC_API_KEY: anthropicKey.value,
        ADMIN_PASSWORD_HASH: passwordHash.value,
        SESSION_SECRET: sessionSecret.value,
        LINK_SIGNING_SECRET: linkSecret.value,
      },
      domain: DOMAIN ? { name: DOMAIN, redirects: [`www.${DOMAIN}`] } : undefined,
    });

    return { url: site.url };
  },
});
