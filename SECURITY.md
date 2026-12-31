# Security

## Report a vulnerability

Please do not open a public issue. Use the private form of GitHub: [Report a vulnerability](https://github.com/iSPA-tech/ispa-element/security/advisories/new). It covers every package of this repository, the Blade package included.

Say which package and version you use, what an attacker can do, and the shortest steps that show it. Leave out real passwords, tokens and personal data. This is a small open-source project: reports are read as soon as a maintainer can, and there is no reward programme.

## Which versions get corrections

Only the newest release. A correction comes out as a new version, and the release notes name it. Older versions are not patched, so a fix always means an upgrade to the newest number.

## What the library does not do for you

- It checks what a person types so that a form is comfortable to use. Your server has to check everything again.
- `send-once` and busy buttons stop most double submits in the browser. They do not replace a check on the server.
- Rich text and HTML that you hand to a component is your content. Clean it before you show text of other people as HTML.
