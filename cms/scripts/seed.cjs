const fs = require("node:fs/promises");
const path = require("node:path");
const dotenv = require("dotenv");
const { createStrapi, compileStrapi } = require("@strapi/strapi");
const { seedContent, editorialReadPermissions } = require("./seed-content.cjs");

async function main() {
  // Load configuration privately; copy only approved PUBLIC_ contact values to
  // the seed data. SMTP credentials are never inserted in CMS content or logged.
  try {
    dotenv.config({ path: path.resolve(".env"), quiet: true });
  } catch {}
  const database = path.resolve(
    process.env.DATABASE_FILENAME || ".tmp/data.db",
  );
  const backup = path.resolve(
    "../.local/cms-backups",
    new Date().toISOString().replaceAll(":", "-"),
  );
  const exists = async (file) =>
    fs.access(file).then(
      () => true,
      () => false,
    );
  const cmsUrl = `http://${process.env.HOST || "127.0.0.1"}:${process.env.PORT || "1337"}`;
  let running = false;
  try {
    running = (
      await fetch(`${cmsUrl}/_health`, { signal: AbortSignal.timeout(1000) })
    ).ok;
  } catch {}
  if (running)
    throw new Error("Stop the CMS server before running the seed command.");
  if (await exists(database)) {
    await fs.mkdir(backup, { recursive: true, mode: 0o700 });
    for (const suffix of ["", "-wal", "-shm"])
      if (await exists(database + suffix)) {
        const file = path.join(backup, "data.db" + suffix);
        await fs.copyFile(database + suffix, file);
        await fs.chmod(file, 0o600);
      }
    const uploads = path.join(process.env.CMS_PUBLIC_DIR || "./public", "uploads");
    if (await exists(uploads))
      await fs.cp(uploads, path.join(backup, "uploads"), {
        recursive: true,
      });
    console.log(
      "Existing CMS database and uploads backed up under .local/cms-backups/.",
    );
  }
  let publicEnv = {};
  if (await exists("../.env"))
    publicEnv = dotenv.parse(await fs.readFile("../.env"));
  const publicSettings = Object.fromEntries(
    Object.entries({
      phone: "PUBLIC_SWASTIK_PHONE",
      email: "PUBLIC_SWASTIK_EMAIL",
      whatsappNumber: "PUBLIC_SWASTIK_WHATSAPP_NUMBER",
      instagramHandle: "PUBLIC_SWASTIK_INSTAGRAM_HANDLE",
    }).map(([field, key]) => [field, publicEnv[key] ?? process.env[key] ?? ""]),
  );
  const app = createStrapi(await compileStrapi());
  try {
    await app.load();
    const result = await seedContent(app, {
      publicSettings,
      publish: process.argv.includes("--publish"),
    });
    console.log(
      `Baseline content: ${result.created.length} created, ${result.skipped.length} preserved.`,
    );
    if (process.argv.includes("--connect-local")) {
      if (publicEnv.SWASTIK_CMS_URL !== "http://127.0.0.1:1337" || !publicEnv.SWASTIK_CMS_READ_TOKEN
        || process.env.HOST !== "127.0.0.1" || process.env.PORT !== "1337") {
        throw new Error("The configured localhost website reader was not found.");
      }
      const tokens = app.service("admin::api-token");
      const reader = await tokens.getByAccessKey(tokens.hash(publicEnv.SWASTIK_CMS_READ_TOKEN));
      if (reader?.name !== "Swastik website reader" || reader.type !== "custom") {
        throw new Error("Update the existing website reader in the CMS API Tokens settings.");
      }
      const currentPermissions = reader.permissions ?? [];
      const missingPermissions = editorialReadPermissions.filter(permission => !currentPermissions.includes(permission));
      if (missingPermissions.length) {
        await tokens.update(reader.id, { permissions: [...currentPermissions, ...missingPermissions] });
      }
      console.log("Existing local website reader can now read the six additional pages.");
    }
  } finally {
    await app.destroy();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
