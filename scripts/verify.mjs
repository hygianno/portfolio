import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = process.cwd();

const requiredFiles = [
  "index.html",
  "resume.html",
  "card.html",
  "assets/avatar.jpg",
  "assets/css/styles.css",
  "assets/js/profile-data.js",
  "assets/js/common.js",
  "assets/js/portfolio.js",
  "assets/js/resume.js",
  "assets/js/card.js",
  "assets/js/qrcode.js"
];

for (const rel of requiredFiles) {
  const full = path.join(root, rel);
  assert.ok(fs.existsSync(full), `Missing required file: ${rel}`);
}

// 1. Validate profile-data.js loads cleanly and holds required recruiter/business info
const windowCtx = { window: {} };
windowCtx.window = windowCtx;
vm.runInNewContext(fs.readFileSync(path.join(root, "assets/js/profile-data.js"), "utf8"), windowCtx);

const data = windowCtx.PORTFOLIO_DATA;
assert.ok(data, "PORTFOLIO_DATA should be defined");
assert.equal(data.person.name, "Folarin Favour Olaoluwapo");
assert.equal(data.person.email, "folarin.aws@gmail.com");
assert.equal(data.projects.length, 8, "Should include all 8 Cloud & DevOps projects");
assert.ok(
  data.projects.some(
    (p) => p.title.includes("AWS Lambda & GitHub Actions") && p.url.includes("mr-ffo2/Video_Editing_app")
  ),
  "Projects should include the Cloud Video Rendering Pipeline (AWS Lambda & GitHub Actions)"
);
assert.ok(
  data.certifications.some(
    (c) => c.name.includes("Introduction to Kubernetes (LFS158)") && c.issuer.includes("LF-b50jk1po1h")
  ),
  "Certifications should include Linux Foundation LFS158"
);
assert.ok(
  data.summary.includes("60%") && data.experience[0].bullets.some((b) => b.includes("60%")),
  "Summary and eFarming experience should highlight 60% AWS cost reduction"
);

// 2. Validate qrcode.js works and produces a valid matrix
const qrCtx = {};
vm.runInNewContext(fs.readFileSync(path.join(root, "assets/js/qrcode.js"), "utf8"), qrCtx);
const qr = qrCtx.qrcode(0, "M");
qr.addData("https://folarin-cloud.example.com/");
qr.make();
assert.ok(qr.getModuleCount() >= 21, "QR code module count must be at least 21x21");

// 3. Validate HTML structure, responsive controls, and local asset links
for (const htmlFile of ["index.html", "resume.html", "card.html"]) {
  const html = fs.readFileSync(path.join(root, htmlFile), "utf8");
  assert.ok(
    html.includes('name="viewport" content="width=device-width, initial-scale=1.0"'),
    `${htmlFile} must include responsive viewport meta`
  );
  assert.ok(html.includes('id="menuToggle"') && html.includes('id="navLinks"'), `${htmlFile} must include responsive navbar controls`);
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
  for (const ref of refs) {
    if (
      ref.startsWith("http://") ||
      ref.startsWith("https://") ||
      ref.startsWith("mailto:") ||
      ref.startsWith("#")
    ) {
      continue;
    }
    const cleanRef = ref.split("#")[0].split("?")[0];
    assert.ok(
      fs.existsSync(path.join(root, cleanRef)),
      `${htmlFile} references missing local path: ${ref}`
    );
  }
}

// 4. Validate standard ATS headings in resume.js
const resumeJs = fs.readFileSync(path.join(root, "assets/js/resume.js"), "utf8");
for (const heading of [
  "PROFESSIONAL SUMMARY",
  "TECHNICAL SKILLS",
  "WORK EXPERIENCE",
  "CLOUD &amp; DEVOPS PROJECTS",
  "EDUCATION",
  "CERTIFICATIONS",
  "LANGUAGES"
]) {
  assert.ok(resumeJs.includes(heading), `resume.js missing ATS section heading: ${heading}`);
}

console.log("All portfolio, ATS resume, and QR ID card checks passed.");
