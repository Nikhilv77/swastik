const fs = require("node:fs/promises");
const path = require("node:path");
const { randomBytes } = require("node:crypto");
const dotenv = require("dotenv");
const { createStrapi, compileStrapi } = require("@strapi/strapi");
const { seedContent, editorialReadPermissions } = require("./seed-content.cjs");

async function main() {
  const cmsDir = path.resolve(__dirname, "..");
  process.chdir(cmsDir);
  const websiteEnvPath = path.resolve("../.env");
  const cmsEnvPath = path.resolve(".env");
  const readEnv = async (file) =>
    fs.readFile(file).then(
      (data) => dotenv.parse(data),
      (error) => {
        if (error.code === "ENOENT") return {};
        throw error;
      },
    );
  const website = await readEnv(websiteEnvPath);
  if (
    website.SWASTIK_CMS_URL &&
    website.SWASTIK_CMS_URL !== "http://127.0.0.1:1337"
  ) {
    throw new Error(
      "An existing CMS connection is configured. Local setup will not replace it.",
    );
  }
  let running = false;
  try {
    running = (
      await fetch("http://127.0.0.1:1337/_health", {
        signal: AbortSignal.timeout(1000),
      })
    ).ok;
  } catch {}
  if (running)
    throw new Error("Stop the local CMS before running setup:local.");
  let cms = await readEnv(cmsEnvPath);
  if (!Object.keys(cms).length) {
    cms = {
      HOST: "127.0.0.1",
      PORT: "1337",
      STRAPI_TELEMETRY_DISABLED: "true",
      APP_KEYS: [1, 2].map(() => randomBytes(32).toString("hex")).join(","),
      SWASTIK_PREVIEW_SITE_URL: "http://127.0.0.1:4321",
      SWASTIK_CMS_PREVIEW_SECRET:
        website.SWASTIK_CMS_PREVIEW_SECRET || randomBytes(32).toString("hex"),
    };
    for (const key of [
      "ADMIN_JWT_SECRET",
      "API_TOKEN_SALT",
      "TRANSFER_TOKEN_SALT",
      "ENCRYPTION_KEY",
      "JWT_SECRET",
    ])
      cms[key] = randomBytes(32).toString("hex");
    await fs.writeFile(
      cmsEnvPath,
      Object.entries(cms)
        .map(([key, value]) => `${key}=${value}`)
        .join("\n") + "\n",
      { flag: "wx", mode: 0o600 },
    );
  }
  if (
    cms.HOST !== "127.0.0.1" ||
    cms.PORT !== "1337" ||
    cms.DATABASE_FILENAME
  ) {
    throw new Error(
      "setup:local only supports the default localhost SQLite setup. Use the seed command for other environments.",
    );
  }
  if (
    !cms.SWASTIK_CMS_PREVIEW_SECRET ||
    (website.SWASTIK_CMS_PREVIEW_SECRET &&
      website.SWASTIK_CMS_PREVIEW_SECRET !== cms.SWASTIK_CMS_PREVIEW_SECRET)
  ) {
    throw new Error(
      "The website and CMS preview configuration must match. Existing secrets were preserved.",
    );
  }
  if (
    await fs.access(".tmp/data.db").then(
      () => true,
      () => false,
    )
  ) {
    throw new Error(
      "An existing CMS database was found. Use npm run seed to back up and preserve existing content.",
    );
  }
  Object.assign(process.env, cms);
  await fs.mkdir(".tmp", { recursive: true, mode: 0o700 });
  const app = createStrapi(await compileStrapi());
  try {
    await app.load();
    const publicSettings = Object.fromEntries(
      Object.entries({
        phone: "PUBLIC_SWASTIK_PHONE",
        email: "PUBLIC_SWASTIK_EMAIL",
        whatsappNumber: "PUBLIC_SWASTIK_WHATSAPP_NUMBER",
        instagramHandle: "PUBLIC_SWASTIK_INSTAGRAM_HANDLE",
      }).map(([key, env]) => [key, website[env] || ""]),
    );
    await seedContent(app, { publicSettings });
    const updates = {
      SWASTIK_CMS_URL: "http://127.0.0.1:1337",
      SWASTIK_CMS_PREVIEW_SECRET: cms.SWASTIK_CMS_PREVIEW_SECRET,
    };
    if (!website.SWASTIK_CMS_READ_TOKEN) {
      const token = await app
        .service("admin::api-token")
        .create({
          kind: "content-api",
          name: "Swastik website reader",
          description:
            "Read-only access to published website content and protected draft previews.",
          type: "custom",
          lifespan: null,
          permissions: [
            "api::site-setting.site-setting.find",
            "api::contact-page.contact-page.find",
            "api::portfolio-project.portfolio-project.find",
            "api::portfolio-project.portfolio-project.findOne",
            ...editorialReadPermissions,
          ],
        });
      updates.SWASTIK_CMS_READ_TOKEN = token.accessKey;
    }
    const additions = Object.entries(updates)
      .filter(([key]) => !website[key])
      .map(([key, value]) => `${key}=${value}`);
    if (additions.length) {
      await fs.appendFile(
        websiteEnvPath,
        "\n# Local CMS connection\n" + additions.join("\n") + "\n",
        { mode: 0o600 },
      );
      await fs.chmod(websiteEnvPath, 0o600);
    }
    console.log(
      "Local CMS configured. Site settings and Contact are drafts; existing website content remains visible.",
    );
    console.log(
      "Run npm start in cms/, then create your owner account at http://127.0.0.1:1337/admin.",
    );
    console.log(
      "Private connection values were saved locally and were not printed.",
    );
  } finally {
    await app.destroy();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
