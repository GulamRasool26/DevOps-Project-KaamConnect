# Lab 05 Report: Builds, Dependencies and Versioned Artifacts

## 1. Project Details
- Project: DevOps Pipeline Build Tool
- Repository: https://github.com/GulamRasool26/DevOps-Project-KaamConnect
- Pull Request: #7
- Branch: main
- Merged commit: 8a726a8

## 2. Package Details
- Package: @GulamRasool26/devops-pipeline
- Published version: 1.1.2
- Registry: https://npm.pkg.github.com
- Runtime dependency: markdown-it ^15.0.3
- Verified installed version: markdown-it 15.0.3

## 3. Packaging and Publication
- npm pack --dry-run: successful
- npm publish --dry-run: successful
- npm publish: version 1.1.2 published successfully
- Registry version check: 1.1.0, 1.1.1, 1.1.2

## 4. Consumer Test
Installed @GulamRasool26/devops-pipeline@1.1.2 in /tmp/team.
Executed: npx devops-build in.md out.html
Result: successful.
Generated HTML contained:
<h1>Team Consumer Test</h1>

## 5. CI Test
Command: make ci
Result: successful.
- CHECK PASSED: found 3 source files
- TEST PASSED
- Text build converted source content to uppercase.

## 6. Dependency Tree
The installed dependency tree included markdown-it@15.0.3 and its dependencies.
The npm audit during consumer installation reported zero vulnerabilities.

## 7. Version Conflict Test
Publishing versions 1.1.0 and 1.1.1 returned E409 Conflict because those versions already existed. Version 1.1.2 published successfully.

## 8. Notes
The project includes Markdown source files and three additional .txt files for the Makefile CI check.
Hash comparison, npm ci mismatch experiment, and devDependencies failure experiment results should be added only when their actual evidence is available.
